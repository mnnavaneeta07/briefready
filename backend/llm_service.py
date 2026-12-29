import json
import os
import time
from pathlib import Path
from typing import Any, Callable, Dict, Optional

from dotenv import load_dotenv
from google import genai
from google.genai import types

try:
    from backend.schemas import AnalyzeResponse
    from backend.validator import build_combined_evidence_text, normalize_answers, verify_evidence
except ImportError:
    from schemas import AnalyzeResponse
    from validator import build_combined_evidence_text, normalize_answers, verify_evidence

MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite")

_client: Optional[genai.Client] = None


def get_client() -> genai.Client:
    global _client
    if _client is not None:
        return _client

    env_candidates = [
        Path(__file__).resolve().parent / ".env",
        Path(__file__).resolve().parent.parent / ".env",
    ]
    for env_path in env_candidates:
        if env_path.exists():
            load_dotenv(env_path, override=False)

    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if not api_key:
        raise ValueError(
            "GEMINI_API_KEY is not set. Add it to backend/.env before calling Gemini."
        )

    _client = genai.Client(api_key=api_key)
    return _client


def _call_with_retry(fn: Callable[[], Any], retries: int = 3, delay: float = 2.0) -> Any:
    """Retry transient Gemini 503/UNAVAILABLE demand spikes automatically."""
    for attempt in range(retries):
        try:
            return fn()
        except Exception as exc:
            err_msg = str(exc)
            is_transient = "503" in err_msg or "UNAVAILABLE" in err_msg or "429" in err_msg
            if is_transient and attempt < retries - 1:
                time.sleep(delay * (attempt + 1))
                continue
            raise


SYSTEM_PROMPT = """
You are BriefReady, a strict project requirements analyst.
Given a raw client request, extract:
1. requirements: Each item with status ("Confirmed", "Unclear", or "Missing"), exact verbatim `evidence_quote` from the raw text (or null if Missing), and `risk_note`.
2. conflicts: Any contradictions in deadlines, budget, or scope (empty list if none).
3. questions: Prioritized ("High", "Medium", "Low") client clarification questions.
4. brief_markdown: A clean, editable Markdown project brief summarizing confirmed scope, open risks, and next steps.

Do NOT invent requirements or quotes. Copy `evidence_quote` word-for-word from the input text.
"""

REANALYZE_SYSTEM_PROMPT = """
You are BriefReady, a strict project requirements analyst performing a re-analysis (new version).
You will receive:
- The original client brief
- The previous analysis (JSON)
- Client clarification answers

Update the analysis so that:
1. Items resolved by the clarification answers are upgraded to "Confirmed" with an exact verbatim `evidence_quote` copied from either the original brief or the clarification answers.
2. Items that remain vague, contradictory, or unanswered stay "Unclear" or "Missing" with clear `risk_note` explanations.
3. Resolved conflicts are removed; any remaining conflicts stay in `conflicts`.
4. `questions` only includes remaining unresolved clarification questions.
5. `brief_markdown` reflects the updated scope, resolved items, remaining risks, and next steps.
"""


def _parse_response(text: str) -> AnalyzeResponse:
    data = json.loads(text)
    return AnalyzeResponse(**data)


def extract_requirements(raw_text: str) -> AnalyzeResponse:
    response = _call_with_retry(
        lambda: get_client().models.generate_content(
            model=MODEL_NAME,
            contents=f"Analyze this client request:\n\n{raw_text}",
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=AnalyzeResponse,
                temperature=0.1,
            ),
        )
    )
    parsed = _parse_response(response.text)
    parsed.requirements = verify_evidence(raw_text, parsed.requirements)
    return parsed


def reanalyze_brief(
    raw_text: str,
    previous_analysis: Dict[str, Any],
    answers: Optional[Dict[str, str]] = None,
) -> AnalyzeResponse:
    normalized = normalize_answers(answers)
    combined_evidence = build_combined_evidence_text(raw_text, normalized)

    prompt = (
        f"Original brief:\n{raw_text}\n\n"
        f"Previous analysis JSON:\n{json.dumps(previous_analysis, ensure_ascii=False)}\n\n"
        f"Clarification answers:\n{json.dumps(normalized, ensure_ascii=False)}"
    )

    response = _call_with_retry(
        lambda: get_client().models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
            config=types.GenerateContentConfig(
                system_instruction=REANALYZE_SYSTEM_PROMPT,
                response_mime_type="application/json",
                response_schema=AnalyzeResponse,
                temperature=0.1,
            ),
        )
    )
    parsed = _parse_response(response.text)
    parsed.requirements = verify_evidence(combined_evidence, parsed.requirements, answers=normalized)
    return parsed
