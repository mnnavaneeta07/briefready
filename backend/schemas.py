from pydantic import BaseModel
from typing import List, Optional, Literal

class AnalyzeRequest(BaseModel):
    raw_text: str

class RequirementItem(BaseModel):
    item: str
    status: Literal["Confirmed", "Unclear", "Missing"]
    evidence_quote: Optional[str] = None
    evidence_verified: bool = False
    risk_note: Optional[str] = None

class QuestionItem(BaseModel):
    priority: Literal["High", "Medium", "Low"]
    question: str

class AnalyzeResponse(BaseModel):
    requirements: List[RequirementItem]
    conflicts: List[str]
    questions: List[QuestionItem]
    brief_markdown: str
