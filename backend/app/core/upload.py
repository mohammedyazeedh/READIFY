import uuid
from pathlib import Path
from typing import Optional

from fastapi import UploadFile

from app.core.exceptions import ServiceError

BASE_DIR = Path(__file__).resolve().parent.parent.parent
UPLOAD_ROOT = BASE_DIR / "uploads"
COVERS_DIR = UPLOAD_ROOT / "covers"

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


def ensure_upload_dirs() -> None:
    COVERS_DIR.mkdir(parents=True, exist_ok=True)


def _matches_magic_bytes(data: bytes, expected_kind: str) -> bool:
    if expected_kind == "jpeg":
        return data.startswith(b"\xff\xd8\xff")
    if expected_kind == "png":
        return data.startswith(b"\x89PNG\r\n\x1a\n")
    if expected_kind == "webp":
        return len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP"
    return False


async def save_cover_image(upload: UploadFile) -> str:
    """Validate and store an uploaded book cover image, returning its URL path."""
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

    expected_kind = ALLOWED_EXTENSIONS[ext]
    if not _matches_magic_bytes(data, expected_kind):
        raise ServiceError(
            400,
            "Uploaded file does not match a valid JPG, PNG, or WEBP image.",
        )

    ensure_upload_dirs()
    stored_name = f"{uuid.uuid4().hex}{ext}"
    target_path = COVERS_DIR / stored_name
    target_path.write_bytes(data)

    return f"/uploads/covers/{stored_name}"


def delete_local_cover_file(cover_path: Optional[str]) -> None:
    """Delete a locally stored cover image safely if it lives inside COVERS_DIR."""
    if not cover_path or not cover_path.startswith("/uploads/covers/"):
        return
    filename = Path(cover_path).name
    candidate = (COVERS_DIR / filename).resolve()
    try:
        candidate.relative_to(COVERS_DIR.resolve())
    except ValueError:
        return
    if candidate.is_file():
        candidate.unlink(missing_ok=True)
