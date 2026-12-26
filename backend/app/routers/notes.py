from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.auth import get_current_user
from app.schemas.note import NoteCreate, NoteUpdate
from app.services.note_service import (
    create_note,
    delete_note,
    get_all_notes,
    get_book_notes,
    get_note_by_id,
    update_note,
)

router = APIRouter(
    prefix="/notes",
    tags=["Notes"],
)


@router.post("/", status_code=status.HTTP_201_CREATED)
def create_user_note(
    payload: NoteCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = create_note(db, current_user.id, payload)
    return {
        "success": True,
        "message": "Note created successfully",
        "data": note,
    }


@router.get("/")
def list_user_notes(
    search: Optional[str] = Query(default=None),
    book_id: Optional[int] = Query(default=None),
    sort_by: str = Query(default="RECENT"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notes = get_all_notes(
        db,
        current_user.id,
        search=search,
        book_id=book_id,
        sort_by=sort_by,
    )
    return {
        "success": True,
        "message": "Notes fetched successfully",
        "data": notes,
    }


@router.get("/book/{book_id}")
def list_notes_for_book(
    book_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    notes = get_book_notes(db, current_user.id, book_id)
    return {
        "success": True,
        "message": "Book notes fetched successfully",
        "data": notes,
    }


@router.get("/{note_id}")
def fetch_single_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = get_note_by_id(db, current_user.id, note_id)
    return {
        "success": True,
        "message": "Note fetched successfully",
        "data": note,
    }


@router.put("/{note_id}")
def update_user_note(
    note_id: int,
    payload: NoteUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    note = update_note(db, current_user.id, note_id, payload)
    return {
        "success": True,
        "message": "Note updated successfully",
        "data": note,
    }


@router.delete("/{note_id}")
def delete_user_note(
    note_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    delete_note(db, current_user.id, note_id)
    return {
        "success": True,
        "message": "Note deleted successfully",
        "data": {"id": note_id},
    }
