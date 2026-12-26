from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.auth import get_current_user
from app.schemas.reading import (
    ReadingProgressUpdateSchema,
    ReadingStatusUpdateSchema,
)
from app.services.reading_service import (
    get_book_reading_progress,
    get_reading_stats,
    list_reading_books,
    update_reading_progress,
    update_reading_status,
)

router = APIRouter(
    prefix="/reading",
    tags=["Reading Progress"],
)


@router.get("/")
def get_reading_books(
    status_filter: Optional[str] = Query(
        default="CURRENTLY_READING", alias="status"
    ),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = list_reading_books(db, current_user.id, status=status_filter)
    return {
        "success": True,
        "message": "Reading books fetched successfully",
        "data": items,
    }


@router.get("/stats")
def fetch_reading_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    stats = get_reading_stats(db, current_user.id)
    return {
        "success": True,
        "message": "Reading statistics fetched successfully",
        "data": stats,
    }


@router.get("/{library_id}")
def get_single_book_progress(
    library_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = get_book_reading_progress(db, current_user.id, library_id)
    return {
        "success": True,
        "message": "Reading progress fetched successfully",
        "data": item,
    }


@router.put("/{library_id}/progress")
def put_reading_progress(
    library_id: int,
    payload: ReadingProgressUpdateSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = update_reading_progress(
        db, current_user.id, library_id, payload.current_page
    )
    return {
        "success": True,
        "message": "Reading progress updated successfully",
        "data": item,
    }


@router.patch("/{library_id}/status")
def patch_reading_status(
    library_id: int,
    payload: ReadingStatusUpdateSchema,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = update_reading_status(
        db, current_user.id, library_id, payload.reading_status
    )
    return {
        "success": True,
        "message": "Reading status updated successfully",
        "data": item,
    }
