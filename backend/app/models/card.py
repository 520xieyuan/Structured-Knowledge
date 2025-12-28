
from typing import Optional, TYPE_CHECKING
from sqlmodel import Field, Relationship, SQLModel
from datetime import datetime

if TYPE_CHECKING:
    from .deck import Deck
    from .knowledge import KnowledgeOutline


class CardBase(SQLModel):
    front: str
    back: str
    status: str = Field(default="active")  # 'draft', 'active', 'suspended'
    tags: str = Field(default="[]")  # JSON string for simple array storage
    
    # SRS Data
    interval: int = 0
    repetition: int = 0
    ease_factor: float = 2.5
    next_review_date: float = Field(default_factory=lambda: datetime.now().timestamp() * 1000)
    ai_source: Optional[str] = None


class Card(CardBase, table=True):
    id: Optional[str] = Field(default=None, primary_key=True)
    deck_id: Optional[str] = Field(default=None, foreign_key="deck.id")
    outline_id: Optional[str] = Field(default=None, foreign_key="knowledge_outline.id", index=True)  # Link to knowledge outline node
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp() * 1000)
    
    deck: Optional["Deck"] = Relationship(back_populates="cards")
    outline: Optional["KnowledgeOutline"] = Relationship(back_populates="cards")


class CardCreate(CardBase):
    deck_id: str
    outline_id: Optional[str] = None


class CardRead(CardBase):
    id: str
    deck_id: str
    outline_id: Optional[str] = None
    created_at: float


