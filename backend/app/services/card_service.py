from typing import List, Optional
from uuid import uuid4
import json
from sqlmodel import Session, select, delete
from fastapi import HTTPException

from ..models import Card, CardCreate, KnowledgeOutline
from ..services.ai import generate_cards_from_outline, GeneratedCard

class CardService:
    def __init__(self, session: Session):
        self.session = session

    def create_card(self, card: CardCreate) -> Card:
        db_card = Card.model_validate(card)
        db_card.id = str(uuid4())
        self.session.add(db_card)
        self.session.commit()
        self.session.refresh(db_card)
        return db_card

    def get_card(self, card_id: str) -> Optional[Card]:
        return self.session.get(Card, card_id)

    def update_card(self, card_id: str, updates: dict) -> Card:
        db_card = self.session.get(Card, card_id)
        if not db_card:
            raise HTTPException(status_code=404, detail="Card not found")
        
        for key, value in updates.items():
            setattr(db_card, key, value)
        
        self.session.add(db_card)
        self.session.commit()
        self.session.refresh(db_card)
        return db_card

    def delete_card(self, card_id: str) -> bool:
        card = self.session.get(Card, card_id)
        if not card:
            return False
        self.session.delete(card)
        self.session.commit()
        return True

    async def regenerate_cards_for_node(self, outline_id: str, deck_id: str) -> List[Card]:
        """
        Regenerate cards for a specific outline node.
        Strategy: Replace (Delete existing -> Generate new)
        """
        # 1. Validate Outline Node
        outline = self.session.get(KnowledgeOutline, outline_id)
        if not outline:
            raise HTTPException(status_code=404, detail="Outline node not found")

        # 2. Get existing card IDs for this outline node
        existing_cards = self.session.exec(
            select(Card.id).where(Card.outline_id == outline_id)
        ).all()
        
        # 3. Delete related review_log records first (to avoid foreign key constraint)
        if existing_cards:
            from ..models import ReviewLog
            statement = delete(ReviewLog).where(ReviewLog.card_id.in_(existing_cards))
            self.session.exec(statement)
        
        # 4. Atomic Transaction: Delete old cards
        statement = delete(Card).where(Card.outline_id == outline_id)
        self.session.exec(statement)
        
        # 3. Generate new cards using AI
        generated: List[GeneratedCard] = await generate_cards_from_outline(outline.title, outline.description, self.session)
        
        # 4. Save new cards
        created_cards = []
        for g in generated:
            db_card = Card(
                id=str(uuid4()),
                deck_id=deck_id,
                outline_id=outline_id,
                front=g.front,
                back=g.back,
                tags=json.dumps(g.tags, ensure_ascii=False),
                status="active"
            )
            self.session.add(db_card)
            created_cards.append(db_card)
        
        self.session.commit()
        
        for c in created_cards:
            self.session.refresh(c)
            
        return created_cards
