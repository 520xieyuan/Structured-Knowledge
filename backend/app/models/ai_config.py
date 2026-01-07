from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime


class AIConfigBase(SQLModel):
    """AI Configuration Base Model"""
    provider: str = Field(default="gemini", description="AI Provider: openai, gemini")
    model_name: str = Field(description="Model Name")
    base_url: Optional[str] = Field(default=None, description="API Base URL")
    api_key: str = Field(description="API Key")
    language: str = Field(default="zh", description="Default Language: zh, en")
    is_active: bool = Field(default=True, description="Is Active")


class AIConfig(AIConfigBase, table=True):
    """AI Config Table"""
    __tablename__ = "ai_configs"
    
    id: Optional[int] = Field(default=None, primary_key=True)
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)


class AIConfigCreate(AIConfigBase):
    pass


class AIConfigRead(AIConfigBase):
    id: int
    created_at: datetime
    updated_at: datetime
