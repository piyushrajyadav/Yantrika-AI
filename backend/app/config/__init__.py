"""
Yantrika AI — Centralized Configuration
Loads environment variables and defines app-wide constants.
"""

import os
from dotenv import load_dotenv

load_dotenv()

# ── Groq / LLM ──────────────────────────────────────────────
GROQ_API_KEY: str = os.getenv("GROQ_API_KEY", "")
GROQ_MODEL: str = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")
GROQ_TEMPERATURE: float = float(os.getenv("GROQ_TEMPERATURE", "0.4"))
GROQ_MAX_TOKENS: int = int(os.getenv("GROQ_MAX_TOKENS", "4096"))

# ── Groq Fallback Keys (used by config.llm_provider) ────────
GROQ_API_KEY_PRIMARY: str = os.getenv("GROQ_API_KEY_PRIMARY", "")
GROQ_API_KEY_SECONDARY: str = os.getenv("GROQ_API_KEY_SECONDARY", "")

# ── JWT / Auth ───────────────────────────────────────────────
JWT_SECRET: str = os.getenv("JWT_SECRET", "change-me-in-production")
JWT_ALGORITHM: str = "HS256"
JWT_EXPIRATION_MINUTES: int = 60 * 24  # 24 hours

# ── App ──────────────────────────────────────────────────────
APP_NAME: str = "Yantrika AI"
APP_VERSION: str = "2.0.0"
CORS_ORIGINS: list[str] = [
    o.strip()
    for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",")
]

# ── Agent pipeline timing (seconds per agent for progress simulation) ──
AGENT_STEP_TIMEOUT: int = int(os.getenv("AGENT_STEP_TIMEOUT", "120"))
