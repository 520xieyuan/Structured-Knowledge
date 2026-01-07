import os
import json
import httpx
from typing import List, Optional
from pydantic import BaseModel
from sqlmodel import Session


class GeneratedCard(BaseModel):
    """Schema for AI-generated flashcard"""
    front: str
    back: str
    tags: List[str]


class OutlineNode(BaseModel):
    """Schema for AI-generated outline node"""
    title: str
    description: str = ""
    children: List["OutlineNode"] = []


# Allow recursive model
OutlineNode.model_rebuild()


SYSTEM_PROMPT_CARDS = """
You are an expert flashcard generator.
Your task: Create 5-10 high-quality flashcards about the user's topic.
Output format: Strictly a JSON Array of objects with keys "front", "back", "tags".
Example: [{"front": "Q?", "back": "A", "tags": ["tag"]}]
Do not include markdown checks (like ```json), just the raw JSON.
"""

SYSTEM_PROMPT_OUTLINE = """
You are an expert knowledge architect. Please generate a structured knowledge outline for the given topic.

Output Requirements:
1. Use strict JSON format
2. Max depth of 3 levels
3. Max 5 children per node
4. Cover core knowledge points of the topic

JSON Format:
{
  "title": "Topic Name",
  "description": "Brief description",
  "children": [
    {
      "title": "Core Concept 1",
      "description": "Brief explanation",
      "children": [
        {"title": "Point 1.1", "description": "Detailed description"}
      ]
    }
  ]
}

Do not output markdown code blocks, just raw JSON.
"""

SYSTEM_PROMPT_CARDS_FROM_OUTLINE = """
You are a flashcard expert, proficient in Bloom's Taxonomy.
Based on the given knowledge point, generate **exactly 3** high-quality flashcards, corresponding to the following three cognitive levels:

1. **Recall Card (What)**: Core definitions, dates, people, key terms. Ask "What is".
2. **Concept Card (Why)**: Principles, reasons, mechanisms, differences or connections with other concepts. Ask "Why".
3. **Application Card (How)**: Specific examples, use cases, code snippets (if applicable), historical impact. Ask "How to use/Example".

Output Requirements:
1. Front is the question, back is the answer
2. Questions must be specific, answers concise and accurate
3. Tags for each card must include its type ("Recall", "Concept", or "Application")
4. Output strict JSON array format, **exactly 3 objects**

JSON Format:
[
  {"front": "Recall Question?", "back": "Answer", "tags": ["Recall", "Other Tag"]},
  {"front": "Concept Question?", "back": "Answer", "tags": ["Concept", "Other Tag"]},
  {"front": "Application Question?", "back": "Answer", "tags": ["Application", "Other Tag"]}
]

Do not output markdown code blocks, just raw JSON.
"""


async def generate_cards(topic: str, session: Session) -> List[GeneratedCard]:
    """Generate flashcards using AI. Settings are loaded from database."""
    from ..config import get_ai_config
    config = get_ai_config(session)
    
    api_key = config.api_key
    
    if not api_key:
        return [
            GeneratedCard(front=f"[MOCK] What is {topic}?", back="No API Key configured in database", tags=["Mock"])
        ]

    lang_instruction = "IMPORTANT: The content (Questions and Answers) MUST be in Simplified Chinese (简体中文)." if config.language == 'zh' else "IMPORTANT: The content MUST be in English."
    final_prompt = f"{SYSTEM_PROMPT_CARDS}\n{lang_instruction}"
    
    try:
        if config.provider == 'gemini':
            return await _generate_gemini(topic, api_key, config.model_name or "gemini-pro", final_prompt)
        else:
            base_url = config.base_url or "https://api.openai.com/v1"
            return await _generate_openai(topic, api_key, base_url, config.model_name or "gpt-3.5-turbo", final_prompt)
    except Exception as e:
        print(f"AI Error: {e}")
        raise e


async def generate_outline(topic: str, session: Session) -> OutlineNode:
    """Generate a structured knowledge outline for the given topic."""
    from ..config import get_ai_config
    config = get_ai_config(session)
    api_key = config.api_key
    
    if not api_key:
        # Mock mode
        return OutlineNode(
            title=f"[MOCK] {topic}",
            description="No API Key configured",
            children=[
                OutlineNode(title="Concept 1", description="Mock description"),
                OutlineNode(title="Concept 2", description="Mock description"),
            ]
        )
    
    lang_instruction = "IMPORTANT: All content MUST be in Simplified Chinese (简体中文)." if config.language == 'zh' else "IMPORTANT: All content MUST be in English."
    final_prompt = f"{SYSTEM_PROMPT_OUTLINE}\n{lang_instruction}"
    
    try:
        if config.provider == 'gemini':
            content = await _call_gemini(topic, api_key, config.model_name or "gemini-pro", final_prompt)
        else:
            base_url = config.base_url or "https://api.openai.com/v1"
            content = await _call_openai(topic, api_key, base_url, config.model_name or "gpt-3.5-turbo", final_prompt)
        
        return _parse_outline(content)
    except Exception as e:
        print(f"AI Outline Error: {e}")
        raise e


