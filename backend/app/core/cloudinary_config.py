import cloudinary

from app.core.exceptions import ServiceError
from app.database import settings


def configure_cloudinary() -> None:
    """Configure the Cloudinary SDK once from environment settings."""
    if (
        settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
        and settings.CLOUDINARY_API_SECRET
    ):
        cloudinary.config(
            cloud_name=settings.CLOUDINARY_CLOUD_NAME,
            api_key=settings.CLOUDINARY_API_KEY,
            api_secret=settings.CLOUDINARY_API_SECRET,
            secure=True,
        )


def ensure_cloudinary_configured() -> None:
    """Ensure Cloudinary credentials are present before performing asset operations."""
    if not (
        settings.CLOUDINARY_CLOUD_NAME
        and settings.CLOUDINARY_API_KEY
        and settings.CLOUDINARY_API_SECRET
    ):
        raise ServiceError(
            500,
            "Cloudinary credentials are not configured on the server.",
        )
    configure_cloudinary()


configure_cloudinary()
