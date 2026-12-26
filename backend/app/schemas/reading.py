from pydantic import BaseModel, Field

from app.schemas.library import ReadingStatus


class ReadingProgressUpdateSchema(BaseModel):
    current_page: int = Field(ge=0)


class ReadingStatusUpdateSchema(BaseModel):
    reading_status: ReadingStatus
