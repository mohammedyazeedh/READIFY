from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import or_
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, joinedload

from app.core.exceptions import ServiceError
from app.models.book import Book
from app.models.library import Library
from app.models.note import BookNote
from app.schemas.note import NoteCreate, NoteResponse, NoteUpdate


def _verify_user_book_access(
    db: Session, user_id: int, book_id: int
) -> tuple[Book, Library]:
    """Ensure the book exists and belongs to the authenticated user's library."""
    if book_id <= 0:
        raise ServiceError(400, "Invalid book ID")

    book = db.query(Book).filter(Book.id == book_id).first()
    if not book:
        raise ServiceError(404, "Book not found")

    library_entry = (
        db.query(Library)
        .filter(Library.user_id == user_id, Library.book_id == book_id)
        .first()
    )
    if not library_entry:
        raise ServiceError(
            403, "You can only create or view notes for books in your library"
        )

    return book, library_entry


def _get_owned_note(db: Session, user_id: int, note_id: int) -> BookNote:
    """Fetch a note by ID and verify ownership by the authenticated user."""
    if note_id <= 0:
        raise ServiceError(400, "Invalid note ID")

    note = (
        db.query(BookNote)
        .options(joinedload(BookNote.book))
        .filter(BookNote.id == note_id)
        .first()
    )
    if not note:
        raise ServiceError(404, "Note not found")
    if note.user_id != user_id:
        raise ServiceError(
            403, "You do not have permission to access this note"
        )
    return note


def _serialize_note(
    note: BookNote, library_id: Optional[int] = None
) -> dict:
    book = note.book
    payload = NoteResponse(
        id=note.id,
        user_id=note.user_id,
        book_id=note.book_id,
        library_id=library_id,
        book_title=book.title if book else "",
        book_author=book.author if book else "",
        book_cover_image=book.cover_image if book else None,
        title=note.title,
        content=note.content,
        created_at=note.created_at,
        updated_at=note.updated_at,
    )
    return payload.model_dump(mode="json")


def create_note(db: Session, user_id: int, payload: NoteCreate) -> dict:
    """Create a new personal note for a book in the user's library."""
    _, library_entry = _verify_user_book_access(db, user_id, payload.book_id)

    now = datetime.now(timezone.utc)
    note = BookNote(
        user_id=user_id,
        book_id=payload.book_id,
        title=payload.title,
        content=payload.content,
        created_at=now,
        updated_at=now,
    )
    try:
        db.add(note)
        db.commit()
        db.refresh(note)
    except SQLAlchemyError:
        db.rollback()
        raise ServiceError(500, "Unable to save note right now.")

    note = (
        db.query(BookNote)
        .options(joinedload(BookNote.book))
        .filter(BookNote.id == note.id)
        .one()
    )
    return _serialize_note(note, library_id=library_entry.id)


def get_all_notes(
    db: Session,
    user_id: int,
    search: Optional[str] = None,
    book_id: Optional[int] = None,
    sort_by: str = "RECENT",
) -> list[dict]:
    """Return all notes belonging to the authenticated user."""
    query = (
        db.query(BookNote)
        .options(joinedload(BookNote.book))
        .filter(BookNote.user_id == user_id)
    )

    if book_id is not None:
        if book_id <= 0:
            raise ServiceError(400, "Invalid book ID")
        query = query.filter(BookNote.book_id == book_id)

    clean_search = search.strip() if search else ""
    if clean_search:
        pattern = f"%{clean_search}%"
        query = query.filter(
            or_(
                BookNote.title.ilike(pattern),
                BookNote.content.ilike(pattern),
            )
        )

    sort_key = (sort_by or "RECENT").upper()
    if sort_key == "OLDEST":
        query = query.order_by(BookNote.updated_at.asc(), BookNote.id.asc())
    else:
        query = query.order_by(BookNote.updated_at.desc(), BookNote.id.desc())

    notes = query.all()

    lib_rows = (
        db.query(Library.book_id, Library.id)
        .filter(Library.user_id == user_id)
        .all()
    )
    lib_map = {b_id: lib_id for b_id, lib_id in lib_rows}

    return [_serialize_note(note, lib_map.get(note.book_id)) for note in notes]


def get_book_notes(db: Session, user_id: int, book_id: int) -> list[dict]:
    """Return all notes for a specific library book owned by the authenticated user."""
    _, library_entry = _verify_user_book_access(db, user_id, book_id)

    notes = (
        db.query(BookNote)
        .options(joinedload(BookNote.book))
        .filter(BookNote.user_id == user_id, BookNote.book_id == book_id)
        .order_by(BookNote.updated_at.desc(), BookNote.id.desc())
        .all()
    )
    return [_serialize_note(note, library_id=library_entry.id) for note in notes]


def get_note_by_id(db: Session, user_id: int, note_id: int) -> dict:
    """Return a single note owned by the authenticated user."""
    note = _get_owned_note(db, user_id, note_id)
    lib_entry = (
        db.query(Library.id)
        .filter(Library.user_id == user_id, Library.book_id == note.book_id)
        .first()
    )
    return _serialize_note(note, library_id=lib_entry[0] if lib_entry else None)


def update_note(
    db: Session, user_id: int, note_id: int, payload: NoteUpdate
) -> dict:
    """Update title and/or content of a note owned by the authenticated user."""
    note = _get_owned_note(db, user_id, note_id)

    if payload.title is not None:
        note.title = payload.title
    if payload.content is not None:
        note.content = payload.content
    note.updated_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(note)
    except SQLAlchemyError:
        db.rollback()
        raise ServiceError(500, "Unable to update note right now.")

    note = (
        db.query(BookNote)
        .options(joinedload(BookNote.book))
        .filter(BookNote.id == note.id)
        .one()
    )
    lib_entry = (
        db.query(Library.id)
        .filter(Library.user_id == user_id, Library.book_id == note.book_id)
        .first()
    )
    return _serialize_note(note, library_id=lib_entry[0] if lib_entry else None)


def delete_note(db: Session, user_id: int, note_id: int) -> None:
    """Delete a note owned by the authenticated user."""
    note = _get_owned_note(db, user_id, note_id)
    try:
        db.delete(note)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise ServiceError(500, "Unable to delete note right now.")
