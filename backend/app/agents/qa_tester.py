"""
QA Tester Agent
Generates comprehensive test suites from the requirements and code.
"""

from crewai import Agent, Task
from langchain_groq import ChatGroq

ROLE = "QA Tester"
GOAL = (
    "Generate a comprehensive test suite including unit tests, integration tests, "
    "edge-case tests, and test data that ensures full coverage of the implementation."
)
BACKSTORY = (
    "You are a senior QA engineer and test automation expert. You think in terms "
    "of boundary conditions, failure modes, and regression safety. You write tests "
    "that catch bugs before they reach production."
)


def build_qa_tester_agent(llm: ChatGroq) -> Agent:
    """Return the QA Tester CrewAI agent."""
    return Agent(
        role=ROLE,
        goal=GOAL,
        backstory=BACKSTORY,
        llm=llm,
        verbose=False,
        allow_delegation=False,
    )


def build_test_task(agent: Agent) -> Task:
    """Return the test-generation task for this agent."""
    return Task(
        description=(
            "Based on the requirements and the generated code, produce a complete "
            "test suite.\n\n"
            "Your test output MUST include in **Markdown** with fenced code blocks:\n"
            "1. **Test Strategy** — overview of testing approach\n"
            "2. **Unit Tests** — per-module tests with assertions\n"
            "3. **Integration Tests** — API / service-level tests\n"
            "4. **Edge Case Tests** — boundary values, error paths, concurrency\n"
            "5. **Test Data** — sample fixtures and mock data\n"
            "6. **Coverage Report** — expected coverage targets per module\n\n"
            "Each test block MUST start with a comment containing the file path."
        ),
        expected_output=(
            "A complete test suite in Markdown with fenced code blocks, file paths, "
            "and a test strategy overview."
        ),
        agent=agent,
    )
