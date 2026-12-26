import logging
from datetime import datetime, timedelta, timezone
from typing import Optional

import jwt
from google.auth.exceptions import GoogleAuthError, TransportError
from google.auth.transport import requests as google_requests
from google.oauth2 import id_token as google_id_token
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import ServiceError
from app.core.security import (
    create_access_token,
    decode_access_token,
    generate_otp,
    hash_password,
    verify_password,
)
from app.database import settings
from app.models.otp import EmailOTP
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordSchema,
    ForgotPasswordSchema,
    LoginSchema,
    OTPResendSchema,
    ResetPasswordSchema,
    SignupSchema,
)
from app.services.email_service import OTP_EXPIRY_MINUTES, send_otp_email

logger = logging.getLogger(__name__)

OTP_RESEND_COOLDOWN_SECONDS = 55


def _normalize_email(email: str) -> str:
    return email.strip().lower()


def _scoped_otp_value(purpose: str, raw_otp: str) -> str:
    return f"{purpose}:{raw_otp}"


def _issue_and_send_otp(
    db: Session,
    email: str,
    purpose: str = "signup",
    enforce_cooldown: bool = False,
) -> EmailOTP:
    """Rate-limit, invalidate prior flow OTPs, create a 5-min OTP, and dispatch via SMTP."""
    normalized_email = _normalize_email(email)
    scope_prefix = f"{purpose}:"

    if enforce_cooldown:
        latest_otp = (
            db.query(EmailOTP)
            .filter(
                EmailOTP.email == normalized_email,
                EmailOTP.otp.like(f"{scope_prefix}%"),
            )
            .order_by(EmailOTP.created_at.desc(), EmailOTP.id.desc())
            .first()
        )
        if latest_otp and latest_otp.created_at is not None:
            created_at = latest_otp.created_at
            if created_at.tzinfo is None:
                created_at = created_at.replace(tzinfo=timezone.utc)
            elapsed = (datetime.now(timezone.utc) - created_at).total_seconds()
            if elapsed < OTP_RESEND_COOLDOWN_SECONDS:
                wait_seconds = max(
                    1, int(OTP_RESEND_COOLDOWN_SECONDS - elapsed)
                )
                raise ServiceError(
                    429,
                    f"Please wait {wait_seconds} seconds before requesting a new OTP.",
                )

    db.query(EmailOTP).filter(
        EmailOTP.email == normalized_email,
        EmailOTP.otp.like(f"{scope_prefix}%"),
    ).delete(synchronize_session=False)

    raw_otp = generate_otp()
    expires_at = datetime.now(timezone.utc) + timedelta(
        minutes=OTP_EXPIRY_MINUTES
    )
    new_otp = EmailOTP(
        email=normalized_email,
        otp=_scoped_otp_value(purpose, raw_otp),
        expires_at=expires_at,
    )
    db.add(new_otp)
    db.flush()

    try:
        send_otp_email(to_email=normalized_email, otp=raw_otp, purpose=purpose)
    except Exception:
        db.rollback()
        raise

    return new_otp


def get_user(db: Session, email: str) -> Optional[User]:
    """Fetch a user by normalized email address."""
    return db.query(User).filter(User.email == _normalize_email(email)).first()


def signup_user(db: Session, user_data: SignupSchema):
    """Register an unverified user and send an email verification OTP."""
    normalized_email = _normalize_email(user_data.email)
    existing_user = get_user(db, normalized_email)

    if existing_user:
        raise ValueError("Email already exists")

    new_user = User(
        name=user_data.name.strip(),
        email=normalized_email,
        password=hash_password(user_data.password),
        is_verified=False,
    )
    db.add(new_user)
    db.flush()

    _issue_and_send_otp(
        db, normalized_email, purpose="signup", enforce_cooldown=False
    )

    db.commit()
    db.refresh(new_user)

    return {
        "success": True,
        "message": "Signup successful. Please verify your email with the OTP.",
        "user": {
            "id": new_user.id,
            "name": new_user.name,
            "email": new_user.email,
            "is_verified": new_user.is_verified,
        },
    }


def login_user(db: Session, user_data: LoginSchema):
    """Authenticate a user; verified users get a JWT, unverified users get a new OTP."""
    existing_user = get_user(db, user_data.email)

    if not existing_user:
        raise ValueError("Invalid email or password")

    if not existing_user.password:
        raise ValueError(
            "This account uses Google Sign-In. Please continue with Google."
        )

    if not verify_password(user_data.password, existing_user.password):
        raise ValueError("Invalid email or password")

    if not existing_user.is_verified:
        _issue_and_send_otp(
            db, existing_user.email, purpose="signup", enforce_cooldown=False
        )
        db.commit()
        return {
            "success": False,
            "requires_verification": True,
            "email": existing_user.email,
            "message": "Account not verified. A new OTP has been sent to your email.",
        }

    access_token = create_access_token(existing_user.id)

    return {
        "success": True,
        "access_token": access_token,
        "token_type": "bearer",
    }


