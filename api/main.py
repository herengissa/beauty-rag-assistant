"""FastAPI backend for Beauty-RAG. Run from repo root: uvicorn api.main:app --reload"""

from __future__ import annotations

import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

load_dotenv()

_vector_store = None


def _sources_dir() -> Path:
    return Path(os.getenv("DATA_SOURCES", "data/sources")).resolve()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global _vector_store
    from src.rag_pipeline import build_vector_store

    source = _sources_dir()
    if not source.exists():
        raise RuntimeError(f"Missing sources directory: {source}")
    _vector_store = build_vector_store(source)
    yield


app = FastAPI(title="Beauty RAG API", lifespan=lifespan)

_extra = os.getenv("CORS_ORIGINS", "").strip()
if _extra:
    _origins = [o.strip() for o in _extra.split(",") if o.strip()]
    app.add_middleware(
        CORSMiddleware,
        allow_origins=_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )


class Profile(BaseModel):
    skin_type: str = "Not sure"
    sensitivity: str = "Medium"
    hair_type: str = "Not sure"
    goals: str = "Hydration"
    budget: str = "Medium"
    routine_length: str = "Minimal (2-3 steps)"
    experience_level: str = "Beginner"


class ChatRequest(BaseModel):
    question: str = Field(..., min_length=1)
    top_k: int = Field(4, ge=1, le=12)
    temperature: float = Field(0.2, ge=0.0, le=1.5)
    mode: str | None = Field(None, description="e.g. Q&A mode or Recommendation mode")
    category: str | None = Field(
        None, description="Skincare, Haircare, Makeup, or Style"
    )
    profile: Profile | None = None


class SourceChunk(BaseModel):
    source: str
    snippet: str


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceChunk]


@app.get("/api/health")
def health():
    return {"ok": True, "sources": str(_sources_dir())}


@app.post("/api/chat", response_model=ChatResponse)
def chat(req: ChatRequest):
    if _vector_store is None:
        raise HTTPException(status_code=503, detail="Vector store not ready")

    if not os.getenv("OPENAI_API_KEY"):
        raise HTTPException(status_code=500, detail="OPENAI_API_KEY is not set")

    from src.rag_pipeline import get_answer_with_rag

    profile_dict = req.profile.model_dump() if req.profile else None
    try:
        result = get_answer_with_rag(
            question=req.question.strip(),
            vector_store=_vector_store,
            top_k=req.top_k,
            temperature=req.temperature,
            mode=req.mode,
            profile=profile_dict,
            category=req.category,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail=str(exc)) from exc

    sources = []
    for doc in result["documents"]:
        text = doc.page_content[:500]
        if len(doc.page_content) > 500:
            text += "..."
        sources.append(SourceChunk(source=doc.metadata.get("source", "unknown"), snippet=text))

    return ChatResponse(answer=result["answer"], sources=sources)


def _frontend_dist() -> Path | None:
    raw = os.getenv("FRONTEND_DIST", "").strip()
    if raw:
        dist = Path(raw)
    else:
        dist = Path(__file__).resolve().parent.parent / "static"
    if dist.is_dir() and (dist / "index.html").is_file():
        return dist
    return None


def _mount_frontend_if_present() -> None:
    """Serve static HTML/CSS/JS from FRONTEND_DIST or ./static."""
    dist = _frontend_dist()
    if dist is None:
        return
    from starlette.staticfiles import StaticFiles

    # Register after all API routes so /api/* keeps working.
    app.mount("/", StaticFiles(directory=str(dist), html=True), name="frontend")


_mount_frontend_if_present()
