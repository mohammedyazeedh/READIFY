
from pwdlib import PasswordHash
from datetime import datetime, timedelta, timezone
import jwt
import secrets

from app.database import settings


password_hash = PasswordHash.recommended()


# Password Hashing
def hash_password(password: str) -> str:
    return password_hash.hash(password)


# Password Verification
def verify_password(
    plain_password: str,
    hashed_password: str
) -> bool:
    return password_hash.verify(
        plain_password,
        hashed_password
    )


# Generate JWT Access Token
def create_access_token(user_id: int) -> str:
    now = datetime.now(timezone.utc)
    expire_minutes = (
        settings.ACCESS_TOKEN_EXPIRE_MINUTES
        if settings.ACCESS_TOKEN_EXPIRE_MINUTES > 0
        else 1440
    )
    expire = now + timedelta(minutes=expire_minutes)

    payload = {
        "sub": str(user_id),
        "iat": now,
        "exp": expire,
    }

    return jwt.encode(
        payload,
        settings.SECRET_KEY,
        algorithm="HS256",
    )


def decode_access_token(token: str) -> dict:
    """Decode and validate a JWT access token."""
    return jwt.decode(
        token,
        settings.SECRET_KEY,
        algorithms=["HS256"],
        options={"require": ["exp", "sub"]},
    )


# Generate 4 Digit OTP
def generate_otp() -> str:
    return f"{secrets.randbelow(10000):04d}"
