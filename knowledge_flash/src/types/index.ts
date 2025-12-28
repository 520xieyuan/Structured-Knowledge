export interface Card {
    id: string;
    deckId: string;
    front: string;
    back: string;
    status: 'draft' | 'active' | 'suspended';
    tags: string[];
    outlineId?: string; // Link to knowledge outline node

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

export interface GeneratedCard {
    front: string;
    back: string;
    tags: string[];
}

// Knowledge Outline - Tree structure
export interface OutlineNode {
    id?: string;
    parentId?: string | null;
    title: string;
    description: string;
    level?: number;
    order?: number;
    cardCount?: number;
    children?: OutlineNode[];
}

// Learning Statistics
export interface LearningStats {
    todayReviewed: number;
    weeklyReviewed: number;
    streak: number;
    masteryRate: number;  // 0-100%
    totalCards: number;
    dueToday: number;
}

// Pagination
export interface PaginatedResponse<T> {
    items: T[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}
