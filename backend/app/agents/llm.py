"""
Groq LLM factory — single source of truth for the language model instance.
"""

from langchain_groq import ChatGroq
from app.config import GROQ_API_KEY, GROQ_MODEL, GROQ_TEMPERATURE, GROQ_MAX_TOKENS


def build_groq_llm(
    api_key: str | None = None,
    model: str | None = None,
    temperature: float | None = None,
) -> ChatGroq:
    """Build and return a ChatGroq instance with project defaults."""
    model_name = model or GROQ_MODEL
    # CrewAI uses litellm which requires groq/ prefix
    if not model_name.startswith("groq/"):
        model_name = f"groq/{model_name}"
    return ChatGroq(
        model=model_name,
        api_key=api_key or GROQ_API_KEY,
        temperature=temperature if temperature is not None else GROQ_TEMPERATURE,
        max_tokens=GROQ_MAX_TOKENS,
    )
