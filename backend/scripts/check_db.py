import os
import sys

# Add parent directory to path so we can import app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlmodel import create_engine, select, Session
from app.models import *
import json

# Default to placeholder if not set
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@host.docker.internal:5432/knowledge_flash")

def check_data():
    engine = create_engine(DATABASE_URL)
    with Session(engine) as session:
        decks = session.exec(select(Deck)).all()
        print(f"Found {len(decks)} decks:")
        for d in decks:
            cards = session.exec(select(Card).where(Card.deck_id == d.id)).all()
            print(f"- Deck: {d.title} (ID: {d.id})")
            print(f"  Count: {len(cards)}")
            if len(cards) > 0:
                print(f"  Sample Card Front: {cards[0].front}")

if __name__ == "__main__":
    check_data()
