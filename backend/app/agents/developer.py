"""
Developer Agent
Implements production-ready code from the architecture specification.
"""

from crewai import Agent, Task
from langchain_groq import ChatGroq

ROLE = "Software Developer"
GOAL = (
    "Write clean, production-quality code that faithfully implements the system "
    "architecture. Output well-structured, commented source files."
)
BACKSTORY = (
    "You are a senior full-stack developer with 10+ years of hands-on experience. "
    "You write idiomatic, maintainable code following industry best practices, "
    "SOLID principles, and thorough inline documentation."
)


def build_developer_agent(llm: ChatGroq) -> Agent:
    """Return the Developer CrewAI agent."""
    return Agent(
        role=ROLE,
        goal=GOAL,
        backstory=BACKSTORY,
        llm=llm,
        verbose=False,
        allow_delegation=False,
    )


def build_code_task(agent: Agent) -> Task:
    """Return the code-generation task for this agent."""
    return Task(
        description=(
            "Based on the architecture document, write the core implementation code.\n\n"
            "Your output MUST be **Markdown** with one fenced code block per file.\n"
            "Include these sections:\n"
            "1. **Configuration Files** — package.json / requirements.txt / docker-compose etc.\n"
            "2. **Data Models / Schemas** — ORM models or type definitions\n"
            "3. **API Routes / Controllers** — endpoint implementations\n"
            "4. **Business Logic / Services** — core service layer\n"
            "5. **Utility Modules** — helpers, middleware, validators\n\n"
            "CRITICAL FORMAT RULES (you MUST follow exactly):\n"
            "- Every code block MUST have the file path as the FIRST LINE inside the fence, "
            "written as a comment for that language.\n"
            "- The file path must include the full relative path (e.g. src/components/App.js).\n\n"
            "Example for JavaScript:\n"
            "```javascript\n// src/components/App.js\nimport React from 'react';\n...\n```\n\n"
            "Example for Python:\n"
            "```python\n# src/models/user.py\nclass User:\n    ...\n```\n\n"
            "Example for HTML:\n"
            "```html\n<!-- public/index.html -->\n<!DOCTYPE html>\n...\n```\n\n"
            "Example for JSON (use //):\n"
            "```json\n// package.json\n{\n  ...\n}\n```\n\n"
            "Do NOT put the file path outside the code fence. "
            "Do NOT use generic names. Always use real project paths."
        ),
        expected_output=(
            "Production-ready source code with one fenced code block per file. "
            "Every code block has the full file path as the first line comment inside the fence."
        ),
        agent=agent,
    )
