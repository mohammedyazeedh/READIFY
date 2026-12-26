from pydantic import BaseModel, Field


class FavouriteResponseSchema(BaseModel):
    id: int = Field(gt=0)
    book_id: int = Field(gt=0)
