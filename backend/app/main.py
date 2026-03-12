"""Yantrika AI — FastAPI Application Entry Point."""

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import APP_NAME, APP_VERSION, CORS_ORIGINS, GROQ_MODEL, GROQ_API_KEY
from app.routes import auth, projects, settings, generate, workflow
from app.utils.logging import setup_logging

setup_logging()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(application: FastAPI):
    """Startup / shutdown events."""
    logger.info("%s v%s started", APP_NAME, APP_VERSION)
    if not GROQ_API_KEY:
        logger.warning("GROQ_API_KEY is not set — pipeline will fail unless users provide their own key.")
    yield
    logger.info("%s shutting down", APP_NAME)


app = FastAPI(
    title=APP_NAME,
    version=APP_VERSION,
    description="AI-powered platform that converts project ideas into requirements, architecture, code, and tests.",
    lifespan=lifespan,
)

# ── Middleware ───────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Routes ───────────────────────────────────────────────────
app.include_router(auth.router, prefix="/api/auth", tags=["Auth"])
app.include_router(projects.router, prefix="/api/projects", tags=["Projects"])
app.include_router(settings.router, prefix="/api/settings", tags=["Settings"])
app.include_router(generate.router, prefix="/api/generate", tags=["Generate"])
app.include_router(workflow.router, prefix="/api/workflow", tags=["Workflow"])


@app.get("/api/health", tags=["System"])
def health_check():
    """Liveness probe."""
    return {"status": "ok", "app": APP_NAME, "version": APP_VERSION}


@app.get("/api/agents/status", tags=["System"])
def agents_status():
    """Return the available agents in the pipeline."""
    return {
        "agents": [
            {"id": "pm", "name": "Product Manager", "role": "requirements", "model": GROQ_MODEL},
            {"id": "arch", "name": "System Architect", "role": "architecture", "model": GROQ_MODEL},
            {"id": "dev", "name": "Developer", "role": "code", "model": GROQ_MODEL},
            {"id": "qa", "name": "QA Tester", "role": "test_cases", "model": GROQ_MODEL},
        ],
        "pipeline": "sequential",
        "model": GROQ_MODEL,
        "version": APP_VERSION,
    }
