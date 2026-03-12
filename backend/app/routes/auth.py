from fastapi import APIRouter, HTTPException
from app.models import UserCreate, UserLogin, TokenResponse
from app.auth_utils import hash_password, verify_password, create_token

router = APIRouter()

# In-memory store (replace with DB in production)
users_db: dict[str, dict] = {}


@router.post("/signup", response_model=TokenResponse)
def signup(user: UserCreate):
    if user.email in users_db:
        raise HTTPException(status_code=400, detail="Email already registered")
    users_db[user.email] = {
        "name": user.name,
        "email": user.email,
        "password": hash_password(user.password),
    }
    token = create_token({"sub": user.email, "name": user.name})
    return TokenResponse(
        access_token=token,
        user={"name": user.name, "email": user.email},
    )


@router.post("/login", response_model=TokenResponse)
def login(user: UserLogin):
    stored = users_db.get(user.email)
    if not stored or not verify_password(user.password, stored["password"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_token({"sub": stored["email"], "name": stored["name"]})
    return TokenResponse(
        access_token=token,
        user={"name": stored["name"], "email": stored["email"]},
    )
