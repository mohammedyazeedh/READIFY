from sqlalchemy import (
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
)
from sqlalchemy.orm import backref, relationship
from sqlalchemy.sql import func

from app.database import Base


class Library(Base):
    __tablename__ = "library"
    __table_args__ = (
        UniqueConstraint("user_id", "book_id", name="uq_library_user_book"),
    )

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    book_id = Column(
        Integer,
        ForeignKey("books.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    reading_status = Column(
        String(32),
        nullable=False,
        default="WANT_TO_READ",
    )
    current_page = Column(Integer, nullable=False, default=0)
    purchase_date = Column(String(50), nullable=True)
    purchase_price = Column(Float, nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    user = relationship(
        "User",
        backref=backref("library_entries", cascade="all, delete-orphan"),
    )
    book = relationship("Book", back_populates="library_entries")
