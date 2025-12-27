import os
import yaml
from pydantic import BaseModel
from typing import Optional
from functools import lru_cache

class AIConfig(BaseModel):
    provider: str = "openai"
    model_name: str = "gpt-3.5-turbo"
    base_url: Optional[str] = None
    language: str = "zh"
    api_key: Optional[str] = None

class AppConfig(BaseModel):
    ai: AIConfig = AIConfig()

@lru_cache()
def get_config() -> AppConfig:
    config_path = os.path.join(os.path.dirname(__file__), "..", "config.yaml")
    
    if os.path.exists(config_path):
        with open(config_path, "r", encoding="utf-8") as f:
            data = yaml.safe_load(f)
            return AppConfig(**data)
    
    return AppConfig()

def get_ai_config() -> AIConfig:
    return get_config().ai