async def generate_cards_from_outline(node_title: str, node_description: str, session: Session) -> List[GeneratedCard]:
    """Generate flashcards for a specific outline node."""
    from ..config import get_ai_config
    config = get_ai_config(session)
    api_key = config.api_key
    
    if not api_key:
        return [
            GeneratedCard(front=f"[MOCK] What is {node_title}?", back="No API Key configured", tags=["Mock"])
        ]
    
    user_content = f"Topic: {node_title}\nDescription: {node_description}"
    lang_instruction = "IMPORTANT: All content MUST be in Simplified Chinese (简体中文)." if config.language == 'zh' else "IMPORTANT: All content MUST be in English."
    final_prompt = f"{SYSTEM_PROMPT_CARDS_FROM_OUTLINE}\n{lang_instruction}"
    
    try:
        if config.provider == 'gemini':
            content = await _call_gemini(user_content, api_key, config.model_name or "gemini-pro", final_prompt)
        else:
            base_url = config.base_url or "https://api.openai.com/v1"
            content = await _call_openai(user_content, api_key, base_url, config.model_name or "gpt-3.5-turbo", final_prompt)
        
        return _parse_json(content)
    except Exception as e:
        print(f"AI Cards from Outline Error: {e}")
        raise e


# --- Internal API Call Functions ---

async def _call_openai(user_content: str, api_key: str, base_url: str, model: str, system_prompt: str) -> str:
    """Generic OpenAI API call, returns raw content string."""
    print(f"--- OpenAI Request ---\nModel: {model}\nSystem Prompt: {system_prompt}\nUser Content: {user_content}\n------------------------")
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
                    {"role": "user", "content": user_content}
                ],
                "temperature": 0.7
            },
            timeout=60.0
        )
        response.raise_for_status()
        data = response.json()
        content = data["choices"][0]["message"]["content"]
        print(f"--- OpenAI Response ---\n{content}\n-------------------------")
        return content


async def _call_gemini(user_content: str, api_key: str, model: str, system_prompt: str) -> str:
    """Generic Gemini API call, returns raw content string."""
    print(f"--- Gemini Request ---\nModel: {model}\nSystem Prompt: {system_prompt}\nUser Content: {user_content}\n------------------------")
    clean_model = model.split("/")[-1] if "models/" in model else model
    url = f"https://generativelanguage.googleapis.com/v1beta/models/{clean_model}:generateContent?key={api_key}"
    
    async with httpx.AsyncClient() as client:
        response = await client.post(
            url,
            headers={"Content-Type": "application/json"},
            json={
                "contents": [{
                    "parts": [{"text": f"{system_prompt}\n\n{user_content}"}]
                }]
            },
            timeout=60.0
        )
        response.raise_for_status()
        data = response.json()
        content = data["candidates"][0]["content"]["parts"][0]["text"]
        print(f"--- Gemini Response ---\n{content[:200]}...\n-------------------------")
        return content


# --- Legacy wrappers for original generate_cards ---

async def _generate_openai(topic: str, api_key: str, base_url: str, model: str, system_prompt: str) -> List[GeneratedCard]:
    content = await _call_openai(f"Topic: {topic}", api_key, base_url, model, system_prompt)
    return _parse_json(content)


async def _generate_gemini(topic: str, api_key: str, model: str, system_prompt: str) -> List[GeneratedCard]:
    content = await _call_gemini(f"Topic: {topic}", api_key, model, system_prompt)
    return _parse_json(content)


# --- Parsing Functions ---

def _parse_json(content: str) -> List[GeneratedCard]:
    """Parse JSON array of cards from AI response."""
    cleaned = content.replace("```json", "").replace("```", "").strip()
    data = json.loads(cleaned)
    return [GeneratedCard(**item) for item in data]


def _parse_outline(content: str) -> OutlineNode:
    """Parse JSON outline from AI response."""
    cleaned = content.replace("```json", "").replace("```", "").strip()
    data = json.loads(cleaned)
    return OutlineNode(**data)