def change_password(db: Session, user_data: ChangePasswordSchema, email: str):
    """Validate current password and issue an OTP to confirm password change."""
    existing_user = get_user(db, email)

    if not existing_user:
        raise ValueError("User does not exist")

    if not existing_user.password:
        raise ValueError(
            "This account uses Google Sign-In and has no password yet. Please continue with Google."
        )

    if not verify_password(user_data.current_password, existing_user.password):
        raise ValueError("Invalid current password")

    if user_data.current_password == user_data.new_password:
        raise ValueError("New password must be different")

    _issue_and_send_otp(
        db,
        existing_user.email,
        purpose="change_password",
        enforce_cooldown=False,
    )
    db.commit()

    return {
        "success": True,
        "email": existing_user.email,
        "message": "OTP sent to verify password change",
    }


def forgot_password(db: Session, user_data: ForgotPasswordSchema):
    """Issue a password reset OTP for an existing password-enabled user."""
    existing_user = get_user(db, user_data.email)

    if not existing_user:
        raise ValueError("Invalid user")

    if not existing_user.password:
        raise ServiceError(
            400,
            "This account uses Google Sign-In and does not have a password. Please continue with Google.",
        )

    _issue_and_send_otp(
        db,
        existing_user.email,
        purpose="reset_password",
        enforce_cooldown=True,
    )
    db.commit()

    return {
        "success": True,
        "email": existing_user.email,
        "message": "OTP sent to your email",
    }


def reset_password(db: Session, user_data: ResetPasswordSchema):
    """Update a user's password after OTP verification and issue a login token."""
    existing_user = get_user(db, user_data.email)

    if not existing_user:
        raise ValueError("Invalid user")

    if not existing_user.password:
        raise ServiceError(
            400,
            "This account uses Google Sign-In. Please continue with Google.",
        )

    if not user_data.reset_token:
        raise ServiceError(
            400,
            "OTP verification is required before resetting your password.",
        )

    try:
        payload = decode_access_token(user_data.reset_token)
        if (
            payload.get("purpose") != "reset_password"
            or payload.get("sub") != str(existing_user.id)
        ):
            raise ValueError("Invalid or expired reset session")
    except jwt.PyJWTError:
        raise ValueError("Invalid or expired reset session")

    existing_user.password = hash_password(user_data.new_password)
    db.query(EmailOTP).filter(
        EmailOTP.email == existing_user.email,
        EmailOTP.otp.like("reset_password:%"),
    ).delete(synchronize_session=False)

    db.commit()
    db.refresh(existing_user)

    access_token = create_access_token(existing_user.id)

    return {
        "success": True,
        "message": "Password changed successfully",
        "access_token": access_token,
        "token_type": "bearer",
    }


def resend_otp(db: Session, user_data: OTPResendSchema):
    """Invalidate previous flow OTPs and send a fresh OTP to the registered email."""
    existing_user = get_user(db, user_data.email)

    if not existing_user:
        raise ValueError("Invalid user")

    otp_type = user_data.type
    if otp_type == "signup" and existing_user.is_verified:
        raise ValueError("Account is already verified. Please sign in.")
    if (
        otp_type in ("reset_password", "change_password")
        and not existing_user.password
    ):
        raise ServiceError(
            400,
            "This account uses Google Sign-In. Please continue with Google.",
        )

    _issue_and_send_otp(
        db,
        existing_user.email,
        purpose=otp_type,
        enforce_cooldown=True,
    )
    db.commit()

    return {
        "success": True,
        "message": "A new OTP has been sent to your email.",
    }


