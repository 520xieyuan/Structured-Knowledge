import { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { calculateSRS, type Rating } from '../lib/srs';
import { FlashcardView } from '../components/learn/FlashcardView';
import { SRSControls } from '../components/learn/SRSControls';
import { Layout } from '../components/layout/Layout';
import { ArrowLeft, CheckCircle } from 'lucide-react';

export default function Study() {
    const { deckId } = useParams<{ deckId: string }>();
    // Use state selector individually to avoid re-renders or type issues, though simple extraction is fine:
    const getDeckCards = useStore((state) => state.getDeckCards);
    const saveReview = useStore((state) => state.saveReview);

    // Get all cards for this deck
    const allCards = useMemo(() => {
        if (!deckId) return [];
        return getDeckCards(deckId);
    }, [deckId, getDeckCards]);

    // Filter due cards (nextReviewDate <= now) AND active status
    const dueCards = useMemo(() => {
        const now = Date.now();
        return allCards.filter(c => c.status === 'active' && c.nextReviewDate <= now);
    }, [allCards]);

    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [sessionStats, setSessionStats] = useState({ reviewed: 0 });

    const currentCard = dueCards[currentIndex];
    // Calculate Progress
    const progress = dueCards.length > 0
        ? Math.round(((currentIndex) / dueCards.length) * 100)
        : 100;

    const handleRate = (rating: Rating) => {
        if (!currentCard) return;

        // Calculate new SRS data
        const result = calculateSRS(
            rating,
            currentCard.repetition,
            currentCard.easeFactor,
            currentCard.interval
        );

        // Save to store
        saveReview(currentCard.id, result);
        setSessionStats(prev => ({ reviewed: prev.reviewed + 1 }));

        // Move to next card
        // In this MVP, we just move linear through the filtered list.
        // Since saveReview updates nextReviewDate in the store, if we re-filtered dueCards strictly, 
        // the card would disappear. 
        // But since dueCards is memoized on [allCards], and updateStore updates 'cards' which updates 'getDeckCards' result...
        // Actually, 'allCards' will change identity on store update.
        // 'dueCards' will re-calc and the current card will likely disappear from the list (nextReviewDate > now).
        // So currentIndex might point to the *next* card automatically if the array shrinks from the start?
        // Let's rely on currentIndex reset:

        // Actually, simpler logic:
        // If the card is updated, it is no longer "due". 
        // We should probably just keep a local queue or handle the index carefully.
        // For MVP: Let's just increment "reviewed" count and rely on the UI re-rendering the next available card at index 0?
        // If dueCards changes (shrinks), index 0 is now the next card.

        setIsFlipped(false);
        // setCurrentIndex(prev => prev + 1); // <--- Don't increment if the list shrinks!
    };

    // Correct logic for list-shrinking behavior:
    // When card is reviewed, it leaves 'dueCards'. So next card shifts to index 0.
    // So we don't need to increment currentIndex if we always look at dueCards[0].
    // However, for animation/flow, usually we want to keep it stable.
    // Let's try the simple approach: Always view dueCards[0].

    const activeCard = dueCards[0];

    if (!deckId) return <Layout><div>Deck not found</div></Layout>;

    // Completion State
    if (!activeCard) {
        return (
            <Layout>
                <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-4">
                        <CheckCircle className="w-10 h-10" />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900">Session Complete!</h2>
                    <p className="text-gray-500 max-w-xs mx-auto">
                        You've reviewed {sessionStats.reviewed} cards today. Keep up the momentum!
                    </p>
                    <Link
                        to="/"
                        className="inline-flex items-center justify-center px-8 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                    >
                        Back to Decks
                    </Link>
                </div>
            </Layout>
        );
    }

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Study Header */}
            <header className="px-6 py-4 flex items-center justify-between sticky top-0 bg-gray-50/80 backdrop-blur-sm z-10">
                <Link to="/" className="p-2 -ml-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-white transition-all">
                    <ArrowLeft className="w-6 h-6" />
                </Link>
                <div className="flex flex-col items-center">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">Studying</span>
                    {/* Progress bar is tricky with dynamic list, using reviewed count instead */}
                    <span className="text-xs font-medium text-indigo-600 mt-1">{sessionStats.reviewed} reviewed</span>
                </div>
                <div className="w-8" />
            </header>

            {/* Main Card Area */}
            <main className="flex-1 max-w-md mx-auto w-full p-6 flex flex-col justify-center">
                <FlashcardView
                    front={activeCard.front}
                    back={activeCard.back}
                    isFlipped={isFlipped}
                    onFlip={() => setIsFlipped(!isFlipped)}
                />

                {/* Controls Layout */}
                <div className={`transition-opacity duration-300 ${isFlipped ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                    <SRSControls onRate={handleRate} disabled={!isFlipped} />
                </div>

                {!isFlipped && (
                    <div className="text-center mt-8 text-gray-400 text-sm animate-pulse">
                        Tap card to see answer
                    </div>
                )}
            </main>
        </div>
    );
}
