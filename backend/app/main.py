from fastapi import FastAPI, Depends, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select, func
from typing import List, Optional
from uuid import uuid4
import json

from .database import init_db, get_session
from .models import (
    Deck, DeckCreate, DeckRead,
    Card, CardCreate, CardRead,
    KnowledgeOutline, KnowledgeOutlineCreate, KnowledgeOutlineRead,
    ReviewLog, ReviewLogCreate, ReviewLogRead,
    PaginatedResponse
)
import math
from .services.ai import generate_cards, generate_outline, generate_cards_from_outline, GeneratedCard, OutlineNode
from .services.stats import StatsService

app = FastAPI(title="Knowledge Flash API")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    init_db()


# ============================================
# Decks
# ============================================

@app.post("/api/decks", response_model=DeckRead)
def create_deck(deck: DeckCreate, session: Session = Depends(get_session)):
    db_deck = Deck.model_validate(deck)
    db_deck.id = str(uuid4())
    session.add(db_deck)
    session.commit()
    session.refresh(db_deck)
    response = DeckRead.model_validate(db_deck)
    response.total_cards = 0
    return response


@app.get("/api/decks", response_model=PaginatedResponse[DeckRead])
def read_decks(
    page: int = Query(1, ge=1),
    limit: int = Query(12, ge=1, le=100),
    session: Session = Depends(get_session)
):
    offset = (page - 1) * limit
    total = session.exec(select(func.count()).select_from(Deck)).one()
    
    decks = session.exec(select(Deck).offset(offset).limit(limit)).all()
    
    results = []
    for d in decks:
        d_read = DeckRead.model_validate(d)
        d_read.total_cards = len(d.cards)
        results.append(d_read)
        
    return PaginatedResponse(
        items=results,
        total=total,
        page=page,
        limit=limit,
        totalPages=math.ceil(total / limit)
    )


