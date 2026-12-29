from contextlib import asynccontextmanager
from typing import List

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

try:
    from backend.database import (
        create_brief_version,
        delete_brief,
        get_brief,
        init_db,
        list_briefs,
    )
    from backend.llm_service import extract_requirements, reanalyze_brief
    from backend.schemas import (
        AnalyzeRequest,
        AnalyzeResponse,
        BriefDetailResponse,
        BriefSummary,
        ReanalyzeRequest,
        StatusResponse,
    )
    from backend.validator import normalize_answers, validate_brief_text, verify_evidence
except ImportError:
    from database import (
        create_brief_version,
        delete_brief,
        get_brief,
        init_db,
        list_briefs,
    )
    from llm_service import extract_requirements, reanalyze_brief
    from schemas import (
        AnalyzeRequest,
        AnalyzeResponse,
        BriefDetailResponse,
        BriefSummary,
        ReanalyzeRequest,
        StatusResponse,
    )
    from validator import normalize_answers, validate_brief_text, verify_evidence


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(title="BriefReady API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "https://briefready-coral.vercel.app",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health", response_model=StatusResponse)
def health():
    return StatusResponse(status="ok", db_ready=True, service="briefready-backend")


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(payload: AnalyzeRequest):
    try:
        cleaned_text = validate_brief_text(payload.raw_text)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    try:
        llm_result = extract_requirements(cleaned_text)
        llm_result.requirements = verify_evidence(cleaned_text, llm_result.requirements)

        saved = create_brief_version(
            original_brief=cleaned_text,
            analysis=llm_result.model_dump(),
            client_name=payload.client_name,
        )

        llm_result.brief_id = saved["brief_id"]
        llm_result.version = saved["version"]
        llm_result.version_label = saved["version_label"]
        return llm_result
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(exc)}") from exc


@app.post("/reanalyze", response_model=AnalyzeResponse)
def reanalyze(payload: ReanalyzeRequest):
    existing = get_brief(payload.brief_id)
    if existing is None:
        raise HTTPException(status_code=404, detail=f"Brief '{payload.brief_id}' not found.")

    raw_text = payload.raw_text if payload.raw_text is not None else existing["original_brief"]
    try:
        cleaned_text = validate_brief_text(raw_text)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc

    normalized_answers = normalize_answers(payload.answers)
    previous_analysis = existing.get("latest_analysis") or {}

    try:
        llm_result = reanalyze_brief(
            raw_text=cleaned_text,
            previous_analysis=previous_analysis,
            answers=normalized_answers,
        )

        saved = create_brief_version(
            original_brief=cleaned_text,
            analysis=llm_result.model_dump(),
            brief_id=payload.brief_id,
            client_name=payload.client_name if payload.client_name is not None else existing.get("client_name"),
            answers=normalized_answers,
        )

        llm_result.brief_id = saved["brief_id"]
        llm_result.version = saved["version"]
        llm_result.version_label = saved["version_label"]
        return llm_result
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Re-analysis failed: {str(exc)}") from exc


@app.get("/briefs", response_model=List[BriefSummary])
def get_all_briefs(
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
):
    return list_briefs(limit=limit, offset=offset)


@app.get("/briefs/{brief_id}", response_model=BriefDetailResponse)
def get_brief_detail(brief_id: str):
    brief = get_brief(brief_id)
    if brief is None:
        raise HTTPException(status_code=404, detail=f"Brief '{brief_id}' not found.")
    return brief


@app.delete("/briefs/{brief_id}")
def remove_brief(brief_id: str):
    deleted = delete_brief(brief_id)
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Brief '{brief_id}' not found.")
    return {"deleted": True, "brief_id": brief_id}
