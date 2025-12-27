import { create } from 'zustand';
import type { Card, Deck } from '../types';
import { api } from '../lib/api';

interface AppState {
    decks: Deck[];
    cards: Card[];
    isLoading: boolean;

    fetchDecks: () => Promise<void>;
    addDeck: (title: string, description: string) => Promise<void>;
    addCard: (card: Omit<Card, 'id' | 'createdAt' | 'status' | 'interval' | 'repetition' | 'easeFactor' | 'nextReviewDate'>) => Promise<void>;

    getDeckCards: (deckId: string) => Promise<void>;

    updateCardStatus: (id: string, status: Card['status']) => Promise<void>;
    saveReview: (cardId: string, srsResult: { interval: number; repetition: number; easeFactor: number }) => Promise<void>;

    deleteDeck: (deckId: string) => Promise<void>;
    deleteCard: (cardId: string) => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
    decks: [],
    cards: [],
    isLoading: false,

    fetchDecks: async () => {
        set({ isLoading: true });
        try {
            const decks = await api.getDecks();
            set({ decks });
        } catch (e) {
            console.error(e);
        } finally {
            set({ isLoading: false });
        }
    },

    addDeck: async (title, description) => {
        try {
            const newDeck = await api.createDeck(title, description);
            set(state => ({ decks: [...state.decks, newDeck] }));
        } catch (e) {
            console.error(e);
        }
    },

    getDeckCards: async (deckId) => {
        set({ isLoading: true });
        try {
            const cards = await api.getDeckCards(deckId);
            set({ cards });
        } catch (e) {
            console.error(e);
        } finally {
            set({ isLoading: false });
        }
    },

    addCard: async (cardData) => {
        try {
            const newCard = await api.createCard(cardData);
            set(state => {
                const decks = state.decks.map(d =>
                    d.id === newCard.deckId
                        ? { ...d, totalCards: (d.totalCards || 0) + 1 }
                        : d
                );
                return {
                    cards: [...state.cards, newCard],
                    decks
                };
            });
        } catch (e) {
            console.error(e);
        }
    },

    updateCardStatus: async (id, status) => {
        try {
            const updated = await api.updateCard(id, { status });
            set(state => ({
                cards: state.cards.map(c => c.id === id ? updated : c)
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
                cards: state.cards.map(c => c.id === cardId ? updated : c)
            }));
        } catch (e) {
            console.error(e);
        }
    },

    deleteDeck: async (deckId) => {
        try {
            await api.deleteDeck(deckId);
            set(state => ({
                decks: state.decks.filter(d => d.id !== deckId),
                cards: state.cards.filter(c => c.deckId !== deckId)
            }));
        } catch (e) {
            console.error(e);
        }
    },

    deleteCard: async (cardId) => {
        try {
            const card = get().cards.find(c => c.id === cardId);
            await api.deleteCard(cardId);

            set(state => {
                let decks = state.decks;
                if (card) {
                    decks = state.decks.map(d =>
                        d.id === card.deckId
                            ? { ...d, totalCards: Math.max(0, (d.totalCards || 0) - 1) }
                            : d
                    );
                }
                return {
                    cards: state.cards.filter(c => c.id !== cardId),
                    decks
                };
            });
        } catch (e) {
            console.error(e);
        }
    }
}));
