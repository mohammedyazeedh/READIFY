from typing import Optional

from fastapi import APIRouter, Depends, File, Form, Query, Request, UploadFile, status
from pydantic import ValidationError
from sqlalchemy.orm import Session

from app.core.exceptions import ServiceError
from app.database import get_db
from app.models.user import User
from app.routers.auth import get_current_user
from app.schemas.library import (
    LibraryAddSchema,
    LibraryUpdateSchema,
    ReadingProgressUpdateSchema,
)
from app.services.image_service import delete_cloudinary_image, upload_book_cover
from app.services.library_service import (
    add_library_item,
    delete_library_item,
    get_library_item,
    get_library_stats,
    get_owned_library_entry,
    get_reading_statistics,
    list_library_items,
    update_library_item,
    update_library_progress,
    validate_before_add_upload,
)

router = APIRouter(
    prefix="/library",
    tags=["Library"],
)


def _format_validation_error(exc: ValidationError) -> ServiceError:
    first_err = exc.errors()[0]
    field = ".".join(str(part) for part in first_err.get("loc", []))
    msg = first_err.get("msg", "Invalid input")
    if msg.startswith("Value error, "):
        msg = msg[len("Value error, "):]
    return ServiceError(422, f"{field}: {msg}" if field else msg)


def _empty_to_none(val: Optional[str]) -> Optional[str]:
    if val is None:
        return None
    stripped = val.strip()
    return stripped or None


def _parse_strict_int(
    raw: Optional[str], field_label: str, required: bool = False
) -> Optional[int]:
    if raw is None or raw.strip() == "":
        if required:
            raise ServiceError(422, f"{field_label} is required.")
        return None
    stripped = raw.strip()
    if stripped.startswith("-"):
        body = stripped[1:]
        if not body.isdigit():
            raise ServiceError(
                422, f"{field_label} must be a valid whole number."
            )
        return int(stripped)
    if not stripped.isdigit():
        raise ServiceError(
            422, f"{field_label} must be a valid whole number."
        )
    return int(stripped)


def _parse_optional_float(raw: Optional[str], field_label: str) -> Optional[float]:
    if raw is None or raw.strip() == "":
        return None
    try:
        value = float(raw.strip())
    except ValueError:
        raise ServiceError(422, f"{field_label} must be a valid number.")
    if value < 0:
        raise ServiceError(422, f"{field_label} cannot be negative.")
    return value


def _parse_reading_status(
    raw: Optional[str], default_value: Optional[str] = None
) -> Optional[str]:
    if raw is None:
        return default_value
    stripped = raw.strip()
    if not stripped:
        raise ServiceError(422, "Reading status is required.")
    return stripped


