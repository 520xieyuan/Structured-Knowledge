import { create } from 'zustand';
import type { Card, Deck, PaginatedResponse } from '../types';
import { api } from '../lib/api';

interface AppState {
    decksData: PaginatedResponse<Deck>;
    currentDeckCardsData: PaginatedResponse<Card>;
    activeDeck: Deck | null; // For DeckDetail view
    isLoading: boolean;

    fetchDecks: (page?: number, limit?: number) => Promise<void>;
    fetchDeck: (id: string) => Promise<void>;
    addDeck: (title: string, description: string) => Promise<Deck | undefined>;
    addCard: (card: Omit<Card, 'id' | 'createdAt' | 'status' | 'interval' | 'repetition' | 'easeFactor' | 'nextReviewDate'>) => Promise<void>;

    getDeckCards: (deckId: string, page?: number, limit?: number, outlineId?: string) => Promise<void>;

    updateCardStatus: (id: string, status: Card['status']) => Promise<void>;
    saveReview: (cardId: string, srsResult: { interval: number; repetition: number; easeFactor: number }) => Promise<void>;

    deleteDeck: (deckId: string) => Promise<void>;
    deleteCard: (cardId: string) => Promise<void>;
}

const emptyPaginated = { items: [], total: 0, page: 1, limit: 12, totalPages: 0 };

export const useStore = create<AppState>((set, get) => ({
    decksData: { ...emptyPaginated },
    currentDeckCardsData: { ...emptyPaginated, limit: 20 },
    activeDeck: null,
    isLoading: false,

    fetchDecks: async (page = 1, limit = 12) => {
        set({ isLoading: true });
        try {
            const data = await api.getDecks(page, limit);
            set({ decksData: data });
        } catch (e) {
            console.error(e);
        } finally {
            set({ isLoading: false });
        }
    },

    fetchDeck: async (id: string) => {
        try {
            // Check if already in list
            const inList = get().decksData.items.find(d => d.id === id);
            if (inList) {
                set({ activeDeck: inList });
                // Still fetch fresh to update totalCards etc? Optional.
            }
            // Fetch fresh
            const deck = await api.getDeck(id);
            set({ activeDeck: deck });
        } catch (e) {
            console.error(e);
        }
    },

    addDeck: async (title, description) => {
        try {
            const newDeck = await api.createDeck(title, description);
            // Refresh first page
            get().fetchDecks(1, get().decksData.limit);
            return newDeck;
        } catch (e) {
            console.error(e);
        }
    },

    getDeckCards: async (deckId, page = 1, limit = 20, outlineId) => {
        set({ isLoading: true });
        try {
            const data = await api.getDeckCards(deckId, page, limit, outlineId);
            set({ currentDeckCardsData: data });
        } catch (e) {
            console.error(e);
        } finally {
            set({ isLoading: false });
        }
    },

    addCard: async (cardData) => {
        try {
            await api.createCard(cardData);
            // Refresh cards list (current page) and invalidating query might be best
            const current = get().currentDeckCardsData;
            get().getDeckCards(cardData.deckId, current.page, current.limit);

            // Also update active deck count if valid
            const active = get().activeDeck;
            if (active && active.id === cardData.deckId) {
                set({ activeDeck: { ...active, totalCards: (active.totalCards || 0) + 1 } });
            }
        } catch (e) {
            console.error(e);
        }
    },

    updateCardStatus: async (id, status) => {
        try {
            const updated = await api.updateCard(id, { status });
            set(state => ({
                currentDeckCardsData: {
                    ...state.currentDeckCardsData,
                    items: state.currentDeckCardsData.items.map(c => c.id === id ? updated : c)
                }
            }));
        } catch (e) {
            console.error(e);
        }
    },

    saveReview: async (cardId, srsResult) => {
        try {
            const nextReviewDate = Date.now() + (srsResult.interval * 24 * 60 * 60 * 1000);

            const updated = await api.updateCard(cardId, {
                interval: srsResult.interval,
                repetition: srsResult.repetition,
                easeFactor: srsResult.easeFactor,
                nextReviewDate: nextReviewDate
            });

            set(state => ({
                currentDeckCardsData: {
                    ...state.currentDeckCardsData,
                    items: state.currentDeckCardsData.items.map(c => c.id === cardId ? updated : c)
                }
            }));
        } catch (e) {
            console.error(e);
        }
    },

    deleteDeck: async (deckId) => {
        try {
            await api.deleteDeck(deckId);
            // Refresh list
            get().fetchDecks(get().decksData.page, get().decksData.limit);
        } catch (e) {
            console.error(e);
        }
    },

    deleteCard: async (cardId) => {
        try {
            const card = get().currentDeckCardsData.items.find(c => c.id === cardId);
            await api.deleteCard(cardId);

            // Local update optimistic? Or Refresh? Refresh is safer for pagination consistency (total count etc)
            const current = get().currentDeckCardsData;
            get().getDeckCards(card?.deckId || '', current.page, current.limit);

            // Update active deck count
            if (card) {
                set(state => state.activeDeck && state.activeDeck.id === card.deckId ? {
                    activeDeck: { ...state.activeDeck, totalCards: Math.max(0, (state.activeDeck.totalCards || 0) - 1) }
                } : {});
            }
        } catch (e) {
            console.error(e);
        }
    }
}));
