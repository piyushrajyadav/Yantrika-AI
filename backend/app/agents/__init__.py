"""
Yantrika AI — Agent module.
Exports all agent builders and the LLM factory.
"""

try:
    from app.agents.llm import build_groq_llm
    from app.agents.product_manager import build_product_manager_agent
    from app.agents.architect import build_architect_agent
    from app.agents.developer import build_developer_agent
    from app.agents.qa_tester import build_qa_tester_agent

    __all__ = [
        "build_groq_llm",
        "build_product_manager_agent",
        "build_architect_agent",
        "build_developer_agent",
        "build_qa_tester_agent",
    ]
except ImportError:
    # Fallback if crewai/langchain not installed (e.g. local dev without Docker)
    __all__ = []
