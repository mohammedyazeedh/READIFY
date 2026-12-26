import io
import logging
from pathlib import Path
from typing import Optional

import cloudinary.uploader
from fastapi import UploadFile

from app.core.cloudinary_config import ensure_cloudinary_configured
from app.core.exceptions import ServiceError

logger = logging.getLogger(__name__)

CLOUDINARY_BOOK_COVERS_FOLDER = "readify/book_covers"
MAX_COVER_SIZE_BYTES = 5 * 1024 * 1024  # 5 MB

ALLOWED_EXTENSIONS = {
    ".jpg": "jpeg",
    ".jpeg": "jpeg",
    ".png": "png",
    ".webp": "webp",
}

ALLOWED_MIME_TYPES = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
}


def _detect_image_format(data: bytes) -> Optional[str]:
    """Detect actual image format from file magic bytes."""
    if data.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "webp"
    return None


async def upload_book_cover(upload: UploadFile) -> dict[str, str]:
    """Validate and upload a book cover image to Cloudinary without disk writes."""
    filename = upload.filename or ""
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ServiceError(
            400,
            "Unsupported image format. Allowed formats: JPG, JPEG, PNG, WEBP.",
        )

    content_type = (upload.content_type or "").lower()
    if content_type and content_type not in ALLOWED_MIME_TYPES:
        raise ServiceError(
            400,
            "Invalid image content type. Allowed formats: JPG, JPEG, PNG, WEBP.",
        )

    data = await upload.read(MAX_COVER_SIZE_BYTES + 1)
    if not data:
        raise ServiceError(400, "Uploaded image file is empty.")
    if len(data) > MAX_COVER_SIZE_BYTES:
        raise ServiceError(400, "Cover image size must not exceed 5 MB.")

    detected_format = _detect_image_format(data)
    if detected_format != ALLOWED_EXTENSIONS[ext]:
        raise ServiceError(
            400,
            "Uploaded file content does not match a valid JPG, PNG, or WEBP image.",
        )

    ensure_cloudinary_configured()

    try:
        result = cloudinary.uploader.upload(
            io.BytesIO(data),
            folder=CLOUDINARY_BOOK_COVERS_FOLDER,
            resource_type="image",
        )
    except Exception as exc:
        logger.exception("Cloudinary upload failed: %s", exc)
        raise ServiceError(
            502,
            "Failed to upload cover image to Cloudinary. Please try again.",
        )

    secure_url = result.get("secure_url")
    public_id = result.get("public_id")
    if not secure_url or not public_id:
        logger.error("Incomplete Cloudinary upload response: %s", result)
        raise ServiceError(
            502,
            "Cloudinary did not return a valid image URL and public ID.",
        )

    return {
        "secure_url": secure_url,
        "public_id": public_id,
    }


def delete_cloudinary_image(public_id: Optional[str]) -> bool:
    """Safely delete a Cloudinary image by public_id without raising on failures."""
    if not public_id:
        return False

    try:
        ensure_cloudinary_configured()
        result = cloudinary.uploader.destroy(
            public_id,
            resource_type="image",
        )
        if result.get("result") not in ("ok", "not found"):
            logger.warning(
                "Unexpected Cloudinary destroy response for %s: %s",
                public_id,
                result,
            )
            return False
        return True
    except Exception as exc:
        logger.exception(
            "Failed to delete Cloudinary asset %s: %s",
            public_id,
            exc,
        )
        return False
