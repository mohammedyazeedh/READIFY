from typing import Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.models.user import User
from app.routers.auth import get_current_user
from app.services.favourite_service import (
    add_favourite,
    check_favourite,
    list_favourites,
    remove_favourite,
)

router = APIRouter(
    prefix="/favourites",
    tags=["Favourites"],
)


@router.post("/{book_id}", status_code=status.HTTP_201_CREATED)
def add_book_to_favourites(
    book_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    item = add_favourite(db, current_user.id, book_id)
    return {
        "success": True,
        "message": "Book added to favourites",
        "data": item,
    }


@router.get("/")
def get_user_favourites(
    search: Optional[str] = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = list_favourites(db, current_user.id, search=search)
    return {
        "success": True,
        "message": "Favourites fetched successfully",
        "data": items,
    }


@router.delete("/{book_id}")
def delete_book_from_favourites(
    book_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    remove_favourite(db, current_user.id, book_id)
    return {
        "success": True,
        "message": "Book removed from favourites",
        "data": {"book_id": book_id},
    }


@router.get("/{book_id}/check")
def check_book_favourite_status(
    book_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = check_favourite(db, current_user.id, book_id)
    return {
        "success": True,
        "message": "Favourite status fetched",
        "data": result,
    }
