from sqlmodel import SQLModel, Field
from typing import Optional
from datetime import datetime


class AIConfigBase(SQLModel):
    """AI 配置基础模型"""
    provider: str = Field(default="gemini", description="AI 提供商: openai, gemini")
    model_name: str = Field(description="模型名称")
    base_url: Optional[str] = Field(default=None, description="API 基础 URL")
    api_key: str = Field(description="API 密钥")
    language: str = Field(default="zh", description="默认语言: zh, en")
    is_active: bool = Field(default=True, description="是否启用")


class AIConfig(AIConfigBase, table=True):
    """AI 配置表"""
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
