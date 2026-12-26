from typing import Optional

from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ServiceError
from app.models.favourite import Favourite
from app.models.library import Library
from app.services.library_service import (
    VALID_READING_STATUSES,
    apply_progress_and_status,
    compute_progress,
    get_owned_library_entry,
    serialize_library_entry,
)


def list_reading_books(
    db: Session,
    user_id: int,
    status: Optional[str] = "CURRENTLY_READING",
) -> list[dict]:
    """Fetch user's library entries filtered by reading status (defaults to CURRENTLY_READING)."""
    query = (
        db.query(Library)
        .options(joinedload(Library.book))
        .filter(Library.user_id == user_id)
    )

    if status and status.upper() != "ALL":
        clean_status = status.upper()
        if clean_status not in VALID_READING_STATUSES:
            raise ServiceError(400, "Invalid reading status")
        query = query.filter(Library.reading_status == clean_status)

    entries = query.order_by(Library.updated_at.desc(), Library.id.desc()).all()
    fav_ids = {
        row[0]
        for row in db.query(Favourite.book_id)
        .filter(Favourite.user_id == user_id)
        .all()
    }
    return [
        serialize_library_entry(entry, is_favourite=entry.book_id in fav_ids)
        for entry in entries
    ]


def get_book_reading_progress(
    db: Session, user_id: int, library_id: int
) -> dict:
    """Return reading progress details for a single owned library entry."""
    entry = get_owned_library_entry(db, user_id, library_id)
    is_fav = (
        db.query(Favourite)
        .filter(
            Favourite.user_id == user_id,
            Favourite.book_id == entry.book_id,
        )
        .first()
        is not None
    )
    return serialize_library_entry(entry, is_favourite=is_fav)


def update_reading_progress(
    db: Session,
    user_id: int,
    library_id: int,
    current_page: int,
) -> dict:
    """Validate and update current_page, auto-completing when total_pages reached."""
    entry = get_owned_library_entry(db, user_id, library_id)
    apply_progress_and_status(
        entry,
        entry.book.total_pages,
        new_page=current_page,
    )
    db.commit()
    return get_book_reading_progress(db, user_id, library_id)


def update_reading_status(
    db: Session,
    user_id: int,
    library_id: int,
    reading_status: str,
) -> dict:
    """Validate and update reading_status for a single owned library entry."""
    entry = get_owned_library_entry(db, user_id, library_id)
    apply_progress_and_status(
        entry,
        entry.book.total_pages,
        new_status=reading_status,
    )
    db.commit()
    return get_book_reading_progress(db, user_id, library_id)


def get_reading_stats(db: Session, user_id: int) -> dict:
    """Calculate reading progress statistics across all user's library items."""
    entries = (
        db.query(Library)
        .options(joinedload(Library.book))
        .filter(Library.user_id == user_id)
        .all()
    )

    currently_reading = sum(
        1 for e in entries if e.reading_status == "CURRENTLY_READING"
    )
    completed_books = sum(
        1 for e in entries if e.reading_status == "COMPLETED"
    )

    total_pages_read = 0
    total_pages_remaining = 0
    progress_values: list[float] = []

    for entry in entries:
        total_pages = entry.book.total_pages if entry.book else 0
        current_page = min(entry.current_page or 0, total_pages)
        pct, rem = compute_progress(current_page, total_pages)
        total_pages_read += current_page
        total_pages_remaining += rem
        progress_values.append(pct)

    average_progress = (
        round(sum(progress_values) / len(progress_values), 1)
        if progress_values
        else 0.0
    )

    return {
        "total_books": len(entries),
        "currently_reading": currently_reading,
        "completed_books": completed_books,
        "total_pages_read": total_pages_read,
        "total_pages_remaining": total_pages_remaining,
        "average_progress": average_progress,
    }
