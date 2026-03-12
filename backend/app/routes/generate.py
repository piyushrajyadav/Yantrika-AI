"""
/api/generate — Standalone LLM generation with automatic fallback.

Uses the llm_provider module to call Groq with model + key fallback.
"""

import asyncio
import logging

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field

from app.auth_utils import get_current_user
from app.config.llm_provider import generate_response

logger = logging.getLogger(__name__)

router = APIRouter()


class GenerateRequest(BaseModel):
    prompt: str = Field(..., min_length=1, max_length=32_000)
    temperature: float | None = Field(None, ge=0.0, le=2.0)
    max_tokens: int | None = Field(None, ge=1, le=32_768)


class GenerateResponse(BaseModel):
    text: str
    model_used: str


@router.post("/", response_model=GenerateResponse)
async def generate(req: GenerateRequest, user: dict = Depends(get_current_user)):
    """Generate a response using Groq with automatic model + key fallback."""
    try:
        text = await asyncio.to_thread(
            generate_response,
            req.prompt,
            temperature=req.temperature,
            max_tokens=req.max_tokens,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc))
    except Exception as exc:
        logger.exception("generate_response failed")
        raise HTTPException(status_code=502, detail=f"LLM call failed: {exc}")

    return GenerateResponse(text=text, model_used="groq-fallback")