def verify_otp(
    db: Session,
    email: str,
    otp: str,
    otp_type: str,
    password: Optional[str] = None,
):
    """Verify an active flow-scoped OTP, apply the action, and clear used OTPs."""
    normalized_email = _normalize_email(email)
    existing_user = get_user(db, normalized_email)

    if not existing_user:
        raise ValueError("Invalid user")

    if otp_type not in ("reset_password", "change_password", "signup"):
        raise ValueError("Invalid type")

    if otp_type == "signup" and existing_user.is_verified:
        raise ValueError("Account is already verified. Please sign in.")

    if (
        otp_type in ("reset_password", "change_password")
        and not existing_user.password
    ):
        raise ServiceError(
            400,
            "This account uses Google Sign-In. Please continue with Google.",
        )

    scoped_otp = _scoped_otp_value(otp_type, otp)
    valid_otp = (
        db.query(EmailOTP)
        .filter(
            EmailOTP.email == normalized_email,
            EmailOTP.otp == scoped_otp,
        )
        .order_by(EmailOTP.created_at.desc(), EmailOTP.id.desc())
        .first()
    )

    if not valid_otp:
        raise ValueError("Invalid OTP")

    expires_at = valid_otp.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        db.delete(valid_otp)
        db.commit()
        raise ValueError("OTP has expired")

    if otp_type == "change_password":
        if not password:
            raise ValueError("Password is required")
        existing_user.password = hash_password(password)
    elif otp_type == "signup":
        existing_user.is_verified = True

    db.query(EmailOTP).filter(
        EmailOTP.email == normalized_email,
        EmailOTP.otp.like(f"{otp_type}:%"),
    ).delete(synchronize_session=False)
    db.commit()
    db.refresh(existing_user)

    response = {"success": True, "message": "OTP verified successfully"}
    if otp_type == "signup":
        response["access_token"] = create_access_token(existing_user.id)
        response["token_type"] = "bearer"
    elif otp_type == "reset_password":
        reset_payload = {
            "sub": str(existing_user.id),
            "purpose": "reset_password",
            "exp": datetime.now(timezone.utc) + timedelta(minutes=10),
        }

        response["reset_token"] = jwt.encode(
            reset_payload,
            settings.SECRET_KEY,
            algorithm="HS256",
        )

    return response


def verify_google_id_token(token: str) -> dict:
    """Verify a Google ID Token with Google's certs and validate issuer, audience, and email."""
    client_id = (settings.GOOGLE_CLIENT_ID or "").strip()
    if not client_id:
        raise ServiceError(
            500, "Google authentication is not configured on the server."
        )

    try:
        idinfo = google_id_token.verify_oauth2_token(
            token,
            google_requests.Request(),
            client_id,
            clock_skew_in_seconds=30,
        )
    except TransportError:
        raise ServiceError(
            503,
            "Unable to contact Google authentication service. Please try again.",
        )
    except (GoogleAuthError, ValueError) as exc:
        reason = str(exc).lower()
        if "audience" in reason:
            logger.warning("Google ID token verification failed: audience mismatch.")
        elif "too early" in reason:
            logger.warning(
                "Google ID token verification failed: system clock behind token iat."
            )
        elif "expired" in reason:
            logger.warning(
                "Google ID token verification failed: token expired or system clock ahead."
            )
        else:
            logger.warning(
                "Google ID token verification failed (%s).", type(exc).__name__
            )
        raise ServiceError(401, "Invalid or expired Google ID token.")

    issuer = idinfo.get("iss")
    if issuer not in ("accounts.google.com", "https://accounts.google.com"):
        raise ServiceError(401, "Invalid Google token issuer.")

    google_sub = str(idinfo.get("sub") or "").strip()
    email = _normalize_email(str(idinfo.get("email") or ""))
    email_verified = bool(idinfo.get("email_verified"))

    if not google_sub or not email:
        raise ServiceError(401, "Incomplete Google account information.")

    if not email_verified:
        raise ServiceError(400, "Your Google email address is not verified.")

    raw_name = str(idinfo.get("name") or "").strip()
    fallback_name = email.split("@")[0][:100]
    safe_name = (raw_name or fallback_name or "READIFY User")[:100]

    return {
        "google_id": google_sub,
        "email": email,
        "name": safe_name,
    }


def authenticate_google_user(db: Session, token: str) -> dict:
    """Authenticate or safely link/register a user from a verified Google ID Token."""
    claims = verify_google_id_token(token)
    google_sub = claims["google_id"]
    email = claims["email"]
    name = claims["name"]

    user = db.query(User).filter(User.google_id == google_sub).first()

    if user:
        changed = False
        if not user.is_verified:
            user.is_verified = True
            changed = True
        if changed:
            db.commit()
            db.refresh(user)
    else:
        existing_by_email = get_user(db, email)
        if existing_by_email:
            if (
                existing_by_email.google_id
                and existing_by_email.google_id != google_sub
            ):
                raise ServiceError(
                    409,
                    "This email is already linked to a different Google account.",
                )
            existing_by_email.google_id = google_sub
            if not existing_by_email.is_verified:
                existing_by_email.is_verified = True
            try:
                db.commit()
                db.refresh(existing_by_email)
            except IntegrityError:
                db.rollback()
                raise ServiceError(
                    409,
                    "This Google account is already linked to another user.",
                )
            user = existing_by_email
        else:
            new_user = User(
                name=name,
                email=email,
                password=None,
                google_id=google_sub,
                is_verified=True,
            )
            try:
                db.add(new_user)
                db.commit()
                db.refresh(new_user)
            except IntegrityError:
                db.rollback()
                raise ServiceError(
                    409,
                    "Unable to create account due to conflicting Google or email details.",
                )
            user = new_user

    access_token = create_access_token(user.id)
    return {
        "success": True,
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user.id,
            "name": user.name,
            "email": user.email,
            "is_verified": user.is_verified,
        },
    }
