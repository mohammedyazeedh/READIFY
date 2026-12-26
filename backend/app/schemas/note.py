from datetime import datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def _validate_note_title(value: str) -> str:
    trimmed = value.strip()
    if not trimmed:
        raise ValueError("Note title is required.")
    if len(trimmed) > 150:
        raise ValueError("Note title must be 150 characters or fewer.")
    alpha_count = sum(1 for ch in trimmed if ch.isalpha())
    if alpha_count < 3:
        raise ValueError(
            "Note title must contain at least 3 alphabetic letters."
        )
    return trimmed


def _validate_note_content(value: str) -> str:
    trimmed = value.strip()
    if not trimmed:
        raise ValueError("Note content is required.")
    non_ws_count = sum(1 for ch in trimmed if not ch.isspace())
    if non_ws_count < 20:
        raise ValueError(
            "Note content must contain at least 20 non-whitespace characters."
        )
    return trimmed


class NoteCreate(BaseModel):
    book_id: int = Field(gt=0)
    title: str
    content: str

    @field_validator("title")
    @classmethod
    def check_title(cls, value: str) -> str:
        return _validate_note_title(value)

    @field_validator("content")
    @classmethod
    def check_content(cls, value: str) -> str:
        return _validate_note_content(value)


class NoteUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None

    @field_validator("title")
    @classmethod
    def check_title(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return _validate_note_title(value)

    @field_validator("content")
    @classmethod
    def check_content(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        return _validate_note_content(value)

    @model_validator(mode="after")
    def ensure_any_field(self) -> "NoteUpdate":
        if self.title is None and self.content is None:
            raise ValueError("Provide at least title or content to update.")
        return self


class NoteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    book_id: int
    library_id: Optional[int] = None
    book_title: str = ""
    book_author: str = ""
    book_cover_image: Optional[str] = None
    title: str
    content: str
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None
