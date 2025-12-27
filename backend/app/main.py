from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlmodel import Session, select
from typing import List
from uuid import uuid4

from .database import init_db, get_session
from .models import Deck, DeckCreate, DeckRead, Card, CardCreate, CardRead
from .services.ai import generate_cards, GeneratedCard

app = FastAPI(title="Knowledge Flash API")

# CORS (Allow Frontend to connect)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # In production, restrict to frontend URL
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("startup")
def on_startup():
    init_db() # Initializes Tables

# --- Decks ---
@app.post("/api/decks", response_model=DeckRead)
def create_deck(deck: DeckCreate, session: Session = Depends(get_session)):
    db_deck = Deck.from_orm(deck)
    db_deck.id = str(uuid4())
    session.add(db_deck)
    session.commit()
    session.refresh(db_deck)
    response = DeckRead.from_orm(db_deck)
    response.total_cards = 0
    return response

@app.get("/api/decks", response_model=List[DeckRead])
def read_decks(session: Session = Depends(get_session)):
    decks = session.exec(select(Deck)).all()
    results = []
    for d in decks:
        d_read = DeckRead.from_orm(d)
        d_read.total_cards = len(d.cards)
        results.append(d_read)
    return results

@app.delete("/api/decks/{deck_id}")
def delete_deck(deck_id: str, session: Session = Depends(get_session)):
    deck = session.get(Deck, deck_id)
    if not deck:
        raise HTTPException(status_code=404, detail="Deck not found")
    session.delete(deck)
    session.commit()
    return {"ok": True}

# --- Cards ---
@app.get("/api/decks/{deck_id}/cards", response_model=List[CardRead])
def read_cards(deck_id: str, session: Session = Depends(get_session)):
    cards = session.exec(select(Card).where(Card.deck_id == deck_id)).all()
    return cards

@app.post("/api/cards", response_model=CardRead)
def create_card(card: CardCreate, session: Session = Depends(get_session)):
    db_card = Card.from_orm(card)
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
    
    card_data = card_update
    for key, value in card_data.items():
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

# --- AI ---
@app.post("/api/ai/generate", response_model=List[GeneratedCard])
async def ai_generate(topic: str):
    """Generate flashcards. AI settings are configured in backend/config.yaml"""
    return await generate_cards(topic)
