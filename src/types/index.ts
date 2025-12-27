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
