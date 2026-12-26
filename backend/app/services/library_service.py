import calendar
from datetime import date, datetime, timedelta, timezone
from typing import Optional

from sqlalchemy import func, or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ServiceError
from app.models.book import Book
from app.models.favourite import Favourite
from app.models.library import Library
from app.schemas.library import (
    LibraryAddSchema,
    LibraryUpdateSchema,
    ReadingProgressUpdateSchema,
    validate_published_against_purchase,
)
from app.services.image_service import delete_cloudinary_image

VALID_READING_STATUSES = {
    "WANT_TO_READ",
    "READING",
    "COMPLETED",
    "ON_HOLD",
}


def _clean_optional_str(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    stripped = value.strip()
    return stripped or None


def compute_progress(current_page: int, total_pages: int) -> tuple[float, int]:
    """Return (progress_percentage, remaining_pages) safely."""
    if total_pages <= 0:
        return 0.0, 0
    clamped = max(0, min(current_page, total_pages))
    percentage = round((clamped / total_pages) * 100, 1)
    remaining = max(0, total_pages - clamped)
    return percentage, remaining


def serialize_library_entry(entry: Library, is_favourite: bool = False) -> dict:
    """Serialize a Library ORM entry joined with Book into a clean API dict."""
    book = entry.book
    total_pages = book.total_pages if book else 0
    current_page = entry.current_page or 0
    progress_percentage, remaining_pages = compute_progress(
        current_page, total_pages
    )

    return {
        "id": entry.id,
        "book_id": entry.book_id,
        "title": book.title if book else "",
        "author": book.author if book else "",
        "genre": book.genre if book else None,
        "publisher": book.publisher if book else None,
        "published_year": book.published_year if book else None,
        "description": book.description if book else None,
        "cover_image": book.cover_image if book else None,
        "cover_public_id": book.cover_public_id if book else None,
        "total_pages": total_pages,
        "reading_status": entry.reading_status,
        "current_page": current_page,
        "remaining_pages": remaining_pages,
        "progress_percentage": progress_percentage,
        "is_favourite": is_favourite,
        "purchase_date": entry.purchase_date,
        "purchase_price": entry.purchase_price,
        "completed_at": (
            entry.completed_at.isoformat() if entry.completed_at else None
        ),
        "created_at": entry.created_at.isoformat() if entry.created_at else None,
        "updated_at": entry.updated_at.isoformat() if entry.updated_at else None,
    }


def get_owned_library_entry(
    db: Session, user_id: int, library_id: int
) -> Library:
    """Fetch a Library row by id and verify ownership by user_id."""
    if library_id <= 0:
        raise ServiceError(400, "Invalid library ID")

    entry = (
        db.query(Library)
        .options(joinedload(Library.book))
        .filter(Library.id == library_id)
        .first()
    )
    if not entry:
        raise ServiceError(404, "Library item not found")
    if entry.user_id != user_id:
        raise ServiceError(
            403, "You do not have permission to access this library item"
        )
    return entry


def _get_favourite_book_ids(db: Session, user_id: int) -> set[int]:
    rows = db.query(Favourite.book_id).filter(Favourite.user_id == user_id).all()
    return {row[0] for row in rows}


def validate_before_add_upload(
    db: Session, user_id: int, payload: LibraryAddSchema
) -> None:
    """Validate book creation rules before performing any Cloudinary upload."""
    if payload.book_id is not None:
        book = db.query(Book).filter(Book.id == payload.book_id).first()
        if not book:
            raise ServiceError(404, "Book not found")
        if book.user_id is not None and book.user_id != user_id:
            raise ServiceError(
                403, "You do not have permission to access this book"
            )
        duplicate = (
            db.query(Library)
            .filter(Library.user_id == user_id, Library.book_id == book.id)
            .first()
        )
        if duplicate:
            raise ServiceError(409, "This book is already in your library")
        if payload.current_page > book.total_pages:
            raise ServiceError(
                400,
                f"Current page cannot exceed total pages ({book.total_pages})",
            )
        return

    title = _clean_optional_str(payload.title)
    author = _clean_optional_str(payload.author)
    if not title or not author or payload.total_pages is None:
        raise ServiceError(
            400,
            "Provide either an existing book_id or title, author, and total_pages",
        )

    if payload.current_page > payload.total_pages:
        raise ServiceError(
            400,
            f"Current page cannot exceed total pages ({payload.total_pages})",
        )

    existing_book = (
        db.query(Book)
        .filter(
            func.lower(Book.title) == title.lower(),
            func.lower(Book.author) == author.lower(),
            or_(Book.user_id == user_id, Book.user_id.is_(None)),
        )
        .first()
    )
    if existing_book:
        duplicate = (
            db.query(Library)
            .filter(
                Library.user_id == user_id, Library.book_id == existing_book.id
            )
            .first()
        )
        if duplicate:
            raise ServiceError(409, "This book is already in your library")


def _resolve_or_create_book(
    db: Session, user_id: int, payload: LibraryAddSchema
) -> Book:
    """Return an existing Book or create a new Book record."""
    if payload.book_id is not None:
        book = db.query(Book).filter(Book.id == payload.book_id).first()
        if not book:
            raise ServiceError(404, "Book not found")
        if book.user_id is not None and book.user_id != user_id:
            raise ServiceError(
                403, "You do not have permission to access this book"
            )
        return book

    title = _clean_optional_str(payload.title)
    author = _clean_optional_str(payload.author)
    if not title or not author or payload.total_pages is None:
        raise ServiceError(
            400,
            "Provide either an existing book_id or title, author, and total_pages",
        )

    existing_book = (
        db.query(Book)
        .filter(
            func.lower(Book.title) == title.lower(),
            func.lower(Book.author) == author.lower(),
            or_(Book.user_id == user_id, Book.user_id.is_(None)),
        )
        .first()
    )

    if existing_book:
        if payload.cover_image and not existing_book.cover_image:
            existing_book.cover_image = _clean_optional_str(payload.cover_image)
            existing_book.cover_public_id = _clean_optional_str(
                payload.cover_public_id
            )
        return existing_book

    book = Book(
        user_id=user_id,
        title=title,
        author=author,
        genre=_clean_optional_str(payload.genre),
        publisher=_clean_optional_str(payload.publisher),
        published_year=payload.published_year,
        description=_clean_optional_str(payload.description),
        cover_image=_clean_optional_str(payload.cover_image),
        cover_public_id=_clean_optional_str(payload.cover_public_id),
        total_pages=payload.total_pages,
    )
    db.add(book)
    db.flush()
    return book


def apply_progress_and_status(
    entry: Library,
    total_pages: int,
    new_page: Optional[int] = None,
    new_status: Optional[str] = None,
) -> None:
    """Validate and synchronize current_page, reading_status, and completed_at."""
    if new_page is not None:
        if new_page < 0:
            raise ServiceError(400, "Current page cannot be negative")
        if new_page > total_pages:
            raise ServiceError(
                400,
                f"Current page cannot exceed total pages ({total_pages})",
            )

    if new_status is not None:
        if new_status not in VALID_READING_STATUSES:
            raise ServiceError(400, "Invalid reading status")

    if new_status == "COMPLETED":
        entry.reading_status = "COMPLETED"
        entry.current_page = total_pages
        entry.completed_at = entry.completed_at or datetime.now(timezone.utc)
        return

    if new_status == "WANT_TO_READ":
        entry.reading_status = "WANT_TO_READ"
        entry.current_page = 0
        entry.completed_at = None
        return

    if new_status == "ON_HOLD":
        entry.reading_status = "ON_HOLD"
        entry.completed_at = None
        if entry.current_page > total_pages:
            entry.current_page = total_pages
        return

    if new_page is not None:
        entry.current_page = new_page

    if entry.current_page == total_pages and total_pages > 0:
        entry.reading_status = "COMPLETED"
        entry.completed_at = entry.completed_at or datetime.now(timezone.utc)
        return

    if new_status == "READING":
        entry.reading_status = "READING"
        entry.completed_at = None
        return

    if new_page is not None and new_page > 0 and entry.reading_status in (
        "WANT_TO_READ",
        "ON_HOLD",
        "COMPLETED",
    ):
        entry.reading_status = "READING"
        entry.completed_at = None
    elif new_page is not None and new_page < total_pages and entry.reading_status == "COMPLETED":
        entry.completed_at = None


def add_library_item(db: Session, user_id: int, payload: LibraryAddSchema) -> dict:
    """Add a book to the authenticated user's personal library."""
    book = _resolve_or_create_book(db, user_id, payload)

    duplicate = (
        db.query(Library)
        .filter(Library.user_id == user_id, Library.book_id == book.id)
        .first()
    )
    if duplicate:
        raise ServiceError(409, "This book is already in your library")

    if payload.current_page > book.total_pages:
        raise ServiceError(
            400,
            f"Current page cannot exceed total pages ({book.total_pages})",
        )

    entry = Library(
        user_id=user_id,
        book_id=book.id,
        reading_status=payload.reading_status,
        current_page=payload.current_page,
        purchase_date=_clean_optional_str(payload.purchase_date),
        purchase_price=payload.purchase_price,
    )
    apply_progress_and_status(
        entry,
        book.total_pages,
        new_page=payload.current_page,
        new_status=payload.reading_status,
    )

    try:
        db.add(entry)
        db.commit()
        db.refresh(entry)
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "This book is already in your library")

    entry = get_owned_library_entry(db, user_id, entry.id)
    fav_ids = _get_favourite_book_ids(db, user_id)
    return serialize_library_entry(entry, is_favourite=entry.book_id in fav_ids)


