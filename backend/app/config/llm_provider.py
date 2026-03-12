"""
Groq LLM Provider with Intelligent Fallback
=============================================

Strategy:
  1. Try PRIMARY model with PRIMARY API key.
  2. On rate-limit / transient failure → retry with FALLBACK model (same key).
  3. If the primary key itself is invalid → switch to SECONDARY API key and
     repeat steps 1-2.
  4. All attempts exhausted → raise the last exception.

Exposed function:
    generate_response(prompt: str) -> str
"""

from __future__ import annotations

import logging
import os
from typing import Final

from groq import Groq, APIError, RateLimitError, AuthenticationError

logger = logging.getLogger(__name__)

# ── Keys ─────────────────────────────────────────────────────
GROQ_API_KEY_PRIMARY: Final[str] = os.getenv("GROQ_API_KEY_PRIMARY", "")
GROQ_API_KEY_SECONDARY: Final[str] = os.getenv("GROQ_API_KEY_SECONDARY", "")

# ── Models ───────────────────────────────────────────────────
PRIMARY_MODEL: Final[str] = "llama-3.3-70b-versatile"
FALLBACK_MODEL: Final[str] = "llama-3.1-8b-instant"

# ── Defaults ─────────────────────────────────────────────────
_DEFAULT_TEMPERATURE: Final[float] = float(os.getenv("GROQ_TEMPERATURE", "0.4"))
_DEFAULT_MAX_TOKENS: Final[int] = int(os.getenv("GROQ_MAX_TOKENS", "4096"))

# Ordered list of (api_key_label, api_key) pairs for fallback rotation
_KEY_CHAIN: list[tuple[str, str]] = [
    pair
    for pair in [
        ("primary", GROQ_API_KEY_PRIMARY),
        ("secondary", GROQ_API_KEY_SECONDARY),
    ]
    if pair[1]  # skip empty keys
]

# Ordered model list per key attempt
_MODEL_CHAIN: Final[list[str]] = [PRIMARY_MODEL, FALLBACK_MODEL]


def _call_groq(
    client: Groq,
    model: str,
    prompt: str,
    temperature: float,
    max_tokens: int,
) -> str:
    """Make a single chat-completion call and return the text content."""
    response = client.chat.completions.create(
        model=model,
        messages=[{"role": "user", "content": prompt}],
        temperature=temperature,
        max_tokens=max_tokens,
    )
    return response.choices[0].message.content


def generate_response(
    prompt: str,
    *,
    temperature: float | None = None,
    max_tokens: int | None = None,
) -> str:
    """Generate a Groq LLM response with automatic model + key fallback.

    Tries every (key, model) combination before raising.

    Parameters
    ----------
    prompt : str
        The user/system prompt to send to the model.
    temperature : float, optional
        Sampling temperature (default from env ``GROQ_TEMPERATURE``).
    max_tokens : int, optional
        Max response tokens (default from env ``GROQ_MAX_TOKENS``).

    Returns
    -------
    str
        The model's text response.

    Raises
    ------
    RuntimeError
        When no API keys are configured.
    Exception
        The last exception if all attempts fail.
    """
    if not _KEY_CHAIN:
        raise RuntimeError(
            "No Groq API keys configured. "
            "Set GROQ_API_KEY_PRIMARY (and optionally GROQ_API_KEY_SECONDARY)."
        )

    temp = temperature if temperature is not None else _DEFAULT_TEMPERATURE
    tokens = max_tokens if max_tokens is not None else _DEFAULT_MAX_TOKENS

    last_error: Exception | None = None

    for key_label, api_key in _KEY_CHAIN:
        client = Groq(api_key=api_key)

        for model in _MODEL_CHAIN:
            try:
                logger.info(
                    "Attempting generation  key=%s  model=%s", key_label, model
                )
                text = _call_groq(client, model, prompt, temp, tokens)
                logger.info(
                    "Success  key=%s  model=%s  chars=%d",
                    key_label,
                    model,
                    len(text),
                )
                return text

            except AuthenticationError as exc:
                # Bad key — skip remaining models for this key and move to next key
                logger.warning(
                    "Auth failed for key=%s, switching to next key: %s",
                    key_label,
                    exc,
                )
                last_error = exc
                break  # inner model loop — try next key

            except RateLimitError as exc:
                # Rate-limited — try the fallback model on the same key
                logger.warning(
                    "Rate-limited  key=%s  model=%s, trying fallback: %s",
                    key_label,
                    model,
                    exc,
                )
                last_error = exc
                continue  # next model

            except APIError as exc:
                # Transient API error — try fallback model, then next key
                logger.warning(
                    "API error  key=%s  model=%s: %s", key_label, model, exc
                )
                last_error = exc
                continue  # next model

    # All combinations exhausted
    logger.error("All Groq fallback attempts failed.")
    raise last_error  # type: ignore[misc]
