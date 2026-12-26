import jwt
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.security import decode_access_token
from app.database import get_db
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordSchema,
    ForgotPasswordSchema,
    GoogleAuthSchema,
    LoginSchema,
    OTPResendSchema,
    OTPVerificationSchema,
    ResetPasswordSchema,
    SignupSchema,
)
from app.services.auth_service import (
    authenticate_google_user,
    change_password,
    forgot_password,
    login_user,
    resend_otp,
    reset_password,
    signup_user,
    verify_otp,
)

router = APIRouter(
    prefix="/auth",
    tags=["Authentication"],
)

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    """Resolve the currently authenticated verified user from a Bearer JWT."""
    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )

    try:
        payload = decode_access_token(credentials.credentials)
        user_id = int(payload.get("sub", ""))
    except (jwt.PyJWTError, ValueError, TypeError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )
    if not user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Account is not verified",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return user


@router.get("/me")
def get_me(current_user: User = Depends(get_current_user)):
    return {
        "success": True,
        "user": {
            "id": current_user.id,
            "name": current_user.name,
            "email": current_user.email,
            "is_verified": current_user.is_verified,
        },
    }


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup(user_data: SignupSchema, db: Session = Depends(get_db)):
    try:
        return signup_user(db, user_data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/login")
def login(user_data: LoginSchema, db: Session = Depends(get_db)):
    try:
        return login_user(db, user_data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/google")
def google_login(payload: GoogleAuthSchema, db: Session = Depends(get_db)):
    return authenticate_google_user(db, payload.id_token)


@router.post("/forgot-password")
def forgot_password_endpoint(
    user_data: ForgotPasswordSchema,
    db: Session = Depends(get_db),
):
    try:
        return forgot_password(db, user_data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/reset-password")
def reset_password_endpoint(
    user_data: ResetPasswordSchema,
    db: Session = Depends(get_db),
):
    try:
        return reset_password(db, user_data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/change-password")
def change_password_endpoint(
    user_data: ChangePasswordSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    try:
        return change_password(db, user_data, current_user.email)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/verify-otp")
def verify_otp_endpoint(
    otp_data: OTPVerificationSchema,
    db: Session = Depends(get_db),
):
    try:
        return verify_otp(
            db,
            email=otp_data.email,
            otp=otp_data.otp,
            otp_type=otp_data.type,
            password=otp_data.password,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/resend-otp")
def resend_otp_endpoint(
    otp_data: OTPResendSchema,
    db: Session = Depends(get_db),
):
    try:
        return resend_otp(db, otp_data)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))