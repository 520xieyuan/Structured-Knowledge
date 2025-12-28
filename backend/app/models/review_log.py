from typing import Optional, List
from sqlmodel import Field, Relationship, SQLModel
from datetime import datetime


class ReviewLogBase(SQLModel):
    """Base model for review log"""
    rating: int = Field(ge=1, le=4)  # 1=Again, 2=Hard, 3=Good, 4=Easy


class ReviewLog(ReviewLogBase, table=True):
    """
    Review Log - Records each card review for learning statistics.
    """
    __tablename__ = "review_log"
    
    id: Optional[str] = Field(default=None, primary_key=True)
    card_id: str = Field(foreign_key="card.id", index=True)
    reviewed_at: float = Field(default_factory=lambda: datetime.now().timestamp() * 1000)


class ReviewLogCreate(ReviewLogBase):
    """Schema for creating review log"""
    card_id: str


class ReviewLogRead(ReviewLogBase):
    """Schema for reading review log"""
    id: str
    card_id: str
    reviewed_at: float
