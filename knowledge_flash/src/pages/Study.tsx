import { useState, useMemo, useEffect } from 'react';
import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store/useStore';
import { calculateSRS, type Rating } from '../lib/srs';
import { FlashcardView } from '../components/learn/FlashcardView';
import { SRSControls } from '../components/learn/SRSControls';
import { Layout } from '../components/layout/Layout';
import { ArrowLeft, CheckCircle } from 'lucide-react';
import { api } from '../lib/api';
import type { Card } from '../types';

export default function Study() {
    const { t } = useTranslation();
    const { deckId } = useParams<{ deckId: string }>();
    const [searchParams] = useSearchParams();
    const outlineId = searchParams.get('outlineId');

    // Subscribe to cards to trigger re-render on review
    const saveReview = useStore((state) => state.saveReview);

    // Local state for scoped cards because the store 'cards' might be too broad or we want fresh fetch
    const [studyCards, setStudyCards] = useState<Card[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!deckId) return;
        setIsLoading(true);
        // Fetch cards specifically for this session
        // If outlineId is present, the API will filter them
        // Use a large limit for study session (e.g. 100)
        api.getStudyCards(deckId, 100, outlineId || undefined)
            .then(cards => {
                setStudyCards(cards);
            })
            .catch(console.error)
            .finally(() => setIsLoading(false));
    }, [deckId, outlineId]);


    // Filter due cards (nextReviewDate <= now) AND active status
    // For Scoped Study, we might want to relax "due" constraints if the user forced study?
    // But usually study is for review. Let's keep due check for now.
    // If user wants to "Preview", that's a different mode.
    // Assuming standard SRS study.
    const dueCards = useMemo(() => {
        const now = Date.now();
        return studyCards.filter(c => c.status === 'active' && c.nextReviewDate <= now);
    }, [studyCards]);


    const [isFlipped, setIsFlipped] = useState(false);
    const [sessionStats, setSessionStats] = useState({ reviewed: 0 });

    // Use dueCards[0] since the list shrinks as cards are reviewed
    const currentCard = dueCards[0];

    const handleRate = async (rating: Rating) => {
        if (!currentCard) return;

        // Calculate new SRS data
        const result = calculateSRS(
            rating,
            currentCard.repetition,
            currentCard.easeFactor,
            currentCard.interval
        );

        // Calculate nextReviewDate (interval is in days)
        const nextReviewDate = Date.now() + (result.interval * 24 * 60 * 60 * 1000);

        // Save to store (global state)
        saveReview(currentCard.id, result);

        // Record review for statistics (fire and forget)
        api.recordReview(currentCard.id, rating).catch(console.error);

        setSessionStats(prev => ({ reviewed: prev.reviewed + 1 }));

        // Reset flip state
        setIsFlipped(false);

        // Update local state - with key prop on FlashcardView, component remounts cleanly
        setStudyCards(prev => prev.map(c =>
            c.id === currentCard.id
                ? { ...c, ...result, nextReviewDate }
                : c
        ));
    };

    if (!deckId) return <Layout><div>{t('study.deckNotFound')}</div></Layout>;

    if (isLoading) {
        return (
            <Layout>
                <div className="flex items-center justify-center h-[50vh]">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            </Layout>
        )
    }

    // Completion State
    if (!currentCard) {
        const scopeText = outlineId ? t('study.scopeInSection') : t('study.scopeToday');
        return (
            <Layout>
                <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                    <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center text-green-600 mb-4">
                        <CheckCircle className="w-10 h-10" />
                    </div>
                    <h2 className="text-3xl font-bold text-gray-900">{t('study.sessionComplete')}</h2>
                    <p className="text-gray-500 max-w-xs mx-auto">
                        {t('study.sessionCompleteDesc', { count: sessionStats.reviewed, scope: scopeText })}
                    </p>
                    <Link
                        to={`/deck/${deckId}`}
                        className="inline-flex items-center justify-center px-8 py-3 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-200"
                    >
                        {t('study.backToDeck')}
                    </Link>
                </div>
            </Layout>
        );
    }

    // Only first card
    const activeCard = currentCard;

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col">
            {/* Study Header */}
            <header className="px-6 py-4 flex items-center justify-between sticky top-0 bg-gray-50/80 backdrop-blur-sm z-10">
                <Link to={`/deck/${deckId}`} className="p-2 -ml-2 text-gray-400 hover:text-gray-600 rounded-full hover:bg-white transition-all">
                    <ArrowLeft className="w-6 h-6" />
                </Link>
                <div className="flex flex-col items-center">
                    <span className="text-xs font-semibold text-gray-400 uppercase tracking-widest">{t('study.studying')}</span>
                    {/* Progress bar is tricky with dynamic list, using reviewed count instead */}
                    <span className="text-xs font-medium text-indigo-600 mt-1">{sessionStats.reviewed} {t('study.reviewed')}</span>
                </div>
                <div className="w-8" />
            </header>

            {/* Main Card Area */}
            <main className="flex-1 max-w-md mx-auto w-full p-6 flex flex-col justify-center">
                <FlashcardView
                    key={activeCard.id}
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
                        {t('study.tapToFlip')}
                    </div>
                )}
            </main>
        </div>
    );
}
