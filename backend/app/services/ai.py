import os
import json
import httpx
from typing import List, Optional
from pydantic import BaseModel
from ..config import get_ai_config

class GeneratedCard(BaseModel):
    front: str
    back: str
    tags: List[str]

SYSTEM_PROMPT = """
You are an expert flashcard generator.
Your task: Create 5-10 high-quality flashcards about the user's topic.
Output format: Strictly a JSON Array of objects with keys "front", "back", "tags".
Example: [{"front": "Q?", "back": "A", "tags": ["tag"]}]
Do not include markdown checks (like ```json), just the raw JSON.
"""

async def generate_cards(topic: str) -> List[GeneratedCard]:
    """Generate flashcards using AI. Settings are loaded from backend config.yaml"""
    config = get_ai_config()
    
    # Get API key from config
    api_key = config.api_key
    
    if not api_key:
        # Mock mode if no key configured
        return [
            GeneratedCard(front=f"[MOCK] What is {topic}?", back="No API Key configured in config.yaml", tags=["Mock"])
        ]

    lang_instruction = "IMPORTANT: The content (Questions and Answers) MUST be in Simplified Chinese (简体中文)." if config.language == 'zh' else "IMPORTANT: The content MUST be in English."
    final_prompt = f"{SYSTEM_PROMPT}\n{lang_instruction}"
    
    try:
        if config.provider == 'gemini':
            return await _generate_gemini(topic, api_key, config.model_name or "gemini-pro", final_prompt)
        else:
            # OpenAI and Custom
            base_url = config.base_url or "https://api.openai.com/v1"
            return await _generate_openai(topic, api_key, base_url, config.model_name or "gpt-3.5-turbo", final_prompt)

    except Exception as e:
        print(f"AI Error: {e}")
        raise e

async def _generate_openai(topic: str, api_key: str, base_url: str, model: str, system_prompt: str) -> List[GeneratedCard]:
    async with httpx.AsyncClient() as client:
        response = await client.post(
            f"{base_url}/chat/completions",
            headers={
                "Authorization": f"Bearer {api_key}",
                "Content-Type": "application/json"
            },
            json={
                "model": model,
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": f"Topic: {topic}"}
                ],
                "temperature": 0.7
            },
            timeout=60.0
        )
        response.raise_for_status()
        data = response.json()
        content = data["choices"][0]["message"]["content"]
        return _parse_json(content)

async def _generate_gemini(topic: str, api_key: str, model: str, system_prompt: str) -> List[GeneratedCard]:
    clean_model = model.split("/")[-1] if "models/" in model else model
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{clean_model}:generateContent?key={api_key}"
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            url,
            headers={"Content-Type": "application/json"},
            json={
                "contents": [{
                    "parts": [{"text": f"{system_prompt}\nTopic: {topic}"}]
                }]
            },
            timeout=60.0
        )
        response.raise_for_status()
        data = response.json()
        content = data["candidates"][0]["content"]["parts"][0]["text"]
        return _parse_json(content)

def _parse_json(content: str) -> List[GeneratedCard]:
    cleaned = content.replace("```json", "").replace("```", "").strip()
    data = json.loads(cleaned)
    return [GeneratedCard(**item) for item in data]
