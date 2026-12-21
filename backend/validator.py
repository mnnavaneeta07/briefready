import json
from pathlib import Path
from typing import List
from schemas import RequirementItem

AMBIGUOUS_PATH = Path(__file__).parent / "ambiguous_terms.json"
with open(AMBIGUOUS_PATH, "r", encoding="utf-8") as f:
    AMBIGUOUS_TERMS = [term.lower() for term in json.load(f)]

def verify_evidence(raw_text: str, requirements: List[RequirementItem]) -> List[RequirementItem]:
    raw_lower = raw_text.lower()
    verified_items = []

    for req in requirements:
        if req.evidence_quote and req.evidence_quote.strip().lower() in raw_lower:
            req.evidence_verified = True
        else:
            req.evidence_verified = False
            if req.status == "Confirmed":
                req.status = "Unclear"
                req.risk_note = (req.risk_note or "") + " [Evidence quote not found in source text]"

        quote_text = (req.evidence_quote or req.item).lower()
        found_vague = [term for term in AMBIGUOUS_TERMS if term in quote_text]
        if found_vague and req.status == "Confirmed":
            req.status = "Unclear"
            terms_str = ", ".join(f"'{t}'" for t in found_vague)
            req.risk_note = f"Vague term(s) detected: {terms_str}"

        verified_items.append(req)

    return verified_items