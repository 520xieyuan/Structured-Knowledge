
from typing import Optional, List, TYPE_CHECKING
from sqlmodel import Field, Relationship, SQLModel
from datetime import datetime

if TYPE_CHECKING:
    from .card import Card
    from .knowledge import KnowledgeOutline


class DeckBase(SQLModel):
    title: str = Field(index=True)
    description: str = Field(default="")


class Deck(DeckBase, table=True):
    id: Optional[str] = Field(default=None, primary_key=True)
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp() * 1000)  # JS timestamp (ms)
    
    cards: List["Card"] = Relationship(back_populates="deck", sa_relationship_kwargs={"cascade": "all, delete"})
    outlines: List["KnowledgeOutline"] = Relationship(back_populates="deck", sa_relationship_kwargs={"cascade": "all, delete"})


class DeckCreate(DeckBase):
    pass


class DeckRead(DeckBase):
    id: str
    created_at: float
    total_cards: int = 0


