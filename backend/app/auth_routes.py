
from fastapi import APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel, EmailStr, Field, field_validator

from app.database import connect
from app.auth import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token
)

router = APIRouter()
bearer_scheme = HTTPBearer(auto_error=False)


# -----------------------------
# REQUEST SCHEMAS
# -----------------------------

class RegisterRequest(BaseModel):
    name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8)

    @field_validator("name")
    @classmethod
    def validate_name(cls, value):
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Name must contain at least 2 characters")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        return str(value).strip().lower()

    @field_validator("password")
    @classmethod
    def validate_password(cls, value):
        if len(value.encode("utf-8")) > 72:
            raise ValueError("Password must not exceed 72 UTF-8 bytes")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        return str(value).strip().lower()


# -----------------------------
# REGISTER API
# -----------------------------

@router.post("/register", status_code=201)
def register(payload: RegisterRequest):

    password_hash = hash_password(payload.password)

    try:
        with connect() as conn:

            existing = conn.execute(
                "SELECT id FROM users WHERE email = ?",
                (payload.email,)
            ).fetchone()

            if existing:
                raise HTTPException(
                    status_code=409,
                    detail="An account with this email already exists"
                )

            cursor = conn.execute(
                """
                INSERT INTO users (name, email, password_hash, role)
                VALUES (?, ?, ?, ?)
                """,
                (
                    payload.name,
                    payload.email,
                    password_hash,
                    "customer"
                )
            )

            user_id = cursor.lastrowid

    except HTTPException:
        raise

    return {
        "message": "Registration successful",
        "user": {
            "id": user_id,
            "name": payload.name,
            "email": payload.email,
            "role": "customer"
        }
    }


# -----------------------------
# LOGIN API
# -----------------------------

@router.post("/login")
def login(payload: LoginRequest):

    if len(payload.password.encode("utf-8")) > 72:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    with connect() as conn:

        user = conn.execute(
            """
            SELECT id, name, email, password_hash, role
            FROM users
            WHERE email = ?
            """,
            (payload.email,)
        ).fetchone()

    if not user or not verify_password(
        payload.password,
        user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    token = create_access_token(
        user_id=user["id"],
        email=user["email"],
        role=user["role"]
    )

    return {
        "message": "Login successful",
        "access_token": token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "role": user["role"]
        }
    }


# -----------------------------
# AUTHENTICATION DEPENDENCY
# -----------------------------

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)
):
    if not credentials:
        raise HTTPException(
            status_code=401,
            detail="Authentication required"
        )

    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload["sub"])

    except Exception:
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token"
        )

    with connect() as conn:

        user = conn.execute(
            """
            SELECT id, name, email, role
            FROM users
            WHERE id = ?
            """,
            (user_id,)
        ).fetchone()

    if not user:
        raise HTTPException(
            status_code=401,
            detail="User account not found"
        )

    return dict(user)


# -----------------------------
# CURRENT USER API
# -----------------------------

@router.get("/me")
def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "user": current_user
    }
