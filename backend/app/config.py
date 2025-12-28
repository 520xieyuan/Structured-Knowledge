"""
AI 配置管理模块
从数据库读取 AI 配置，支持动态更新无需重启服务
"""
from functools import lru_cache
from time import time
from typing import Optional
from pydantic import BaseModel
from sqlmodel import Session, select

from .models.ai_config import AIConfig as AIConfigModel


class AIConfig(BaseModel):
    """AI 配置 Pydantic 模型（用于业务逻辑）"""
    provider: str = "gemini"
    model_name: str = "gemini-pro"
    base_url: Optional[str] = None
    language: str = "zh"
    api_key: Optional[str] = None


# 配置缓存
_config_cache: dict = {}
_cache_ttl: int = 300  # 5 分钟缓存


def get_ai_config_from_db(session: Session) -> AIConfig:
    """
    从数据库加载激活的 AI 配置
    
    Args:
        session: 数据库会话
    
    Returns:
        AIConfig: AI 配置对象
    
    Raises:
        ValueError: 如果没有找到激活的配置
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
    获取 AI 配置（带缓存）
    减少数据库查询，5 分钟刷新一次
    """
    global _config_cache
    
    now = time()
    if now - _config_cache.get('updated', 0) > _cache_ttl:
        _config_cache['config'] = get_ai_config_from_db(session)
        _config_cache['updated'] = now
    
    return _config_cache['config']


def refresh_ai_config_cache():
    """强制刷新配置缓存（配置更新后调用）"""
    global _config_cache
    _config_cache = {}


# 向后兼容：提供 get_ai_config 函数
# 注意：这个函数需要 session 参数
def get_ai_config(session: Session) -> AIConfig:
    """获取 AI 配置（推荐使用带缓存版本）"""
    return get_ai_config_cached(session)
