from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.database import Base


class Book(Base):
    __tablename__ = "books"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(
        Integer,
        ForeignKey("users.id", ondelete="SET NULL"),
        nullable=True,
    )
    title = Column(String(255), nullable=False, index=True)
    author = Column(String(150), nullable=False, index=True)
    genre = Column(String(100), nullable=True)
    publisher = Column(String(150), nullable=True)
    published_year = Column(Integer, nullable=True)
    description = Column(Text, nullable=True)
    cover_image = Column(String(500), nullable=True)
    cover_public_id = Column(String(255), nullable=True)
    total_pages = Column(Integer, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    library_entries = relationship("Library", back_populates="book")
    favourites = relationship("Favourite", back_populates="book")
    notes = relationship("BookNote", back_populates="book")
