import json
from pathlib import Path
from typing import Dict, List, Optional

try:
    from backend.schemas import RequirementItem
except ImportError:
    from schemas import RequirementItem

MAX_BRIEF_CHARS = 25000

AMBIGUOUS_PATH = Path(__file__).parent / "ambiguous_terms.json"
with open(AMBIGUOUS_PATH, "r", encoding="utf-8") as f:
    AMBIGUOUS_TERMS = [term.lower() for term in json.load(f)]


def validate_brief_text(raw_text: Optional[str]) -> str:
    """Validate and normalize brief text; raises ValueError for 400 handling."""
    if raw_text is None or not isinstance(raw_text, str):
        raise ValueError("Brief text is required.")
    cleaned = raw_text.strip()
    if not cleaned:
        raise ValueError("Brief text cannot be empty or whitespace-only.")
    if len(cleaned) > MAX_BRIEF_CHARS:
        raise ValueError(f"Brief text exceeds maximum length of {MAX_BRIEF_CHARS} characters.")
    return cleaned


def normalize_answers(answers: Optional[Dict[str, str]]) -> Dict[str, str]:
    """Filter out blank clarification answers."""
    if not answers:
        return {}
    cleaned: Dict[str, str] = {}
    for key, val in answers.items():
        k = str(key).strip()
        v = str(val).strip() if val is not None else ""
        if k and v:
            cleaned[k] = v
    return cleaned


def build_combined_evidence_text(raw_text: str, answers: Optional[Dict[str, str]] = None) -> str:
    """Combine original brief and clarification answers for evidence checking."""
    normalized = normalize_answers(answers)
    if not normalized:
        return raw_text
    lines = [raw_text, "", "Clarification Answers:"]
    for question, answer in normalized.items():
        lines.append(f"- {question}: {answer}")
    return "\n".join(lines)


def verify_evidence(
    raw_text: str,
    requirements: List[RequirementItem],
    answers: Optional[Dict[str, str]] = None,
) -> List[RequirementItem]:
    evidence_text = build_combined_evidence_text(raw_text, answers)
    evidence_lower = evidence_text.lower()
    verified_items: List[RequirementItem] = []

    for req in requirements:
        if req.evidence_quote and req.evidence_quote.strip().lower() in evidence_lower:
            req.evidence_verified = True
        else:
            req.evidence_verified = False
            if req.status == "Confirmed":
                req.status = "Unclear"
                suffix = " [Evidence quote not found in source text]"
                req.risk_note = (req.risk_note or "") + suffix

        quote_text = (req.evidence_quote or req.item).lower()
        found_vague = [term for term in AMBIGUOUS_TERMS if term in quote_text]
        if found_vague and req.status == "Confirmed":
            req.status = "Unclear"
            terms_str = ", ".join(f"'{t}'" for t in found_vague)
            req.risk_note = f"Vague term(s) detected: {terms_str}"

        verified_items.append(req)

    return verified_items