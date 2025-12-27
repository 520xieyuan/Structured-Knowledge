import type { Deck, Card, GeneratedCard } from '../types';


const API_BASE = '/api'; // Proxied by Vite to http://localhost:8000

export const api = {
    // --- Decks ---
    getDecks: async (): Promise<Deck[]> => {
        const res = await fetch(`${API_BASE}/decks`);
        if (!res.ok) throw new Error('Failed to fetch decks');
        return res.json();
    },

    createDeck: async (title: string, description: string): Promise<Deck> => {
        const res = await fetch(`${API_BASE}/decks`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, description })
        });
        if (!res.ok) throw new Error('Failed to create deck');
        return res.json();
    },

    deleteDeck: async (id: string): Promise<void> => {
        const res = await fetch(`${API_BASE}/decks/${id}`, { method: 'DELETE' });
        if (!res.ok) throw new Error('Failed to delete deck');
    },

    // --- Cards ---
    getDeckCards: async (deckId: string): Promise<Card[]> => {
        const res = await fetch(`${API_BASE}/decks/${deckId}/cards`);
        if (!res.ok) throw new Error('Failed to fetch cards');
        return res.json();
    },

    createCard: async (card: Omit<Card, 'id' | 'createdAt' | 'status' | 'interval' | 'repetition' | 'easeFactor' | 'nextReviewDate'>): Promise<Card> => {
        const res = await fetch(`${API_BASE}/cards`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                ...card,
                // Ensure default values are handled by backend or defined here if needed for creation payload matching Pydantic
                // The backend Pydantic model 'CardCreate' expects 'front', 'back', 'deck_id'.
                // Frontend 'Card' has 'deckId'. We need to map `deckId` -> `deck_id`.
                deck_id: card.deckId, // Map to snake_case for Python
                tags: JSON.stringify(card.tags || []) // Backend expects string/JSON for simple storage for now
            })
        });
        if (!res.ok) throw new Error('Failed to create card');

        // Map back backend response to Frontend Card type
        const data = await res.json();
        return mapBackendCardToFrontend(data);
    },

    updateCard: async (id: string, updates: Partial<Card>): Promise<Card> => {
        // Map updates to backend format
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

    // --- AI ---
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
        tags: typeof data.tags === 'string' ? JSON.parse(data.tags) : data.tags,
        interval: data.interval,
        repetition: data.repetition,
        easeFactor: data.ease_factor,
        nextReviewDate: data.next_review_date,
        createdAt: data.created_at,
        aiSource: data.ai_source
    };
}
