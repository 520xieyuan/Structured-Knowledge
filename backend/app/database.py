from sqlmodel import SQLModel, create_engine, Session
from .models import *  # Import all models so SQLModel knows about them
import os

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(DATABASE_URL)

def init_db():
    SQLModel.metadata.create_all(engine)

def get_session():
    with Session(engine) as session:
        yield session
