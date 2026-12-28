from typing import Any, Dict, List, Literal, Optional
from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    raw_text: str
    client_name: Optional[str] = None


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
    brief_id: Optional[str] = None
    version: Optional[int] = None
    version_label: Optional[str] = None
    requirements: List[RequirementItem]
    conflicts: List[str]
    questions: List[QuestionItem]
    brief_markdown: str


class ReanalyzeRequest(BaseModel):
    brief_id: str
    answers: Dict[str, str] = Field(default_factory=dict)
    raw_text: Optional[str] = None
    client_name: Optional[str] = None


class BriefSummary(BaseModel):
    id: str
    title: str
    client_name: Optional[str] = None
    latest_version: int
    version_label: str
    version_count: int
    draft_count: int
    created_at: str
    updated_at: str


class BriefVersionRecord(BaseModel):
    version: int
    version_label: str
    answers: Dict[str, str] = Field(default_factory=dict)
    analysis: Dict[str, Any] = Field(default_factory=dict)
    created_at: str


class EmailDraftRecord(BaseModel):
    id: int
    version: int
    version_label: str
    subject: str = ""
    body: str
    created_at: str


class BriefDetailResponse(BaseModel):
    id: str
    title: str
    client_name: Optional[str] = None
    original_brief: str
    latest_version: int
    version_label: str
    created_at: str
    updated_at: str
    latest_analysis: Dict[str, Any] = Field(default_factory=dict)
    versions: List[BriefVersionRecord] = Field(default_factory=list)
    email_drafts: List[EmailDraftRecord] = Field(default_factory=list)


class StatusResponse(BaseModel):
    status: Literal["ok", "warming", "degraded"] = "ok"
    db_ready: bool = True
    service: str = "briefready-backend"