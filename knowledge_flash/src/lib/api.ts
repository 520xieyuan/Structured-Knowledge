import type { Deck, Card, GeneratedCard, OutlineNode, LearningStats } from '../types';


const API_BASE = '/api'; // Proxied by Vite to http://localhost:8000

export const api = {
    // --- Decks ---
    getDecks: async (): Promise<Deck[]> => {
        const res = await fetch(`${API_BASE}/decks`);
        if (!res.ok) throw new Error('Failed to fetch decks');
        const data = await res.json();
        return data.map(mapBackendDeckToFrontend);
    },

    createDeck: async (title: string, description: string): Promise<Deck> => {
        const res = await fetch(`${API_BASE}/decks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description })
        });
        if (!res.ok) throw new Error('Failed to create deck');
        const data = await res.json();
        return mapBackendDeckToFrontend(data);
    },

    deleteDeck: async (id: string): Promise<void> => {
        const res = await fetch(`${API_BASE}/decks/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete deck');
    },

    // --- Cards ---
    getDeckCards: async (deckId: string, outlineId?: string): Promise<Card[]> => {
        const url = outlineId
            ? `${API_BASE}/decks/${deckId}/cards?outline_id=${outlineId}`
            : `${API_BASE}/decks/${deckId}/cards`;

        const res = await fetch(url);
        if (!res.ok) throw new Error('Failed to fetch cards');
        const data = await res.json();
        return data.map(mapBackendCardToFrontend);
    },

    createCard: async (card: Omit<Card, 'id' | 'createdAt' | 'status' | 'interval' | 'repetition' | 'easeFactor' | 'nextReviewDate'>): Promise<Card> => {
        const res = await fetch(`${API_BASE}/cards`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...card,
                deck_id: card.deckId,
                outline_id: card.outlineId,
                tags: JSON.stringify(card.tags || [])
            })
        });
        if (!res.ok) throw new Error('Failed to create card');
        const data = await res.json();
        return mapBackendCardToFrontend(data);
    },

    updateCard: async (id: string, updates: Partial<Card>): Promise<Card> => {
        const backendUpdates: any = { ...updates };
        if (updates.deckId) {
            backendUpdates.deck_id = updates.deckId;
            delete backendUpdates.deckId;
        }
        if (updates.nextReviewDate) {
            backendUpdates.next_review_date = updates.nextReviewDate;
            delete backendUpdates.nextReviewDate;
        }
        if (updates.easeFactor) {
            backendUpdates.ease_factor = updates.easeFactor;
            delete backendUpdates.easeFactor;
        }

        const res = await fetch(`${API_BASE}/cards/${id}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(backendUpdates)
        });
        if (!res.ok) throw new Error('Failed to update card');
        const data = await res.json();
        return mapBackendCardToFrontend(data);
    },

    deleteCard: async (id: string): Promise<void> => {
        const res = await fetch(`${API_BASE}/cards/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete card');
    },

    // --- Knowledge Outline ---
    getDeckOutline: async (deckId: string): Promise<OutlineNode[]> => {
        const res = await fetch(`${API_BASE}/decks/${deckId}/outline`);
        if (!res.ok) throw new Error('Failed to fetch outline');
        const data = await res.json();
        return data.map(mapBackendOutlineToFrontend);
    },

    generateOutline: async (topic: string): Promise<OutlineNode> => {
        const res = await fetch(`${API_BASE}/ai/outline?topic=${encodeURIComponent(topic)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        if (!res.ok) {
            const err = await res.text();
            throw new Error(`AI Outline Failed: ${err}`);
        }
        return res.json();
    },

    saveOutline: async (deckId: string, outline: OutlineNode): Promise<{ ok: boolean; rootId: string }> => {
        const res = await fetch(`${API_BASE}/ai/outline/save?deck_id=${deckId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(outline)
        });
        if (!res.ok) throw new Error('Failed to save outline');
        return res.json();
    },

    generateCardsFromOutline: async (outlineId: string, deckId: string): Promise<Card[]> => {
        const res = await fetch(`${API_BASE}/outline/${outlineId}/generate-cards?deck_id=${deckId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });
        if (!res.ok) throw new Error('Failed to generate cards from outline');
        const data = await res.json();
        return data.map(mapBackendCardToFrontend);
    },

    // --- AI (Legacy) ---
    generateCards: async (topic: string): Promise<GeneratedCard[]> => {
        const res = await fetch(`${API_BASE}/ai/generate?topic=${encodeURIComponent(topic)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        if (!res.ok) {
            const err = await res.text();
            throw new Error(`AI Gen Failed: ${err}`);
        }
        return res.json();
    },

    // --- Statistics ---
    getStats: async (): Promise<LearningStats> => {
        const res = await fetch(`${API_BASE}/stats`);
        if (!res.ok) throw new Error('Failed to fetch stats');
        return res.json();
    },

    recordReview: async (cardId: string, rating: 1 | 2 | 3 | 4): Promise<void> => {
        const res = await fetch(`${API_BASE}/review-logs`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ card_id: cardId, rating })
        });
        if (!res.ok) throw new Error('Failed to record review');
    }
};

// Helper: Map Backend snake_case to Frontend camelCase
function mapBackendCardToFrontend(data: any): Card {
    return {
        id: data.id,
        deckId: data.deck_id,
        front: data.front,
        back: data.back,
        status: data.status,
        tags: (() => {
            if (typeof data.tags !== 'string') return data.tags;
            try {
                // Try standard JSON parse
                return JSON.parse(data.tags);
            } catch (e) {
                // Fallback for Python string format: "['a', 'b']" -> replace ' with "
                try {
                    const fixed = data.tags.replace(/'/g, '"');
                    return JSON.parse(fixed);
                } catch (e2) {
                    console.warn('Failed to parse tags:', data.tags);
                    return [];
                }
            }
        })(),
        interval: data.interval,
        repetition: data.repetition,
        easeFactor: data.ease_factor,
        nextReviewDate: data.next_review_date,
        createdAt: data.created_at,
        aiSource: data.ai_source,
        outlineId: data.outline_id
    };
}

function mapBackendOutlineToFrontend(data: any): OutlineNode {
    return {
        id: data.id,
        parentId: data.parent_id,
        title: data.title,
        description: data.description,
        level: data.level,
        order: data.order,
        cardCount: data.card_count
    };
}

function mapBackendDeckToFrontend(data: any): Deck {
    return {
        id: data.id,
        title: data.title,
        description: data.description,
        createdAt: data.created_at,
        totalCards: data.total_cards
    };
}

