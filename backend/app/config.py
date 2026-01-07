"""
AI Configuration Management Module
Reads AI configuration from database, supports dynamic updates without restart
"""
from functools import lru_cache
from time import time
from typing import Optional
from pydantic import BaseModel
from sqlmodel import Session, select

from .models.ai_config import AIConfig as AIConfigModel


class AIConfig(BaseModel):
    """AI Config Pydantic Model (For business logic)"""
    provider: str = "gemini"
    model_name: str = "gemini-pro"
    base_url: Optional[str] = None
    language: str = "zh"
    api_key: Optional[str] = None


# Config Cache
_config_cache: dict = {}
_cache_ttl: int = 300  # 5 minutes cache


def get_ai_config_from_db(session: Session) -> AIConfig:
    """
    Load active AI config from database
    
    Args:
        session: Database session
    
    Returns:
        AIConfig: AI configuration object
    
    Raises:
        ValueError: If no active configuration found
    """
    statement = select(AIConfigModel).where(AIConfigModel.is_active == True)
    config = session.exec(statement).first()
    
    if not config:
        raise ValueError("No active AI configuration found in database. Please run migrate_ai_config.sql")
    
    return AIConfig(
        provider=config.provider,
        model_name=config.model_name,
        base_url=config.base_url,
        language=config.language,
        api_key=config.api_key,
    )


def get_ai_config_cached(session: Session) -> AIConfig:
    """
    Get AI Config (Cached)
    Reduces database queries, refreshes every 5 minutes
    """
    global _config_cache
    
    now = time()
    if now - _config_cache.get('updated', 0) > _cache_ttl:
        _config_cache['config'] = get_ai_config_from_db(session)
        _config_cache['updated'] = now
    
    return _config_cache['config']


def refresh_ai_config_cache():
    """Force refresh cache (Called after update)"""
    global _config_cache
    _config_cache = {}


# Backward compatibility: provide get_ai_config function
# Note: This function requires session argument
def get_ai_config(session: Session) -> AIConfig:
    """Get AI Config (Recommended to use cached version)"""
    return get_ai_config_cached(session)
