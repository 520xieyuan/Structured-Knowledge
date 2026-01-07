import os
import sys

# Add parent directory to path so we can import app
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from sqlmodel import create_engine, text
from app.models import *

# Default to placeholder if not set. Users must configure environment variables.
DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://user:password@localhost:5432/knowledge_flash")

def fix_db():
    print(f"Connecting to {DATABASE_URL}")
    engine = create_engine(DATABASE_URL)
    
    with engine.connect() as conn:
        conn.begin()
        try:
            # 1. Add outline_id to card table if not exists
            print("Checking card table...")
            try:
                conn.execute(text("ALTER TABLE card ADD COLUMN outline_id VARCHAR"))
                conn.execute(text("CREATE INDEX ix_card_outline_id ON card (outline_id)"))
                print("Added outline_id column to card table")
            except Exception as e:
                # Column likely exists
                print(f"Skipping card column update: {e}")

            # 2. Check and Create new tables (SQLModel metadata.create_all handles this safely)
            print("Creating new tables if missing...")
            SQLModel.metadata.create_all(engine)
            
            print("Database fix completed successfully!")
            
        except Exception as e:
            print(f"Error fixing database: {e}")
            raise e

if __name__ == "__main__":
    fix_db()
