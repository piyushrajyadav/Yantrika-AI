from pydantic import BaseModel, EmailStr
from typing import Optional


class UserCreate(BaseModel):
    name: str
    email: EmailStr
    password: str


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: dict


class ProjectCreate(BaseModel):
    name: str
    idea: str


class PipelineMetadata(BaseModel):
    elapsed_seconds: Optional[float] = None
    model: Optional[str] = None
    agents: Optional[list[str]] = None


class ProjectResponse(BaseModel):
    id: str
    name: str
    idea: str
    status: str
    requirements: Optional[str] = None
    architecture: Optional[str] = None
    code: Optional[str] = None
    test_cases: Optional[str] = None
    metadata: Optional[PipelineMetadata] = None


class SettingsUpdate(BaseModel):
    groq_api_key: Optional[str] = None


class PipelineStatusResponse(BaseModel):
    agents: list[dict]
    pipeline: str
    model: str
    version: str


# ── Workflow (AI development pipeline) ───────────────────────

class WorkflowRequest(BaseModel):
    idea: str


class StepResult(BaseModel):
    step: int
    agent_id: str
    agent_name: str
    output_key: str
    output: str
    status: str
    elapsed_seconds: float


class WorkflowMetadata(BaseModel):
    started_at: str
    completed_at: str
    elapsed_seconds: float
    model: str
    agents: list[str]
    total_steps: int
    completed_steps: int
    used_fallback: bool


class WorkflowResponse(BaseModel):
    project_idea: str
    status: str
    requirements: str
    architecture: str
    code: str
    test_cases: str
    steps: list[StepResult]
    metadata: WorkflowMetadata
