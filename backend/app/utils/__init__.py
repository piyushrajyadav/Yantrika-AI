"""
Yantrika AI — Utility helpers shared across modules.
"""

from __future__ import annotations

import logging
import time
import uuid
from datetime import datetime, timezone
from typing import Any

logger = logging.getLogger("yantrika")


# ── ID generation ────────────────────────────────────────────
def new_id() -> str:
    """Return a short URL-safe unique id."""
    return uuid.uuid4().hex[:16]


# ── Timestamp helpers ────────────────────────────────────────
def utcnow() -> str:
    """ISO-8601 UTC timestamp string."""
    return datetime.now(timezone.utc).isoformat()


# ── Safe dict access ─────────────────────────────────────────
def safe_get(data: dict, key: str, default: Any = "") -> Any:
    """Get a key from a dict with a fallback."""
    return data.get(key, default) if isinstance(data, dict) else default


# ── Elapsed timer context manager ────────────────────────────
class Timer:
    """Simple context-manager timer for profiling agent runs."""

    def __init__(self, label: str = ""):
        self.label = label
        self.elapsed: float = 0.0

    def __enter__(self) -> "Timer":
        self._start = time.perf_counter()
        return self

    def __exit__(self, *_: Any) -> None:
        self.elapsed = round(time.perf_counter() - self._start, 2)
        if self.label:
            logger.info("%s completed in %.2fs", self.label, self.elapsed)


# ── Output sanitisation ─────────────────────────────────────
def extract_raw(output: Any) -> str:
    """Pull the raw text from a CrewAI task output object."""
    if hasattr(output, "raw"):
        return str(output.raw)
    return str(output)
