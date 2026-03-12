"""
Product Manager Agent
Converts a raw project idea into a structured Product Requirements Document.
"""

from crewai import Agent, Task
from langchain_groq import ChatGroq

ROLE = "Product Manager"
GOAL = (
    "Analyze the project idea and produce a detailed, structured Product "
    "Requirements Document (PRD) with user personas, features, user stories, "
    "acceptance criteria, and priority rankings."
)
BACKSTORY = (
    "You are a senior product manager with 12+ years of experience at top-tier "
    "tech companies. You excel at converting vague ideas into actionable, "
    "well-prioritised product specifications that engineering teams love."
)


def build_product_manager_agent(llm: ChatGroq) -> Agent:
    """Return the Product Manager CrewAI agent."""
    return Agent(
        role=ROLE,
        goal=GOAL,
        backstory=BACKSTORY,
        llm=llm,
        verbose=False,
        allow_delegation=False,
    )


def build_requirements_task(idea: str, agent: Agent) -> Task:
    """Return the requirements-generation task for this agent."""
    return Task(
        description=(
            f"Analyze the following project idea and produce a comprehensive "
            f"Product Requirements Document (PRD):\n\n"
            f"PROJECT IDEA:\n{idea}\n\n"
            f"Your PRD MUST include these sections in valid **Markdown**:\n"
            f"1. **Executive Summary** — one-paragraph overview\n"
            f"2. **User Personas** — at least 2 personas with name, role, goals\n"
            f"3. **Feature List** — numbered list of features with brief descriptions\n"
            f"4. **User Stories** — in 'As a [persona], I want [action], so that [benefit]' format\n"
            f"5. **Acceptance Criteria** — measurable criteria per feature\n"
            f"6. **Priority Matrix** — P0 / P1 / P2 classification\n"
            f"7. **Out of Scope** — what is explicitly not included"
        ),
        expected_output=(
            "A comprehensive PRD in well-structured Markdown with all 7 sections."
        ),
        agent=agent,
    )
