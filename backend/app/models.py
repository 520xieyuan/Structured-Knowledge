from typing import Optional, List
from sqlmodel import Field, Relationship, SQLModel
from datetime import datetime

# Shared properties
class DeckBase(SQLModel):
    title: str = Field(index=True)
    description: str = Field(default="")


class Deck(DeckBase, table=True):
    id: Optional[str] = Field(default=None, primary_key=True)
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp() * 1000) # JS timestamp (ms)
    
    cards: List["Card"] = Relationship(back_populates="deck", sa_relationship_kwargs={"cascade": "all, delete"})

class CardBase(SQLModel):
    front: str
    back: str
    status: str = Field(default="active") # 'draft', 'active', 'suspended'
    tags: str = Field(default="[]") # JSON string for simple array storage, or use Postgres ARRAY if needed. Keeping simple for now.

    # SRS Data
    interval: int = 0
    repetition: int = 0
    ease_factor: float = 2.5
    next_review_date: float = Field(default_factory=lambda: datetime.now().timestamp() * 1000)
    ai_source: Optional[str] = None

class Card(CardBase, table=True):
    id: Optional[str] = Field(default=None, primary_key=True)
    deck_id: Optional[str] = Field(default=None, foreign_key="deck.id")
    deck: Optional[Deck] = Relationship(back_populates="cards")
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp() * 1000)

class DeckCreate(DeckBase):
    pass

class DeckRead(DeckBase):
    id: str
    created_at: float
    total_cards: int = 0 

class CardCreate(CardBase):
    deck_id: str

class CardRead(CardBase):
    id: str
    deck_id: str
    created_at: float
