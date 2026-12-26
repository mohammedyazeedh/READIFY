import html
import logging
import smtplib
import ssl
from email.message import EmailMessage
from email.utils import formataddr

from app.core.exceptions import ServiceError
from app.database import settings

logger = logging.getLogger(__name__)

OTP_EXPIRY_MINUTES = 5

_PURPOSE_COPY = {
    "signup": {
        "subject": "READIFY – Verify Your Email Address",
        "heading": "Verify your READIFY account",
        "intro": (
            "Welcome to READIFY! Use the 4-digit verification code below "
            "to confirm your email address and activate your account."
        ),
    },
    "reset_password": {
        "subject": "READIFY – Password Reset Verification Code",
        "heading": "Reset your READIFY password",
        "intro": (
            "We received a request to reset your READIFY password. "
            "Enter the 4-digit verification code below to continue."
        ),
    },
    "change_password": {
        "subject": "READIFY – Confirm Your Password Change",
        "heading": "Confirm your password update",
        "intro": (
            "Enter the 4-digit verification code below to confirm updating "
            "the password on your READIFY account."
        ),
    },
}


def _build_otp_message(
    to_email: str,
    sender_email: str,
    otp: str,
    purpose: str,
) -> EmailMessage:
    copy = _PURPOSE_COPY.get(purpose, _PURPOSE_COPY["signup"])

    msg = EmailMessage()
    msg["Subject"] = copy["subject"]
    msg["From"] = formataddr(("READIFY", sender_email))
    msg["To"] = to_email

    plain_text = (
        f"{copy['heading']}\n\n"
        f"{copy['intro']}\n\n"
        f"Your 4-digit OTP code: {otp}\n\n"
        f"This code expires in {OTP_EXPIRY_MINUTES} minutes.\n"
        "If you did not request this email, you can safely ignore it.\n\n"
        "— READIFY (Your Books. Your Progress. Your Journey.)"
    )
    msg.set_content(plain_text)

    safe_heading = html.escape(copy["heading"])
    safe_intro = html.escape(copy["intro"])
    safe_otp = html.escape(otp)

    html_body = f"""\
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:24px;background-color:#f8fafc;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#0f172a;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e2e8f0;border-radius:14px;overflow:hidden;">
      <tr>
        <td style="padding:24px 28px;background-color:#0f172a;color:#ffffff;">
          <div style="font-size:20px;font-weight:700;letter-spacing:0.04em;">READIFY</div>
          <div style="font-size:12px;color:#cbd5e1;margin-top:4px;">Your Books. Your Progress. Your Journey.</div>
        </td>
      </tr>
      <tr>
        <td style="padding:28px;">
          <h1 style="margin:0 0 12px;font-size:20px;font-weight:700;color:#0f172a;">{safe_heading}</h1>
          <p style="margin:0 0 22px;font-size:14.5px;line-height:1.6;color:#334155;">{safe_intro}</p>
          <div style="text-align:center;margin:0 0 22px;">
            <span style="display:inline-block;padding:14px 28px;border-radius:12px;background-color:#eef2ff;border:1px solid #c7d2fe;color:#4f46e5;font-size:28px;font-weight:700;letter-spacing:0.35em;">{safe_otp}</span>
          </div>
          <p style="margin:0 0 10px;font-size:13.5px;color:#475569;">
            This verification code will expire in <strong>{OTP_EXPIRY_MINUTES} minutes</strong>.
          </p>
          <p style="margin:0;font-size:12.5px;color:#64748b;">
            If you did not request this verification, you can safely ignore this email.
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>
"""
    msg.add_alternative(html_body, subtype="html")
    return msg


def send_otp_email(to_email: str, otp: str, purpose: str = "signup") -> None:
    """Send an OTP email via Gmail SMTP with STARTTLS to the exact recipient."""
    host = (settings.EMAIL_HOST or "").strip()
    port = int(settings.EMAIL_PORT or 587)
    sender_email = (settings.EMAIL_USER or "").strip()
    sender_password = "".join((settings.EMAIL_PASSWORD or "").split())

    if not host or not sender_email or not sender_password:
        logger.error("SMTP email configuration is incomplete.")
        raise ServiceError(
            500, "Email service is not configured on the server."
        )

    recipient = (to_email or "").strip().lower()
    if not recipient:
        raise ServiceError(400, "Recipient email address is required.")

    message = _build_otp_message(
        to_email=recipient,
        sender_email=sender_email,
        otp=otp,
        purpose=purpose,
    )

    try:
        context = ssl.create_default_context()
        with smtplib.SMTP(host, port, timeout=15) as server:
            server.ehlo()
            server.starttls(context=context)
            server.ehlo()
            try:
                server.login(sender_email, sender_password)
            except (smtplib.SMTPAuthenticationError, smtplib.SMTPServerDisconnected):
                logger.error(
                    "Gmail SMTP authentication failed. Verify EMAIL_USER and 16-character EMAIL_PASSWORD App Password."
                )
                raise ServiceError(
                    502,
                    "Gmail SMTP authentication failed. Check EMAIL_USER and ensure EMAIL_PASSWORD is a valid 16-character Gmail App Password.",
                )
            server.send_message(message)
    except ServiceError:
        raise
    except smtplib.SMTPAuthenticationError:
        logger.error(
            "Gmail SMTP authentication failed. Verify EMAIL_USER and 16-character EMAIL_PASSWORD App Password."
        )
        raise ServiceError(
            502,
            "Gmail SMTP authentication failed. Check EMAIL_USER and ensure EMAIL_PASSWORD is a valid 16-character Gmail App Password.",
        )
    except (smtplib.SMTPException, OSError, TimeoutError):
        logger.error("SMTP error occurred while sending OTP email.")
        raise ServiceError(
            503,
            "Unable to send verification email right now. Please try again later.",
        )