def list_library_items(
    db: Session,
    user_id: int,
    search: Optional[str] = None,
    status: Optional[str] = None,
    genre: Optional[str] = None,
    author: Optional[str] = None,
    sort_by: str = "RECENT",
    page: int = 1,
    page_size: int = 12,
) -> dict:
    """List, search, filter, sort, and paginate the user's library items."""
    query = (
        db.query(Library)
        .join(Book, Library.book_id == Book.id)
        .options(joinedload(Library.book))
        .filter(Library.user_id == user_id)
    )

    clean_search = _clean_optional_str(search)
    if clean_search:
        pattern = f"%{clean_search}%"
        query = query.filter(
            or_(
                Book.title.ilike(pattern),
                Book.author.ilike(pattern),
            )
        )

    clean_status = _clean_optional_str(status)
    if clean_status and clean_status.upper() != "ALL":
        status_upper = clean_status.upper()
        if status_upper not in VALID_READING_STATUSES:
            raise ServiceError(400, "Invalid reading status filter")
        query = query.filter(Library.reading_status == status_upper)

    clean_genre = _clean_optional_str(genre)
    if clean_genre and clean_genre.upper() != "ALL":
        query = query.filter(func.lower(Book.genre) == clean_genre.lower())

    clean_author = _clean_optional_str(author)
    if clean_author and clean_author.upper() != "ALL":
        query = query.filter(func.lower(Book.author) == clean_author.lower())

    sort_key = (sort_by or "RECENT").upper()
    if sort_key == "OLDEST":
        query = query.order_by(Library.created_at.asc(), Library.id.asc())
    elif sort_key == "TITLE_ASC":
        query = query.order_by(func.lower(Book.title).asc(), Library.id.asc())
    elif sort_key == "TITLE_DESC":
        query = query.order_by(func.lower(Book.title).desc(), Library.id.desc())
    else:
        query = query.order_by(Library.created_at.desc(), Library.id.desc())

    total_items = query.count()
    safe_page_size = max(1, min(page_size, 100))
    total_pages = max(1, (total_items + safe_page_size - 1) // safe_page_size)
    safe_page = max(1, min(page, total_pages))

    entries = (
        query.offset((safe_page - 1) * safe_page_size)
        .limit(safe_page_size)
        .all()
    )

    fav_ids = _get_favourite_book_ids(db, user_id)
    items = [
        serialize_library_entry(entry, is_favourite=entry.book_id in fav_ids)
        for entry in entries
    ]

    return {
        "items": items,
        "pagination": {
            "current_page": safe_page,
            "total_pages": total_pages,
            "total_items": total_items,
            "page_size": safe_page_size,
        },
    }


def get_library_item(db: Session, user_id: int, library_id: int) -> dict:
    """Return a single library entry owned by the authenticated user."""
    entry = get_owned_library_entry(db, user_id, library_id)
    fav_ids = _get_favourite_book_ids(db, user_id)
    return serialize_library_entry(entry, is_favourite=entry.book_id in fav_ids)


def _is_public_id_referenced_elsewhere(
    db: Session, public_id: str, exclude_book_id: Optional[int] = None
) -> bool:
    query = db.query(Book.id).filter(Book.cover_public_id == public_id)
    if exclude_book_id is not None:
        query = query.filter(Book.id != exclude_book_id)
    return query.first() is not None


def update_library_item(
    db: Session,
    user_id: int,
    library_id: int,
    payload: LibraryUpdateSchema,
) -> dict:
    """Update library entry fields and replace/remove Cloudinary cover safely."""
    entry = get_owned_library_entry(db, user_id, library_id)
    book = entry.book
    old_public_id_to_delete: Optional[str] = None

    if payload.title is not None:
        book.title = payload.title.strip()
    if payload.author is not None:
        book.author = payload.author.strip()
    if payload.clear_genre:
        book.genre = None
    elif payload.genre is not None:
        book.genre = _clean_optional_str(payload.genre)

    if payload.clear_publisher:
        book.publisher = None
    elif payload.publisher is not None:
        book.publisher = _clean_optional_str(payload.publisher)

    if payload.clear_published_year:
        book.published_year = None
    elif payload.published_year is not None:
        book.published_year = payload.published_year

    if payload.clear_description:
        book.description = None
    elif payload.description is not None:
        book.description = _clean_optional_str(payload.description)

    if payload.cover_image is not None:
        new_cover = _clean_optional_str(payload.cover_image)
        new_public_id = _clean_optional_str(payload.cover_public_id)
        if (
            book.cover_public_id
            and book.cover_public_id != new_public_id
            and (book.user_id is None or book.user_id == user_id)
        ):
            old_public_id_to_delete = book.cover_public_id
        book.cover_image = new_cover
        book.cover_public_id = new_public_id
    elif payload.remove_cover:
        if book.cover_public_id and (
            book.user_id is None or book.user_id == user_id
        ):
            old_public_id_to_delete = book.cover_public_id
        book.cover_image = None
        book.cover_public_id = None

    if payload.total_pages is not None:
        book.total_pages = payload.total_pages
    if payload.clear_purchase_date:
        entry.purchase_date = None
    elif payload.purchase_date is not None:
        entry.purchase_date = _clean_optional_str(payload.purchase_date)
    if payload.clear_purchase_price:
        entry.purchase_price = None
    elif payload.purchase_price is not None:
        entry.purchase_price = payload.purchase_price

    try:
        validate_published_against_purchase(
            book.published_year, entry.purchase_date
        )
    except ValueError as exc:
        raise ServiceError(422, str(exc))

    apply_progress_and_status(
        entry,
        book.total_pages,
        new_page=payload.current_page,
        new_status=payload.reading_status,
    )

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "Conflicting book metadata")

    # Delete old Cloudinary asset ONLY after DB commit succeeds
    if old_public_id_to_delete and not _is_public_id_referenced_elsewhere(
        db, old_public_id_to_delete, exclude_book_id=book.id
    ):
        delete_cloudinary_image(old_public_id_to_delete)

    entry = get_owned_library_entry(db, user_id, library_id)
    fav_ids = _get_favourite_book_ids(db, user_id)
    return serialize_library_entry(entry, is_favourite=entry.book_id in fav_ids)


