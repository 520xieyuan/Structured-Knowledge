import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Card, Deck } from '../types';
import { v4 as uuidv4 } from 'uuid';

export type AIProvider = 'openai' | 'gemini' | 'custom';

export interface AISettings {
    provider: AIProvider;
    apiKey: string;
    baseUrl?: string; // For custom/domestic models (OpenAI compatible)
    modelName?: string; // e.g. 'gpt-4o', 'gemini-pro', 'deepseek-chat'
    language: 'zh' | 'en';
}

interface AppState {
    decks: Deck[];
    cards: Card[];
    aiSettings: AISettings;

    addDeck: (title: string, description: string) => void;
    addCard: (card: Omit<Card, 'id' | 'createdAt' | 'status' | 'interval' | 'repetition' | 'easeFactor' | 'nextReviewDate'>) => void;
    updateCardStatus: (id: string, status: Card['status']) => void;
    saveReview: (cardId: string, srsResult: { interval: number; repetition: number; easeFactor: number }) => void;
    getDeckCards: (deckId: string) => Card[];
    deleteDeck: (deckId: string) => void;
    deleteCard: (cardId: string) => void;
    updateAISettings: (settings: Partial<AISettings>) => void;
}

// Initial Mock Data
const initialDecks: Deck[] = [
    { id: 'deck-1', title: 'Quantum Physics', description: 'Basics of QM', createdAt: Date.now(), totalCards: 1 }
];

const initialCards: Card[] = [
    {
        id: 'card-1',
        deckId: 'deck-1',
        front: 'What is Superposition?',
        back: 'The principle that a system is in all possible states at the same time until measured.',
        status: 'active',
        tags: ['QM', 'Basics'],
        interval: 0,
        repetition: 0,
        easeFactor: 2.5,
        nextReviewDate: Date.now(),
        createdAt: Date.now()
    }
];

export const useStore = create<AppState>()(
    persist(
        (set, get) => ({
            decks: initialDecks,
            cards: initialCards,
            aiSettings: {
                provider: 'openai',
                apiKey: '',
                modelName: 'gpt-3.5-turbo',
                language: 'zh'
            },

            addDeck: (title, description) => set((state) => ({
                decks: [...state.decks, {
                    id: uuidv4(),
                    title,
                    description,
                    createdAt: Date.now(),
                    totalCards: 0
                }]
            })),

            addCard: (cardData) => set((state) => {
                const newCard: Card = {
                    ...cardData,
                    id: uuidv4(),
                    status: 'active',
                    interval: 0,
                    repetition: 0,
                    easeFactor: 2.5,
                    nextReviewDate: Date.now(),
                    createdAt: Date.now()
                };

                const deckIndex = state.decks.findIndex(d => d.id === cardData.deckId);
                let newDecks = state.decks;
                if (deckIndex >= 0) {
                    newDecks = [...state.decks];
                    newDecks[deckIndex] = { ...newDecks[deckIndex], totalCards: newDecks[deckIndex].totalCards + 1 };
                }

                return {
                    cards: [...state.cards, newCard],
                    decks: newDecks
                };
            }),

            updateCardStatus: (id, status) => set((state) => ({
                cards: state.cards.map(c => c.id === id ? { ...c, status } : c)
            })),

            saveReview: (cardId, srsResult) => set((state) => ({
                cards: state.cards.map(c => {
                    if (c.id !== cardId) return c;
                    return {
                        ...c,
                        interval: srsResult.interval,
                        repetition: srsResult.repetition,
                        easeFactor: srsResult.easeFactor,
                        nextReviewDate: Date.now() + (srsResult.interval * 24 * 60 * 60 * 1000)
                    };
                })
            })),

            getDeckCards: (deckId) => get().cards.filter(c => c.deckId === deckId),

            deleteDeck: (deckId) => set((state) => ({
                decks: state.decks.filter((d) => d.id !== deckId),
                cards: state.cards.filter((c) => c.deckId !== deckId)
            })),

            deleteCard: (cardId) => set((state) => {
                const card = state.cards.find(c => c.id === cardId);
                let newDecks = state.decks;

                if (card) {
                    const deckIndex = state.decks.findIndex(d => d.id === card.deckId);
                    if (deckIndex >= 0) {
                        newDecks = [...state.decks];
                        // Ensure totalCards doesn't go below 0
                        const newTotal = Math.max(0, newDecks[deckIndex].totalCards - 1);
                        newDecks[deckIndex] = { ...newDecks[deckIndex], totalCards: newTotal };
                    }
                }

                return {
                    cards: state.cards.filter((c) => c.id !== cardId),
                    decks: newDecks
                };
            }),

            updateAISettings: (settings) => set((state) => ({
                aiSettings: { ...state.aiSettings, ...settings }
            }))
        }),
        {
            name: 'knowledge-flash-storage',
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({
                decks: state.decks,
                cards: state.cards,
                aiSettings: state.aiSettings
            }),
        }
    )
);
