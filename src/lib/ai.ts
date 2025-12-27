import type { AISettings } from '../store/useStore';

export interface GeneratedCard {
    front: string;
    back: string;
    tags: string[];
}

// Prompt Engineering
const SYSTEM_PROMPT = `
You are an expert flashcard generator.
Your task: Create 5-10 high-quality flashcards about the user's topic.
Output format: Strictly a JSON Array of objects with keys "front", "back", "tags".
Example: [{"front": "Q?", "back": "A", "tags": ["tag"]}]
Do not include markdown checks (like \`\`\`json), just the raw JSON.
`;

export async function generateCards(topic: string, settings: AISettings): Promise<GeneratedCard[]> {
    const { provider, apiKey, baseUrl, modelName, language } = settings;

    // Append Language Instruction
    const langInstruction = language === 'zh'
        ? "IMPORTANT: The content (Questions and Answers) MUST be in Simplified Chinese (简体中文)."
        : "IMPORTANT: The content MUST be in English.";

    const finalPrompt = `${SYSTEM_PROMPT}\n${langInstruction}`;

    if (!apiKey && provider !== 'custom') { // Allow custom without key if user wants? usually still needed.
        // Return MOCK if no key provided (Demo Mode)
        console.warn("No API Key found. Returning Mock Data.");
        return mockGenerate(topic);
    }

    try {
        if (provider === 'gemini') {
            return await generateGemini(topic, apiKey, modelName || 'gemini-pro', finalPrompt);
        } else {
            // OpenAI and Custom (OpenAI Compatible) share structure
            return await generateOpenAICompatible(
                topic,
                apiKey,
                provider === 'custom' ? baseUrl! : 'https://api.openai.com/v1',
                modelName || 'gpt-3.5-turbo',
                finalPrompt
            );
        }
    } catch (error) {
        console.error("AI Generation Failed:", error);
        throw error;
    }
}

async function generateOpenAICompatible(topic: string, apiKey: string, baseUrl: string, model: string, systemPrompt: string): Promise<GeneratedCard[]> {
    const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            model: model,
            messages: [
                { role: 'system', content: systemPrompt },
                { role: 'user', content: `Topic: ${topic}` }
            ],
            temperature: 0.7
        })
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`API Error: ${response.status} ${err}`);
    }

    const data = await response.json();
    const content = data.choices[0].message.content;
    return parseJSON(content);
}

async function generateGemini(topic: string, apiKey: string, model: string, systemPrompt: string): Promise<GeneratedCard[]> {
    // Clean model name (if user pasted "models/gemini-pro", strip "models/")
    const cleanModel = model.startsWith('models/') ? model.split('/')[1] : model;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${cleanModel}:generateContent?key=${apiKey}`;

    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            contents: [{
                parts: [{ text: `${systemPrompt}\nTopic: ${topic}` }]
            }]
        })
    });

    if (!response.ok) {
        const err = await response.text();
        throw new Error(`Gemini API Error: ${response.status} ${err}`);
    }

    const data = await response.json();
    const content = data.candidates[0].content.parts[0].text;
    return parseJSON(content);
}

// Robust JSON Parsing (handles markdown fences)
function parseJSON(content: string): GeneratedCard[] {
    try {
        // Remove ```json and ``` if present
        const cleaned = content.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleaned);
    } catch (e) {
        console.error("JSON Parse Error", content);
        throw new Error("Failed to parse AI response");
    }
}

// Mock Fallback
async function mockGenerate(topic: string): Promise<GeneratedCard[]> {
    await new Promise(resolve => setTimeout(resolve, 1500));
    return [
        { front: `[MOCK] What is ${topic}?`, back: "This is a generated placeholder because no API Key was provided.", tags: ['Mock'] },
        { front: "[MOCK] How to enable Real AI?", back: "Go to Settings page and enter your OpenAI or Gemini API Key.", tags: ['Settings'] }
    ];
}
