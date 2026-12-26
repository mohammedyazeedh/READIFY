from typing import Optional

from sqlalchemy import or_
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ServiceError
from app.models.book import Book
from app.models.favourite import Favourite
from app.models.library import Library


def _serialize_favourite(
    fav: Favourite, library_entry: Optional[Library] = None
) -> dict:
    book = fav.book
    return {
        "id": fav.id,
        "book_id": fav.book_id,
        "library_id": library_entry.id if library_entry else None,
        "title": book.title if book else "",
        "author": book.author if book else "",
        "description": book.description if book else None,
        "cover_image": book.cover_image if book else None,
        "total_pages": book.total_pages if book else 0,
        "genre": book.genre if book else None,
        "reading_status": library_entry.reading_status if library_entry else None,
        "is_favourite": True,
        "created_at": fav.created_at.isoformat() if fav.created_at else None,
    }


def add_favourite(db: Session, user_id: int, book_id: int) -> dict:
    """Add a book to the authenticated user's favourites."""
    if book_id <= 0:
        raise ServiceError(400, "Invalid book ID")

    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise ServiceError(404, "Book not found")

    in_user_library = (
        db.query(Library.id)
        .filter(Library.user_id == user_id, Library.book_id == book_id)
        .first()
    )
    if (
        book.user_id is not None
        and book.user_id != user_id
        and not in_user_library
    ):
        raise ServiceError(
            403, "You do not have permission to favourite this book"
        )

    existing = (
        db.query(Favourite)
        .filter(Favourite.user_id == user_id, Favourite.book_id == book_id)
        .first()
    )
    if existing:
        raise ServiceError(409, "Book is already in your favourites")

    fav = Favourite(user_id=user_id, book_id=book_id)
    try:
        db.add(fav)
        db.commit()
        db.refresh(fav)
    except IntegrityError:
        db.rollback()
        raise ServiceError(409, "Book is already in your favourites")

    fav = (
        db.query(Favourite)
        .options(joinedload(Favourite.book))
        .filter(Favourite.id == fav.id)
        .one()
    )
    lib_entry = (
        db.query(Library)
        .filter(Library.user_id == user_id, Library.book_id == book_id)
        .first()
    )
    return _serialize_favourite(fav, lib_entry)


def list_favourites(
    db: Session, user_id: int, search: Optional[str] = None
) -> list[dict]:
    """Return all favourite books for the authenticated user."""
    query = (
        db.query(Favourite)
        .join(Book, Favourite.book_id == Book.id)
        .options(joinedload(Favourite.book))
        .filter(Favourite.user_id == user_id)
    )

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Book.title.ilike(pattern),
                Book.author.ilike(pattern),
                Book.description.ilike(pattern),
            )
        )

    favourites = query.order_by(Favourite.created_at.desc(), Favourite.id.desc()).all()
    library_map = {
        entry.book_id: entry
        for entry in db.query(Library).filter(Library.user_id == user_id).all()
    }
    return [
        _serialize_favourite(fav, library_map.get(fav.book_id))
        for fav in favourites
    ]


def remove_favourite(db: Session, user_id: int, book_id: int) -> None:
    """Remove a book from favourites without modifying Library or Book."""
    if book_id <= 0:
        raise ServiceError(400, "Invalid book ID")

    fav = (
        db.query(Favourite)
        .filter(Favourite.user_id == user_id, Favourite.book_id == book_id)
        .first()
    )
    if not fav:
        raise ServiceError(404, "Book is not in your favourites")

    db.delete(fav)
    db.commit()


def check_favourite(db: Session, user_id: int, book_id: int) -> dict:
    """Check whether a book is favourited by the authenticated user."""
    if book_id <= 0:
        raise ServiceError(400, "Invalid book ID")

    exists = (
        db.query(Favourite.id)
        .filter(Favourite.user_id == user_id, Favourite.book_id == book_id)
        .first()
        is not None
    )
    return {"book_id": book_id, "is_favourite": exists}
