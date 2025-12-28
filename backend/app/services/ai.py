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
你是一位知识架构专家。请为给定主题生成一份结构化的知识大纲。

输出要求：
1. 使用严格的 JSON 格式
2. 层次不超过 3 层
3. 每个节点的 children 最多 5 个
4. 涵盖该主题的核心知识点

JSON 格式：
{
  "title": "主题名称",
  "description": "主题简要描述",
  "children": [
    {
      "title": "核心概念1",
      "description": "简要说明",
      "children": [
        {"title": "知识点1.1", "description": "详细描述"}
      ]
    }
  ]
}

不要输出 markdown 代码块标记，只输出纯 JSON。
"""

SYSTEM_PROMPT_CARDS_FROM_OUTLINE = """
你是一位闪卡专家，精通布鲁姆分类法 (Bloom's Taxonomy)。
根据给定的知识点，生成 **恰好 3 张** 高质量闪卡，分别对应以下三个认知层级：

1. **记忆卡 (Recall/What)**: 核心定义、时间、人物、关键术语。问"是什么"。
2. **理解卡 (Concept/Why)**: 原理、原因、机制、与其他概念的区别或联系。问"为什么"。
3. **应用卡 (Apply/How)**: 具体示例、应用场景、代码片段（如适用）、历史影响。问"如何用/举例"。

输出要求：
1. 卡片正面是问题，背面是答案
2. 问题要明确具体，答案要简洁准确
3. 每张卡片的 tags 中必须包含其类型 ("记忆", "理解", 或 "应用")
4. 输出严格的 JSON 数组格式，**恰好 3 个对象**

JSON 格式：
[
  {"front": "记忆层问题?", "back": "答案", "tags": ["记忆", "其他标签"]},
  {"front": "理解层问题?", "back": "答案", "tags": ["理解", "其他标签"]},
  {"front": "应用层问题?", "back": "答案", "tags": ["应用", "其他标签"]}
]

不要输出 markdown 代码块标记，只输出纯 JSON。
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
                OutlineNode(title="概念 1", description="Mock description"),
                OutlineNode(title="概念 2", description="Mock description"),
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
    
    user_content = f"知识点标题: {node_title}\n知识点描述: {node_description}"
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