def update_library_progress(
    db: Session,
    user_id: int,
    library_id: int,
    payload: ReadingProgressUpdateSchema,
) -> dict:
    """Update reading progress (current_page and/or reading_status) for a library book."""
    entry = get_owned_library_entry(db, user_id, library_id)
    apply_progress_and_status(
        entry,
        entry.book.total_pages,
        new_page=payload.current_page,
        new_status=payload.reading_status,
    )
    db.commit()
    entry = get_owned_library_entry(db, user_id, library_id)
    fav_ids = _get_favourite_book_ids(db, user_id)
    return serialize_library_entry(entry, is_favourite=entry.book_id in fav_ids)


def delete_library_item(db: Session, user_id: int, library_id: int) -> None:
    """Remove library entry and safely clean up unshared book + Cloudinary image."""
    entry = get_owned_library_entry(db, user_id, library_id)
    book = entry.book
    book_id = entry.book_id
    public_id_to_delete = (
        book.cover_public_id
        if book and (book.user_id is None or book.user_id == user_id)
        else None
    )

    db.delete(entry)
    db.flush()

    other_library_ref = (
        db.query(Library.id).filter(Library.book_id == book_id).first()
    )
    other_fav_ref = (
        db.query(Favourite.id).filter(Favourite.book_id == book_id).first()
    )

    deleted_book = False
    if book and not other_library_ref and not other_fav_ref:
        db.delete(book)
        deleted_book = True

    db.commit()

    if (
        deleted_book
        and public_id_to_delete
        and not _is_public_id_referenced_elsewhere(db, public_id_to_delete)
    ):
        delete_cloudinary_image(public_id_to_delete)


