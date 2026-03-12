"""
Orchestrator Pipeline
=====================
Receives a project idea and runs it through 4 sequential AI agents:

  1. Product Manager  → requirements (PRD)
  2. System Architect → system design
  3. Developer        → code implementation
  4. QA Tester        → test cases

Each agent receives the cumulative output of all preceding agents so context
builds up naturally.  Per-step timing & status are tracked and returned in a
single structured JSON response.

The pipeline uses the Groq fallback provider (``config.llm_provider``) when
the CrewAI / langchain-groq call fails, giving automatic model + key rotation.
"""

from __future__ import annotations

import asyncio
import logging
import time
from typing import Any

# CrewAI is optional — falls back to direct Groq SDK if unavailable
try:
    from crewai import Crew, Process
    from app.agents import (
        build_architect_agent,
        build_developer_agent,
        build_groq_llm,
        build_product_manager_agent,
        build_qa_tester_agent,
    )
    from app.agents.product_manager import build_requirements_task
    from app.agents.architect import build_architecture_task
    from app.agents.developer import build_code_task
    from app.agents.qa_tester import build_test_task
    from app.utils import extract_raw
    CREWAI_AVAILABLE = True
except ImportError:
    CREWAI_AVAILABLE = False

from app.config.llm_provider import generate_response
from app.utils import utcnow

logger = logging.getLogger(__name__)

# Canonical step definitions — order matters (sequential pipeline).
STEPS: list[dict[str, str]] = [
    {"id": "product_manager", "name": "Product Manager", "output_key": "requirements"},
    {"id": "architect",       "name": "System Architect", "output_key": "architecture"},
    {"id": "developer",       "name": "Developer",        "output_key": "code"},
    {"id": "qa_tester",       "name": "QA Tester",        "output_key": "test_cases"},
]

AGENT_ORDER: list[str] = [s["id"] for s in STEPS]


# ── Crew-based pipeline (primary path) ──────────────────────


def _build_crew(idea: str, api_key: str | None = None) -> Crew:
    """Create the 4-agent sequential crew for *idea*."""
    llm = build_groq_llm(api_key=api_key)

    pm   = build_product_manager_agent(llm)
    arch = build_architect_agent(llm)
    dev  = build_developer_agent(llm)
    qa   = build_qa_tester_agent(llm)

    tasks = [
        build_requirements_task(idea, pm),
        build_architecture_task(arch),
        build_code_task(dev),
        build_test_task(qa),
    ]

    return Crew(
        agents=[pm, arch, dev, qa],
        tasks=tasks,
        process=Process.sequential,
        verbose=False,
    )


def _collect_step_results(
    crew: Crew,
    result: Any,
    step_timings: list[float],
) -> list[dict[str, Any]]:
    """Extract per-step results from a completed crew run."""
    tasks_output = getattr(result, "tasks_output", [])
    steps_out: list[dict[str, Any]] = []

    for idx, step_def in enumerate(STEPS):
        text = extract_raw(tasks_output[idx]) if idx < len(tasks_output) else ""
        elapsed = step_timings[idx] if idx < len(step_timings) else 0.0
        steps_out.append({
            "step": idx + 1,
            "agent_id": step_def["id"],
            "agent_name": step_def["name"],
            "output_key": step_def["output_key"],
            "output": text,
            "status": "completed" if text else "empty",
            "elapsed_seconds": elapsed,
        })

    return steps_out


# ── Fallback pipeline (when CrewAI fails) ────────────────────

_FALLBACK_PROMPTS: dict[str, str] = {
    "product_manager": (
        "You are a senior Product Manager. Given the following project idea, "
        "produce a comprehensive Product Requirements Document (PRD) in Markdown with:\n"
        "1. Executive Summary\n2. User Personas\n3. Feature List\n"
        "4. User Stories\n5. Acceptance Criteria\n6. Priority Matrix\n7. Out of Scope\n\n"
        "PROJECT IDEA:\n{idea}\n"
    ),
    "architect": (
        "You are a System Architect. Given the requirements below, design the full "
        "system architecture in Markdown with:\n"
        "1. Tech Stack\n2. System Components\n3. Component Diagram\n"
        "4. Data Models\n5. API Contracts\n6. Authentication & Authorization\n"
        "7. Deployment Architecture\n\n"
        "REQUIREMENTS:\n{prev}\n"
    ),
    "developer": (
        "You are a Senior Developer. Given the architecture below, write the core "
        "implementation code in Markdown with fenced code blocks.\n\n"
        "Include: Configuration Files, Data Models/Schemas, API Routes/Controllers, "
        "Business Logic/Services, Utility Modules.\n\n"
        "CRITICAL: Every code block MUST have the file path as the FIRST LINE inside the fence "
        "as a comment. Use real project paths like src/components/App.js.\n\n"
        "Format EXACTLY like this:\n"
        "```javascript\n// src/routes/api.js\nconst express = require('express');\n...\n```\n\n"
        "```python\n# src/models/user.py\nclass User:\n    ...\n```\n\n"
        "Do NOT put file paths outside code fences. Do NOT use generic filenames.\n\n"
        "ARCHITECTURE:\n{prev}\n"
    ),
    "qa_tester": (
        "You are a QA Tester. Given the code below, produce a complete test suite "
        "in Markdown with fenced code blocks. Include:\n"
        "1. Test Strategy\n2. Unit Tests\n3. Integration Tests\n"
        "4. Edge Case Tests\n5. Test Data\n6. Coverage Report\n\n"
        "CODE:\n{prev}\n"
    ),
}


