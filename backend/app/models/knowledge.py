
from typing import Optional, List, TYPE_CHECKING
from sqlmodel import Field, Relationship, SQLModel
from datetime import datetime

if TYPE_CHECKING:
    from .card import Card
    from .deck import Deck


class KnowledgeOutlineBase(SQLModel):
    """Base model for knowledge outline node"""
    title: str = Field(index=True)
    description: str = Field(default="")
    order: int = Field(default=0)
    level: int = Field(default=0)


class KnowledgeOutline(KnowledgeOutlineBase, table=True):
    """
    Knowledge Outline - Tree structure for organizing knowledge.
    Each node represents a concept or topic.
    """
    __tablename__ = "knowledge_outline"
    
    id: Optional[str] = Field(default=None, primary_key=True)
    deck_id: str = Field(foreign_key="deck.id", index=True)
    parent_id: Optional[str] = Field(default=None, index=True)  # Self-referential for tree structure
    created_at: float = Field(default_factory=lambda: datetime.now().timestamp() * 1000)
    
    # Relationship to cards generated from this outline node
    cards: List["Card"] = Relationship(back_populates="outline")
    deck: Optional["Deck"] = Relationship(back_populates="outlines")


class KnowledgeOutlineCreate(SQLModel):
    """Schema for creating outline nodes"""
    deck_id: str
    parent_id: Optional[str] = None
    title: str
    description: str = ""
    order: int = 0
    level: int = 0


class KnowledgeOutlineRead(KnowledgeOutlineBase):
    """Schema for reading outline nodes"""
    id: str
    deck_id: str
    parent_id: Optional[str]
    created_at: float
    card_count: int = 0


