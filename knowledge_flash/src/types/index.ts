export interface Card {
    id: string;
    deckId: string;
    front: string;
    back: string;
    status: 'draft' | 'active' | 'suspended';
    tags: string[];

    // SRS Data
    interval: number;
    repetition: number;
    easeFactor: number;
    nextReviewDate: number; // Unix timestamp

    createdAt: number;
    aiSource?: string;
}

export interface Deck {
    id: string;
    title: string;
    description: string;
    createdAt: number;
    totalCards: number;
}

export interface ReviewLog {
    id: string;
    cardId: string;
    rating: 1 | 2 | 3 | 4; // Again, Hard, Good, Easy
    reviewedAt: number;
}

export type AIProvider = 'openai' | 'gemini' | 'custom';

export interface AISettings {
    provider: AIProvider;
    apiKey: string;
    baseUrl?: string;
    modelName?: string;
    language: 'zh' | 'en';
}

export interface GeneratedCard {
    front: string;
    back: string;
    tags: string[];
}
