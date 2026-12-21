import os
import json
from dotenv import load_dotenv
from google import genai
from google.genai import types
from schemas import AnalyzeResponse

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

SYSTEM_PROMPT = """
You are BriefReady, a strict project requirements analyst.
Given a raw client request, extract:
1. requirements: Each item with status ("Confirmed", "Unclear", or "Missing"), exact verbatim `evidence_quote` from the raw text (or null if Missing), and `risk_note`.
2. conflicts: Any contradictions in deadlines, budget, or scope (empty list if none).
3. questions: Prioritized ("High", "Medium", "Low") client clarification questions.
4. brief_markdown: A clean, editable Markdown project brief summarizing confirmed scope, open risks, and next steps.

Do NOT invent requirements or quotes. Copy `evidence_quote` word-for-word from the input text.
"""

def extract_requirements(raw_text: str) -> AnalyzeResponse:
    response = client.models.generate_content(
        model="gemini-3.5-flash-lite",
        contents=f"Analyze this client request:\n\n{raw_text}",
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            response_mime_type="application/json",
            response_schema=AnalyzeResponse,
            temperature=0.1,
        ),
    )
    data = json.loads(response.text)
    return AnalyzeResponse(**data)