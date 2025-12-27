export const SRS_RATINGS = {
    AGAIN: 1,
    HARD: 2,
    GOOD: 3,
    EASY: 4,
} as const;

export type Rating = typeof SRS_RATINGS[keyof typeof SRS_RATINGS];

interface SRSResult {
    interval: number;
    repetition: number;
    easeFactor: number;
}

export function calculateSRS(
    rating: Rating,
    previousRepetition: number,
    previousEaseFactor: number,
    previousInterval: number
): SRSResult {
    let interval: number;
    let repetition: number;
    let easeFactor: number;

    if (rating === SRS_RATINGS.AGAIN) {
        repetition = 0;
        interval = 1; // Review tomorrow (simplified)
        easeFactor = previousEaseFactor;
    } else {
        // SM-2 Algorithm
        const quality = rating + 1; // Map 2,3,4 to 3,4,5

        repetition = previousRepetition + 1;

        // Calculate new Ease Factor
        easeFactor = previousEaseFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
        if (easeFactor < 1.3) easeFactor = 1.3;

        // Calculate Interval
        if (repetition === 1) {
            interval = 1;
        } else if (repetition === 2) {
            interval = 6;
        } else {
            interval = Math.round(previousInterval * easeFactor);
        }
    }

    return { interval, repetition, easeFactor };
}
