import logging
import uuid

from fastapi import APIRouter, Depends, HTTPException

from app.auth_utils import get_current_user
from app.models import ProjectCreate, ProjectResponse, PipelineMetadata
from app.orchestrator import run_pipeline
from app.routes.settings import user_settings

logger = logging.getLogger(__name__)

router = APIRouter()

# In-memory store (replace with DB in production)
projects_db: dict[str, dict] = {}


def _get_user_api_key(email: str) -> str | None:
    """Retrieve the user's custom Groq API key, if set."""
    settings = user_settings.get(email, {})
    return settings.get("groq_api_key") or None


@router.post("/", response_model=ProjectResponse)
async def create_project(project: ProjectCreate, user: dict = Depends(get_current_user)):
    project_id = uuid.uuid4().hex[:16]
    entry = {
        "id": project_id,
        "name": project.name,
        "idea": project.idea,
        "status": "processing",
        "owner": user["email"],
        "requirements": None,
        "architecture": None,
        "code": None,
        "test_cases": None,
        "metadata": None,
    }
    projects_db[project_id] = entry

    api_key = _get_user_api_key(user["email"])

    try:
        results = await run_pipeline(project.idea, api_key=api_key)
        meta = results.get("metadata", {})
        entry.update({
            "status": "completed",
            "requirements": results.get("requirements", ""),
            "architecture": results.get("architecture", ""),
            "code": results.get("code", ""),
            "test_cases": results.get("test_cases", ""),
            "metadata": PipelineMetadata(
                elapsed_seconds=meta.get("elapsed_seconds"),
                model=meta.get("model"),
                agents=meta.get("agents"),
            ),
        })
        logger.info("Project %s completed in %ss", project_id, meta.get("elapsed_seconds"))
    except Exception as e:
        entry["status"] = "failed"
        logger.exception("Project %s failed", project_id)
        raise HTTPException(status_code=500, detail=str(e))

    return ProjectResponse(**entry)


@router.get("/", response_model=list[ProjectResponse])
def list_projects(user: dict = Depends(get_current_user)):
    user_projects = [
        ProjectResponse(**p)
        for p in projects_db.values()
        if p["owner"] == user["email"]
    ]
    return user_projects


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, user: dict = Depends(get_current_user)):
    project = projects_db.get(project_id)
    if not project or project["owner"] != user["email"]:
        raise HTTPException(status_code=404, detail="Project not found")
    return ProjectResponse(**project)