@router.post("/add", status_code=status.HTTP_201_CREATED)
async def add_book_to_library(
    title: Optional[str] = Form(default=None),
    author: Optional[str] = Form(default=None),
    total_pages: Optional[str] = Form(default=None),
    reading_status: Optional[str] = Form(default=None),
    current_page: Optional[str] = Form(default="0"),
    genre: Optional[str] = Form(default=None),
    publisher: Optional[str] = Form(default=None),
    published_year: Optional[str] = Form(default=None),
    description: Optional[str] = Form(default=None),
    purchase_date: Optional[str] = Form(default=None),
    purchase_price: Optional[str] = Form(default=None),
    book_id: Optional[int] = Form(default=None),
    cover_image: Optional[UploadFile] = File(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    parsed_total_pages = _parse_strict_int(
        total_pages, "Total pages", required=(book_id is None)
    )
    parsed_current_page = _parse_strict_int(
        current_page, "Current page", required=False
    )
    parsed_published_year = _parse_strict_int(
        published_year, "Published year", required=False
    )
    parsed_purchase_price = _parse_optional_float(
        purchase_price, "Purchase price"
    )
    parsed_status = _parse_reading_status(reading_status, default_value=None)
    if parsed_status is None:
        raise ServiceError(422, "Reading status is required.")

    if book_id is None:
        if title is None or not title.strip():
            raise ServiceError(422, "Book name is required.")
        if author is None or not author.strip():
            raise ServiceError(422, "Author is required.")
        if genre is None or not genre.strip():
            raise ServiceError(422, "Genre is required.")
        if description is None or not description.strip():
            raise ServiceError(422, "Description is required.")
        if cover_image is None or not cover_image.filename:
            raise ServiceError(422, "Book cover image is required.")

    try:
        payload = LibraryAddSchema(
            book_id=book_id,
            title=title if book_id is None else None,
            author=author if book_id is None else None,
            total_pages=parsed_total_pages,
            reading_status=parsed_status,
            current_page=parsed_current_page if parsed_current_page is not None else 0,
            genre=_empty_to_none(genre),
            publisher=_empty_to_none(publisher),
            published_year=parsed_published_year,
            description=_empty_to_none(description),
            purchase_date=_empty_to_none(purchase_date),
            purchase_price=parsed_purchase_price,
        )
    except ValidationError as exc:
        raise _format_validation_error(exc)

    validate_before_add_upload(db, current_user.id, payload)

    uploaded_public_id: Optional[str] = None
    if cover_image is not None and cover_image.filename:
        uploaded = await upload_book_cover(cover_image)
        payload.cover_image = uploaded["secure_url"]
        payload.cover_public_id = uploaded["public_id"]
        uploaded_public_id = uploaded["public_id"]

    try:
        item = add_library_item(db, current_user.id, payload)
    except Exception:
        if uploaded_public_id:
            delete_cloudinary_image(uploaded_public_id)
        raise

    return {
        "success": True,
        "message": "Book added to your library",
        "data": item,
    }


@router.get("/")
def get_user_library(
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    genre: Optional[str] = Query(default=None),
    author: Optional[str] = Query(default=None),
    sort_by: str = Query(default="RECENT"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=12, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = list_library_items(
        db,
        current_user.id,
        search=search,
        status=status_filter,
        genre=genre,
        author=author,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )
    return {
        "success": True,
        "message": "Library fetched successfully",
        "data": result,
    }


@router.get("/stats")
def fetch_library_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stats = get_library_stats(db, current_user.id)
    return {
        "success": True,
        "message": "Library statistics fetched successfully",
        "data": stats,
    }


@router.get("/reading-statistics")
def fetch_reading_statistics(
    period: str = Query(default="weekly"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    statistics = get_reading_statistics(db, current_user.id, period=period)
    return {
        "success": True,
        "message": "Reading statistics fetched successfully",
        "data": statistics,
    }


@router.get("/{library_id}")
def get_single_library_item(
    library_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = get_library_item(db, current_user.id, library_id)
    return {
        "success": True,
        "message": "Library item fetched successfully",
        "data": item,
    }


@router.put("/{library_id}")
async def update_single_library_item(
    library_id: int,
    request: Request,
    title: Optional[str] = Form(default=None),
    author: Optional[str] = Form(default=None),
    total_pages: Optional[str] = Form(default=None),
    reading_status: Optional[str] = Form(default=None),
    current_page: Optional[str] = Form(default=None),
    genre: Optional[str] = Form(default=None),
    publisher: Optional[str] = Form(default=None),
    published_year: Optional[str] = Form(default=None),
    description: Optional[str] = Form(default=None),
    purchase_date: Optional[str] = Form(default=None),
    purchase_price: Optional[str] = Form(default=None),
    remove_cover: bool = Form(default=False),
    cover_image: Optional[UploadFile] = File(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Verify ownership before any Cloudinary asset upload
    get_owned_library_entry(db, current_user.id, library_id)

    raw_form = await request.form()

    def _raw_str(key: str, fallback: Optional[str]) -> Optional[str]:
        val = raw_form.get(key)
        return val if isinstance(val, str) else fallback

    raw_title = _raw_str("title", title)
    raw_author = _raw_str("author", author)
    raw_total_pages = _raw_str("total_pages", total_pages)
    raw_status = _raw_str("reading_status", reading_status)
    raw_current_page = _raw_str("current_page", current_page)
    raw_genre = _raw_str("genre", genre)
    raw_publisher = _raw_str("publisher", publisher)
    raw_published_year = _raw_str("published_year", published_year)
    raw_description = _raw_str("description", description)
    raw_purchase_date = _raw_str("purchase_date", purchase_date)
    raw_purchase_price = _raw_str("purchase_price", purchase_price)

    if "title" in raw_form and (raw_title is None or not raw_title.strip()):
        raise ServiceError(422, "Book name is required.")
    if "author" in raw_form and (raw_author is None or not raw_author.strip()):
        raise ServiceError(422, "Author is required.")
    if "total_pages" in raw_form and (
        raw_total_pages is None or not raw_total_pages.strip()
    ):
        raise ServiceError(422, "Total pages is required.")
    if "reading_status" in raw_form and (
        raw_status is None or not raw_status.strip()
    ):
        raise ServiceError(422, "Reading status is required.")
    if "genre" in raw_form and (raw_genre is None or not raw_genre.strip()):
        raise ServiceError(422, "Genre is required.")
    if "description" in raw_form and (
        raw_description is None or not raw_description.strip()
    ):
        raise ServiceError(422, "Description is required.")
    if remove_cover and (cover_image is None or not cover_image.filename):
        raise ServiceError(422, "Book cover image is required.")

    parsed_total_pages = (
        _parse_strict_int(raw_total_pages, "Total pages", required=True)
        if "total_pages" in raw_form
        else None
    )
    parsed_current_page = (
        _parse_strict_int(
            raw_current_page if raw_current_page is not None else "0",
            "Current page",
            required=False,
        )
        if "current_page" in raw_form
        else None
    )
    parsed_published_year = (
        _parse_strict_int(raw_published_year, "Published year", required=False)
        if "published_year" in raw_form
        else None
    )
    parsed_purchase_price = (
        _parse_optional_float(raw_purchase_price, "Purchase price")
        if "purchase_price" in raw_form
        else None
    )
    parsed_status = (
        _parse_reading_status(raw_status, default_value=None)
        if "reading_status" in raw_form
        else None
    )

    try:
        payload = LibraryUpdateSchema(
            title=raw_title if "title" in raw_form else None,
            author=raw_author if "author" in raw_form else None,
            total_pages=parsed_total_pages,
            reading_status=parsed_status,
            current_page=parsed_current_page,
            genre=_empty_to_none(raw_genre) if "genre" in raw_form else None,
            publisher=(
                _empty_to_none(raw_publisher) if "publisher" in raw_form else None
            ),
            published_year=parsed_published_year,
            description=(
                _empty_to_none(raw_description)
                if "description" in raw_form
                else None
            ),
            purchase_date=(
                _empty_to_none(raw_purchase_date)
                if "purchase_date" in raw_form
                else None
            ),
            purchase_price=parsed_purchase_price,
            remove_cover=remove_cover,
            clear_genre=(
                "genre" in raw_form and (raw_genre is None or not raw_genre.strip())
            ),
            clear_publisher=(
                "publisher" in raw_form
                and (raw_publisher is None or not raw_publisher.strip())
            ),
            clear_published_year=(
                "published_year" in raw_form
                and (
                    raw_published_year is None
                    or not raw_published_year.strip()
                )
            ),
            clear_description=(
                "description" in raw_form
                and (raw_description is None or not raw_description.strip())
            ),
            clear_purchase_date=(
                "purchase_date" in raw_form
                and (
                    raw_purchase_date is None or not raw_purchase_date.strip()
                )
            ),
            clear_purchase_price=(
                "purchase_price" in raw_form
                and (
                    raw_purchase_price is None
                    or not raw_purchase_price.strip()
                )
            ),
        )
    except ValidationError as exc:
        raise _format_validation_error(exc)

    uploaded_public_id: Optional[str] = None
    if cover_image is not None and cover_image.filename:
        uploaded = await upload_book_cover(cover_image)
        payload.cover_image = uploaded["secure_url"]
        payload.cover_public_id = uploaded["public_id"]
        uploaded_public_id = uploaded["public_id"]

    try:
        item = update_library_item(db, current_user.id, library_id, payload)
    except Exception:
        if uploaded_public_id:
            delete_cloudinary_image(uploaded_public_id)
        raise

    return {
        "success": True,
        "message": "Library item updated successfully",
        "data": item,
    }


@router.patch("/{library_id}/progress")
def patch_library_progress(
    library_id: int,
    payload: ReadingProgressUpdateSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = update_library_progress(db, current_user.id, library_id, payload)
    return {
        "success": True,
        "message": "Reading progress updated successfully",
        "data": item,
    }


@router.delete("/{library_id}")
def remove_from_library(
    library_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    delete_library_item(db, current_user.id, library_id)
    return {
        "success": True,
        "message": "Book removed from your library",
        "data": {"id": library_id},
    }
