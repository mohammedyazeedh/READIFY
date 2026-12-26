
from typing import Literal, Optional

from pydantic import BaseModel, EmailStr, Field, field_validator


class SignupSchema(BaseModel):
    name: str = Field(min_length=3, max_length=20)
    email: EmailStr
    password: str = Field(min_length=6, max_length=20)


class GoogleAuthSchema(BaseModel):
    id_token: str = Field(min_length=10)

    @field_validator("id_token")
    @classmethod
    def check_id_token(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Google ID token is required.")
        return stripped


class LoginSchema(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordSchema(BaseModel):
    email: EmailStr


class ResetPasswordSchema(BaseModel):
    email: EmailStr
    new_password: str = Field(min_length=6, max_length=20)
    reset_token: Optional[str] = None


class ChangePasswordSchema(BaseModel):
    current_password: str
    new_password: str = Field(min_length=6, max_length=20)


class OTPVerificationSchema(BaseModel):
    email: EmailStr
    otp: str = Field(pattern=r"^\d{4}$")
    type: Literal["signup", "reset_password", "change_password"]
    password: Optional[str] = Field(default=None, min_length=6, max_length=20)


class OTPResendSchema(BaseModel):
    email: EmailStr
    type: Literal["signup", "reset_password", "change_password"] = "signup"
