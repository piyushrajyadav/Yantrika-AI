"""
/api/workflow — AI Development Workflow
=======================================

POST /  →  Receive a project idea, run it through the full 4-agent pipeline,
           and return a combined structured JSON response.

Steps executed sequentially:
  1. Product Manager  → requirements (PRD)
  2. System Architect → system design
  3. Developer        → code implementation
  4. QA Tester        → test cases

Each agent's output feeds into the next.  If CrewAI fails, the pipeline
automatically falls back to direct Groq SDK calls with model + key rotation.
"""

import logging

from fastapi import APIRouter, Depends, HTTPException

from app.auth_utils import get_current_user
from app.models import WorkflowRequest, WorkflowResponse
from app.orchestrator import run_pipeline
from app.routes.settings import user_settings

logger = logging.getLogger(__name__)

router = APIRouter()


def _get_user_api_key(email: str) -> str | None:
    settings = user_settings.get(email, {})
    return settings.get("groq_api_key") or None


@router.post("/", response_model=WorkflowResponse)
async def run_workflow(req: WorkflowRequest, user: dict = Depends(get_current_user)):
    """Run the full AI development workflow for a project idea.

    Returns structured JSON with requirements, architecture, code, test_cases,
    per-step details, and metadata.
    """
    idea = req.idea.strip()
    if not idea:
        raise HTTPException(status_code=422, detail="Project idea cannot be empty.")

    api_key = _get_user_api_key(user["email"])

    try:
        result = await run_pipeline(idea, api_key=api_key)
    except Exception as exc:
        logger.exception("Workflow failed for user=%s", user["email"])
        raise HTTPException(status_code=500, detail=f"Workflow failed: {exc}")

    return WorkflowResponse(**result)
