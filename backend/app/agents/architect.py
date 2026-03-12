"""
System Architect Agent
Designs the full technical architecture from the requirements document.
"""

from crewai import Agent, Task
from langchain_groq import ChatGroq

ROLE = "System Architect"
GOAL = (
    "Design a complete, scalable technical architecture including tech stack, "
    "system components, data models, API contracts, and deployment topology."
)
BACKSTORY = (
    "You are a principal engineer and solutions architect with deep expertise "
    "in distributed systems, cloud-native design, and API-first thinking. "
    "You translate product requirements into robust technical blueprints."
)


def build_architect_agent(llm: ChatGroq) -> Agent:
    """Return the System Architect CrewAI agent."""
    return Agent(
        role=ROLE,
        goal=GOAL,
        backstory=BACKSTORY,
        llm=llm,
        verbose=False,
        allow_delegation=False,
    )


def build_architecture_task(agent: Agent) -> Task:
    """Return the architecture-design task for this agent."""
    return Task(
        description=(
            "Based on the Product Requirements Document produced by the Product Manager, "
            "design the full system architecture.\n\n"
            "Your architecture document MUST include these sections in **Markdown**:\n"
            "1. **Tech Stack** — languages, frameworks, databases, infra with rationale\n"
            "2. **System Components** — list of services / modules and their responsibilities\n"
            "3. **Component Diagram** — text-based description of how components connect\n"
            "4. **Data Models** — key entities, attributes, and relationships\n"
            "5. **API Contracts** — REST endpoints with method, path, request/response schemas\n"
            "6. **Authentication & Authorization** — strategy and flow\n"
            "7. **Deployment Architecture** — hosting, CI/CD, environments"
        ),
        expected_output=(
            "A detailed architecture document in Markdown with all 7 sections."
        ),
        agent=agent,
    )