def _run_fallback(idea: str) -> list[dict[str, Any]]:
    """Run each step via ``generate_response`` (Groq direct SDK with fallback)."""
    steps_out: list[dict[str, Any]] = []
    prev_output = ""

    for idx, step_def in enumerate(STEPS):
        agent_id = step_def["id"]
        template = _FALLBACK_PROMPTS[agent_id]
        prompt = template.format(idea=idea, prev=prev_output)

        t0 = time.perf_counter()
        try:
            text = generate_response(prompt)
            status = "completed"
        except Exception as exc:
            logger.error("Fallback step %s failed: %s", agent_id, exc)
            text = f"[Error] {exc}"
            status = "failed"
        elapsed = round(time.perf_counter() - t0, 2)

        steps_out.append({
            "step": idx + 1,
            "agent_id": agent_id,
            "agent_name": step_def["name"],
            "output_key": step_def["output_key"],
            "output": text,
            "status": status,
            "elapsed_seconds": elapsed,
        })

        # Chain output: the next agent gets this agent's output as context.
        if status == "completed":
            prev_output = text

    return steps_out


# ── Public API ───────────────────────────────────────────────


def _run_sync(idea: str, api_key: str | None = None) -> dict[str, Any]:
    """Blocking helper — runs the crew, falls back to direct SDK on failure."""
    t0 = time.perf_counter()
    started_at = utcnow()
    used_fallback = False

    if not CREWAI_AVAILABLE:
        logger.info("CrewAI not available — using direct Groq fallback pipeline.")
        used_fallback = True
        step_results = _run_fallback(idea)
        total_elapsed = round(time.perf_counter() - t0, 2)
        model_name = "groq-fallback"
    else:
        try:
            crew = _build_crew(idea, api_key=api_key)
            logger.info("Pipeline started (CrewAI) for idea: %.80s", idea)

            result = crew.kickoff()
            total_elapsed = round(time.perf_counter() - t0, 2)
            avg_step = round(total_elapsed / len(STEPS), 2)

            step_results = _collect_step_results(
                crew, result, [avg_step] * len(STEPS)
            )
            model_name = getattr(crew.agents[0].llm, "model_name", "unknown") if crew.agents else "unknown"

        except Exception as crew_exc:
            logger.warning(
                "CrewAI pipeline failed (%s), switching to fallback provider.", crew_exc
            )
            used_fallback = True
            step_results = _run_fallback(idea)
            total_elapsed = round(time.perf_counter() - t0, 2)
            model_name = "groq-fallback"

    # Assemble structured response
    combined: dict[str, str] = {}
    for step in step_results:
        combined[step["output_key"]] = step["output"]

    all_completed = all(s["status"] == "completed" for s in step_results)

    return {
        "project_idea": idea,
        "status": "completed" if all_completed else "partial",
        "requirements": combined.get("requirements", ""),
        "architecture": combined.get("architecture", ""),
        "code": combined.get("code", ""),
        "test_cases": combined.get("test_cases", ""),
        "steps": step_results,
        "metadata": {
            "started_at": started_at,
            "completed_at": utcnow(),
            "elapsed_seconds": total_elapsed,
            "model": model_name,
            "agents": AGENT_ORDER,
            "total_steps": len(STEPS),
            "completed_steps": sum(1 for s in step_results if s["status"] == "completed"),
            "used_fallback": used_fallback,
        },
    }


async def run_pipeline(idea: str, api_key: str | None = None) -> dict[str, Any]:
    """Async entry point — runs the blocking pipeline in a thread pool.

    Returns
    -------
    dict with keys:
        project_idea, status, requirements, architecture, code, test_cases,
        steps (list of per-agent results), metadata.
    """
    return await asyncio.to_thread(_run_sync, idea, api_key)
