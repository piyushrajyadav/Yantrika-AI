from fastapi import APIRouter, Depends
from app.models import SettingsUpdate
from app.auth_utils import get_current_user

router = APIRouter()

# In-memory per-user settings
user_settings: dict[str, dict] = {}


@router.get("/")
def get_settings(user: dict = Depends(get_current_user)):
    settings = user_settings.get(user["email"], {})
    masked_key = ""
    if settings.get("groq_api_key"):
        key = settings["groq_api_key"]
        masked_key = key[:8] + "..." + key[-4:] if len(key) > 12 else "***"
    return {"groq_api_key": masked_key}


@router.put("/")
def update_settings(data: SettingsUpdate, user: dict = Depends(get_current_user)):
    if user["email"] not in user_settings:
        user_settings[user["email"]] = {}
    if data.groq_api_key is not None:
        user_settings[user["email"]]["groq_api_key"] = data.groq_api_key
    return {"message": "Settings updated"}