def get_library_stats(db: Session, user_id: int) -> dict:
    """Return aggregate library counts for the authenticated user."""
    entries = db.query(Library).filter(Library.user_id == user_id).all()
    total_books = len(entries)
    currently_reading = sum(
        1 for e in entries if e.reading_status == "READING"
    )
    completed = sum(1 for e in entries if e.reading_status == "COMPLETED")
    want_to_read = sum(1 for e in entries if e.reading_status == "WANT_TO_READ")
    on_hold = sum(1 for e in entries if e.reading_status == "ON_HOLD")
    favourite_count = (
        db.query(Favourite).filter(Favourite.user_id == user_id).count()
    )

    return {
        "total_books": total_books,
        "currently_reading": currently_reading,
        "completed": completed,
        "want_to_read": want_to_read,
        "on_hold": on_hold,
        "favourite_books": favourite_count,
    }


def _to_local_date(dt: Optional[datetime], local_tz) -> Optional[date]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(local_tz).date()


def get_reading_statistics(
    db: Session, user_id: int, period: str = "weekly"
) -> dict:
    """Aggregate real reading statistics by weekly, monthly, or yearly period."""
    period_key = (period or "weekly").strip().lower()
    if period_key not in {"weekly", "monthly", "yearly"}:
        raise ServiceError(400, "Period must be one of: weekly, monthly, yearly")

    now_local = datetime.now().astimezone()
    local_tz = now_local.tzinfo
    today = now_local.date()

    rows = (
        db.query(
            Library.reading_status,
            Library.current_page,
            Library.completed_at,
            Library.created_at,
            Library.updated_at,
        )
        .filter(Library.user_id == user_id)
        .all()
    )

    if period_key == "weekly":
        week_start = today - timedelta(days=today.weekday())
        week_end = week_start + timedelta(days=6)
        period_label = (
            f"{week_start.strftime('%b %d')} – {week_end.strftime('%b %d, %Y')}"
        )
        buckets = []
        date_to_idx = {}
        for offset in range(7):
            day = week_start + timedelta(days=offset)
            date_to_idx[day] = offset
            buckets.append(
                {
                    "label": day.strftime("%a"),
                    "full_label": day.strftime("%a, %b %d"),
                    "pages_read": 0,
                    "books_completed": 0,
                    "books_added": 0,
                }
            )

        for reading_status, current_page, completed_at, created_at, updated_at in rows:
            pages = max(0, int(current_page or 0))
            activity_date = _to_local_date(updated_at or created_at, local_tz)
            added_date = _to_local_date(created_at, local_tz)
            completed_date = (
                _to_local_date(completed_at or updated_at or created_at, local_tz)
                if reading_status == "COMPLETED"
                else None
            )

            if activity_date in date_to_idx:
                buckets[date_to_idx[activity_date]]["pages_read"] += pages
            if completed_date in date_to_idx:
                buckets[date_to_idx[completed_date]]["books_completed"] += 1
            if added_date in date_to_idx:
                buckets[date_to_idx[added_date]]["books_added"] += 1

    elif period_key == "monthly":
        days_in_month = calendar.monthrange(today.year, today.month)[1]
        month_abbr = calendar.month_abbr[today.month]
        period_label = today.strftime("%B %Y")
        week_ranges = [(1, 7), (8, 14), (15, 21), (22, 28)]
        if days_in_month > 28:
            week_ranges.append((29, days_in_month))

        buckets = [
            {
                "label": f"Week {idx + 1}",
                "full_label": f"{month_abbr} {start_day}–{end_day}",
                "pages_read": 0,
                "books_completed": 0,
                "books_added": 0,
            }
            for idx, (start_day, end_day) in enumerate(week_ranges)
        ]

        for reading_status, current_page, completed_at, created_at, updated_at in rows:
            pages = max(0, int(current_page or 0))
            activity_date = _to_local_date(updated_at or created_at, local_tz)
            added_date = _to_local_date(created_at, local_tz)
            completed_date = (
                _to_local_date(completed_at or updated_at or created_at, local_tz)
                if reading_status == "COMPLETED"
                else None
            )

            if (
                activity_date
                and activity_date.year == today.year
                and activity_date.month == today.month
            ):
                buckets[(activity_date.day - 1) // 7]["pages_read"] += pages
            if (
                completed_date
                and completed_date.year == today.year
                and completed_date.month == today.month
            ):
                buckets[(completed_date.day - 1) // 7]["books_completed"] += 1
            if (
                added_date
                and added_date.year == today.year
                and added_date.month == today.month
            ):
                buckets[(added_date.day - 1) // 7]["books_added"] += 1

    else:
        period_label = str(today.year)
        buckets = [
            {
                "label": calendar.month_abbr[m],
                "full_label": f"{calendar.month_name[m]} {today.year}",
                "pages_read": 0,
                "books_completed": 0,
                "books_added": 0,
            }
            for m in range(1, 13)
        ]

        for reading_status, current_page, completed_at, created_at, updated_at in rows:
            pages = max(0, int(current_page or 0))
            activity_date = _to_local_date(updated_at or created_at, local_tz)
            added_date = _to_local_date(created_at, local_tz)
            completed_date = (
                _to_local_date(completed_at or updated_at or created_at, local_tz)
                if reading_status == "COMPLETED"
                else None
            )

            if activity_date and activity_date.year == today.year:
                buckets[activity_date.month - 1]["pages_read"] += pages
            if completed_date and completed_date.year == today.year:
                buckets[completed_date.month - 1]["books_completed"] += 1
            if added_date and added_date.year == today.year:
                buckets[added_date.month - 1]["books_added"] += 1

    total_pages_read = sum(item["pages_read"] for item in buckets)
    total_books_completed = sum(item["books_completed"] for item in buckets)
    total_books_added = sum(item["books_added"] for item in buckets)

    return {
        "period": period_key,
        "period_label": period_label,
        "total_pages_read": total_pages_read,
        "total_books_completed": total_books_completed,
        "total_books_added": total_books_added,
        "series": buckets,
    }