@app.get("/api/decks/{deck_id}", response_model=DeckRead)
def read_deck(deck_id: str, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    response = DeckRead.model_validate(deck)
    response.total_cards = len(deck.cards)
    return response


@app.delete("/api/decks/{deck_id}")
def delete_deck(deck_id: str, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    session.delete(deck)
    session.commit()
    return {"ok": True}


# ============================================
# Cards
# ============================================

@app.get("/api/decks/{deck_id}/cards", response_model=PaginatedResponse[CardRead])
def read_cards(
    deck_id: str, 
    outline_id: Optional[str] = Query(None, description="Filter cards by outline node"),
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    session: Session = Depends(get_session)
):
    # Base query
    query = select(Card).where(Card.deck_id == deck_id)
    if outline_id:
        query = query.where(Card.outline_id == outline_id)
        
    # Validating total count
    total = session.exec(select(func.count()).select_from(query.subquery())).one()
    
    # Pagination
    offset = (page - 1) * limit
    cards = session.exec(query.offset(offset).limit(limit)).all()
    
    return PaginatedResponse(
        items=cards,
        total=total,
        page=page,
        limit=limit,
        totalPages=math.ceil(total / limit) if limit > 0 else 0
    )


@app.post("/api/cards", response_model=CardRead)
def create_card(card: CardCreate, session: Session = Depends(get_session)):
    db_card = Card.model_validate(card)
    db_card.id = str(uuid4())
    session.add(db_card)
    session.commit()
    session.refresh(db_card)
    return db_card


@app.patch("/api/cards/{card_id}")
def update_card(card_id: str, card_update: dict, session: Session = Depends(get_session)):
    db_card = session.get(Card, card_id)
    if not db_card:
        raise HTTPException(status_code=404, detail="Card not found")
    
    for key, value in card_update.items():
        setattr(db_card, key, value)
    
    session.add(db_card)
    session.commit()
    session.refresh(db_card)
    return db_card


@app.delete("/api/cards/{card_id}")
def delete_card(card_id: str, session: Session = Depends(get_session)):
    card = session.get(Card, card_id)
    if not card:
        raise HTTPException(status_code=404, detail="Card not found")
    session.delete(card)
    session.commit()
    return {"ok": True}


# ============================================
# Knowledge Outline
# ============================================

@app.get("/api/decks/{deck_id}/outline", response_model=List[KnowledgeOutlineRead])
def get_deck_outline(deck_id: str, session: Session = Depends(get_session)):
    """Get all outline nodes for a deck, ordered by level and order."""
    outlines = session.exec(
        select(KnowledgeOutline)
        .where(KnowledgeOutline.deck_id == deck_id)
        .order_by(KnowledgeOutline.level, KnowledgeOutline.order)
    ).all()
    
    results = []
    for o in outlines:
        o_read = KnowledgeOutlineRead.model_validate(o)
        # Count cards linked to this outline node
        card_count = session.exec(
            select(Card).where(Card.outline_id == o.id)
        ).all()
        o_read.card_count = len(card_count)
        results.append(o_read)
    return results


@app.post("/api/outline", response_model=KnowledgeOutlineRead)
def create_outline_node(outline: KnowledgeOutlineCreate, session: Session = Depends(get_session)):
    """Create a single outline node."""
    db_outline = KnowledgeOutline.model_validate(outline)
    db_outline.id = str(uuid4())
    session.add(db_outline)
    session.commit()
    session.refresh(db_outline)
    result = KnowledgeOutlineRead.model_validate(db_outline)
    result.card_count = 0
    return result


@app.delete("/api/outline/{outline_id}")
def delete_outline_node(outline_id: str, session: Session = Depends(get_session)):
    """Delete an outline node."""
    outline = session.get(KnowledgeOutline, outline_id)
    if not outline:
        raise HTTPException(status_code=404, detail="Outline not found")
    session.delete(outline)
    session.commit()
    return {"ok": True}


@app.post("/api/outline/{outline_id}/generate-cards", response_model=List[CardRead])
async def generate_cards_for_outline(
    outline_id: str,
    deck_id: str = Query(..., description="Deck ID to add cards to"),
    session: Session = Depends(get_session)
):
    """Generate flashcards for a specific outline node and save them."""
    outline = session.get(KnowledgeOutline, outline_id)
    if not outline:
        raise HTTPException(status_code=404, detail="Outline not found")
    
    generated = await generate_cards_from_outline(outline.title, outline.description)
    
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
        session.add(db_card)
        created_cards.append(db_card)
    
    session.commit()
    for c in created_cards:
        session.refresh(c)
    
    return created_cards


# ============================================
# AI Generation
# ============================================

@app.post("/api/ai/generate", response_model=List[GeneratedCard])
async def ai_generate(topic: str):
    """Generate flashcards directly (legacy). AI settings from backend/config.yaml"""
    return await generate_cards(topic)


@app.post("/api/ai/outline", response_model=OutlineNode)
async def ai_generate_outline(topic: str):
    """Generate a structured knowledge outline for the topic."""
    return await generate_outline(topic)


@app.post("/api/ai/outline/save")
def save_outline_tree(
    deck_id: str,
    outline: OutlineNode,
    session: Session = Depends(get_session)
):
    """
    Save an AI-generated outline tree to the database.
    Recursively saves all nodes with proper parent-child relationships.
    """
    def save_node(node: OutlineNode, parent_id: Optional[str], level: int, order: int) -> str:
        db_node = KnowledgeOutline(
            id=str(uuid4()),
            deck_id=deck_id,
            parent_id=parent_id,
            title=node.title,
            description=node.description,
            level=level,
            order=order
        )
        session.add(db_node)
        
        # Recursively save children
        for i, child in enumerate(node.children):
            save_node(child, db_node.id, level + 1, i)
        
        return db_node.id
    
    root_id = save_node(outline, None, 0, 0)
    session.commit()
    
    return {"ok": True, "rootId": root_id}


# ============================================
# Review Logs & Statistics
# ============================================

@app.post("/api/review-logs", response_model=ReviewLogRead)
def create_review_log(log: ReviewLogCreate, session: Session = Depends(get_session)):
    """Record a card review for statistics."""
    db_log = ReviewLog.model_validate(log)
    db_log.id = str(uuid4())
    session.add(db_log)
    session.commit()
    session.refresh(db_log)
    return db_log


@app.get("/api/stats")
def get_stats(session: Session = Depends(get_session)):
    """Get learning statistics."""
    stats_service = StatsService(session)
    return stats_service.get_all_stats()
