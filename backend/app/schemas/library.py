from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, Field, field_validator, model_validator

ReadingStatus = Literal[
    "WANT_TO_READ",
    "READING",
    "COMPLETED",
    "ON_HOLD",
]

ALLOWED_GENRES: tuple[str, ...] = (
    "Fantasy",
    "Romance",
    "Mystery",
    "Thriller",
    "Science Fiction",
    "Horror",
    "Historical Fiction",
    "Self-Help",
    "Biography & Autobiography",
    "Adventure",
    "Memoir",
    "Young Adult (YA)",
    "Contemporary Fiction",
    "Dystopian",
    "Business & Money",
    "History",
    "Classics",
    "True Crime",
    "Graphic Novel",
    "Other",
)

_GENRE_CANONICAL_MAP: dict[str, str] = {
    genre.lower(): genre for genre in ALLOWED_GENRES
}


def validate_book_text_field(
    value: Optional[str], field_label: str, max_length: int
) -> Optional[str]:
    if value is None:
        return None
    trimmed = value.strip()
    if not trimmed:
        raise ValueError(f"{field_label} is required.")
    non_ws_count = sum(1 for ch in trimmed if not ch.isspace())
    alpha_count = sum(1 for ch in trimmed if ch.isalpha())
    if non_ws_count < 3 or alpha_count < 3:
        raise ValueError(
            f"{field_label} must contain at least 3 non-whitespace characters and at least 3 alphabetic letters."
        )
    if len(trimmed) > max_length:
        raise ValueError(
            f"{field_label} must be {max_length} characters or fewer."
        )
    return trimmed


def validate_allowed_genre(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    trimmed = value.strip()
    if not trimmed:
        return None
    canonical = _GENRE_CANONICAL_MAP.get(trimmed.lower())
    if not canonical:
        raise ValueError(
            "Invalid genre. Please select one of the allowed genres."
        )
    return canonical


def validate_published_year(value: Optional[int]) -> Optional[int]:
    if value is None:
        return None
    current_year = datetime.now().year
    if value < 1000 or value > current_year:
        raise ValueError(
            f"Published year must be a valid year between 1000 and {current_year}."
        )
    return value


def validate_book_description(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    trimmed = value.strip()
    if not trimmed:
        raise ValueError("Description is required.")
    non_ws_count = sum(1 for ch in trimmed if not ch.isspace())
    if non_ws_count < 20:
        raise ValueError(
            "Description must contain at least 20 non-space characters."
        )
    return trimmed


def validate_published_against_purchase(
    published_year: Optional[int], purchase_date: Optional[str]
) -> None:
    if published_year is not None and purchase_date:
        purchase_year = int(purchase_date[:4])
        if published_year > purchase_year:
            raise ValueError(
                f"Published year must be {purchase_year} or earlier (same as or before purchase date)."
            )


def validate_purchase_date(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    trimmed = value.strip()
    if not trimmed:
        return None
    try:
        parsed = datetime.strptime(trimmed, "%Y-%m-%d")
    except ValueError:
        raise ValueError("Purchase date must be a valid date (YYYY-MM-DD).")
    return parsed.strftime("%Y-%m-%d")


class LibraryAddSchema(BaseModel):
    book_id: Optional[int] = Field(default=None, gt=0)
    title: Optional[str] = None
    author: Optional[str] = None
    genre: Optional[str] = None
    publisher: Optional[str] = Field(default=None, max_length=150)
    published_year: Optional[int] = None
    description: Optional[str] = None
    cover_image: Optional[str] = Field(default=None, max_length=500)
    cover_public_id: Optional[str] = Field(default=None, max_length=255)
    total_pages: Optional[int] = Field(default=None, ge=1, le=100000)

    reading_status: ReadingStatus = "WANT_TO_READ"
    current_page: int = Field(default=0, ge=0)
    purchase_date: Optional[str] = None
    purchase_price: Optional[float] = Field(default=None, ge=0)

    @field_validator("title")
    @classmethod
    def check_title(cls, value: Optional[str]) -> Optional[str]:
        return validate_book_text_field(value, "Book name", 255)

    @field_validator("author")
    @classmethod
    def check_author(cls, value: Optional[str]) -> Optional[str]:
        return validate_book_text_field(value, "Author", 150)

    @field_validator("genre")
    @classmethod
    def check_genre(cls, value: Optional[str]) -> Optional[str]:
        return validate_allowed_genre(value)

    @field_validator("published_year")
    @classmethod
    def check_published_year(cls, value: Optional[int]) -> Optional[int]:
        return validate_published_year(value)

    @field_validator("purchase_date")
    @classmethod
    def check_purchase_date(cls, value: Optional[str]) -> Optional[str]:
        return validate_purchase_date(value)

    @field_validator("description")
    @classmethod
    def check_description(cls, value: Optional[str]) -> Optional[str]:
        return validate_book_description(value)

    @model_validator(mode="after")
    def validate_book_cross_fields(self) -> "LibraryAddSchema":
        if self.book_id is None:
            if not self.genre:
                raise ValueError("Genre is required.")
            if not self.description:
                raise ValueError("Description is required.")
        validate_published_against_purchase(
            self.published_year, self.purchase_date
        )
        return self


class LibraryUpdateSchema(BaseModel):
    reading_status: Optional[ReadingStatus] = None
    current_page: Optional[int] = Field(default=None, ge=0)
    purchase_date: Optional[str] = None
    purchase_price: Optional[float] = Field(default=None, ge=0)

    title: Optional[str] = None
    author: Optional[str] = None
    genre: Optional[str] = None
    publisher: Optional[str] = Field(default=None, max_length=150)
    published_year: Optional[int] = None
    description: Optional[str] = None
    cover_image: Optional[str] = Field(default=None, max_length=500)
    cover_public_id: Optional[str] = Field(default=None, max_length=255)
    remove_cover: bool = False
    total_pages: Optional[int] = Field(default=None, ge=1, le=100000)

    clear_genre: bool = False
    clear_publisher: bool = False
    clear_published_year: bool = False
    clear_description: bool = False
    clear_purchase_date: bool = False
    clear_purchase_price: bool = False

    @field_validator("title")
    @classmethod
    def check_title(cls, value: Optional[str]) -> Optional[str]:
        return validate_book_text_field(value, "Book name", 255)

    @field_validator("author")
    @classmethod
    def check_author(cls, value: Optional[str]) -> Optional[str]:
        return validate_book_text_field(value, "Author", 150)

    @field_validator("genre")
    @classmethod
    def check_genre(cls, value: Optional[str]) -> Optional[str]:
        return validate_allowed_genre(value)

    @field_validator("published_year")
    @classmethod
    def check_published_year(cls, value: Optional[int]) -> Optional[int]:
        return validate_published_year(value)

    @field_validator("purchase_date")
    @classmethod
    def check_purchase_date(cls, value: Optional[str]) -> Optional[str]:
        return validate_purchase_date(value)

    @field_validator("description")
    @classmethod
    def check_description(cls, value: Optional[str]) -> Optional[str]:
        return validate_book_description(value)

    @model_validator(mode="after")
    def validate_update_cross_fields(self) -> "LibraryUpdateSchema":
        if not self.clear_published_year and not self.clear_purchase_date:
            validate_published_against_purchase(
                self.published_year, self.purchase_date
            )
        return self


class ReadingProgressUpdateSchema(BaseModel):
    current_page: Optional[int] = Field(default=None, ge=0)
    reading_status: Optional[ReadingStatus] = None
