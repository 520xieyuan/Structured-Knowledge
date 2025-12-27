import { useState } from 'react';
import { Layout } from '../components/layout/Layout';
import { generateCards } from '../lib/ai';
import type { GeneratedCard } from '../types';
import { useStore } from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Save, Check, Plus, Loader2 } from 'lucide-react';
import { cn } from '../lib/utils';

export default function Create() {
    const navigate = useNavigate();
    const addDeck = useStore((state) => state.addDeck);
    const addCard = useStore((state) => state.addCard);

    const [topic, setTopic] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [drafts, setDrafts] = useState<GeneratedCard[]>([]);
    const [step, setStep] = useState<'input' | 'review'>('input');

    // Selection state for reviews
    const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());

    const handleGenerate = async () => {
        if (!topic.trim()) return;
        setIsGenerating(true);
        try {
            const cards = await generateCards(topic);
            setDrafts(cards);
            // Select all by default
            setSelectedIndices(new Set(cards.map((_, i) => i)));
            setStep('review');
        } catch (e) {
            console.error(e);
            alert('Failed to generate. Try again.');
        } finally {
            setIsGenerating(false);
        }
    };

    const toggleSelection = (index: number) => {
        const next = new Set(selectedIndices);
        if (next.has(index)) next.delete(index);
        else next.add(index);
        setSelectedIndices(next);
    };

    const handleSaveToDeck = async () => {
        // 1. Create a new deck for this topic
        const deckTitle = topic.length > 20 ? topic.substring(0, 20) + "..." : topic;

        // Auto-create deck and wait for it to complete
        await addDeck(deckTitle, `AI Generated for: ${topic}`);

        // Get the newly created deck (last one in the list after async operation)
        const latestDeck = useStore.getState().decks[useStore.getState().decks.length - 1];
        const targetDeckId = latestDeck?.id;

        if (!targetDeckId) {
            alert('Failed to create deck. Please try again.');
            return;
        }

        // 2. Add selected cards (sequentially to avoid race conditions)
        const selectedCards = drafts.filter((_, i) => selectedIndices.has(i));

        for (const card of selectedCards) {
            await addCard({
                deckId: targetDeckId,
                front: card.front,
                back: card.back,
                tags: card.tags,
                aiSource: 'AI-Generator',
            });
        }

        // 3. Navigate
        navigate(`/deck/${targetDeckId}`);
    };

    return (
        <Layout>
            <div className="max-w-md mx-auto h-full flex flex-col">
                {step === 'input' && (
                    <div className="flex-1 flex flex-col justify-center space-y-8 animate-in fade-in duration-500">
                        <div className="text-center space-y-2">
                            <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-2xl mx-auto flex items-center justify-center shadow-xl shadow-indigo-200">
                                <Sparkles className="w-8 h-8 text-white" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900">What do you want to learn?</h2>
                            <p className="text-gray-500">Enter a topic, and AI will build a deck for you.</p>
                        </div>

                        <div className="relative">
                            <input
                                type="text"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder="e.g., Photosynthesis, Roman Empire, React Hooks..."
                                className="w-full px-6 py-4 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-0 outline-none text-lg shadow-sm transition-all"
                                onKeyDown={(e) => e.key === 'Enter' && handleGenerate()}
                            />
                            <button
                                onClick={handleGenerate}
                                disabled={isGenerating || !topic.trim()}
                                className="absolute right-2 top-2 bottom-2 bg-indigo-600 text-white px-4 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowUpIcon />}
                            </button>
                        </div>

                        <div className="flex flex-wrap gap-2 justify-center text-xs text-gray-400">
                            <span>Try:</span>
                            <button onClick={() => setTopic("History of Rome")} className="bg-white border px-2 py-1 rounded-md hover:border-indigo-300 transition-colors">History of Rome</button>
                            <button onClick={() => setTopic("React Hooks")} className="bg-white border px-2 py-1 rounded-md hover:border-indigo-300 transition-colors">React Hooks</button>
                        </div>
                    </div>
                )}

                {step === 'review' && (
                    <div className="flex flex-col h-full animate-in slide-in-from-right duration-300">
                        <header className="py-4 flex justify-between items-center">
                            <h2 className="font-bold text-lg">Review Drafts</h2>
                            <span className="text-sm text-indigo-600 font-medium">{selectedIndices.size} selected</span>
                        </header>

                        <div className="flex-1 overflow-y-auto space-y-4 pb-32">
                            {drafts.map((card, idx) => {
                                const isSelected = selectedIndices.has(idx);
                                return (
                                    <div
                                        key={idx}
                                        onClick={() => toggleSelection(idx)}
                                        className={cn(
                                            "p-5 rounded-xl border-2 cursor-pointer transition-all duration-200 relative",
                                            isSelected
                                                ? "border-indigo-500 bg-indigo-50/50"
                                                : "border-gray-100 bg-white hover:border-gray-300"
                                        )}
                                    >
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="text-xs font-bold text-gray-400 uppercase">Front</span>
                                            {isSelected ? <Check className="w-5 h-5 text-indigo-600" /> : <Plus className="w-5 h-5 text-gray-300" />}
                                        </div>
                                        <p className="font-medium text-gray-900 mb-4">{card.front}</p>

                                        <div className="w-full h-px bg-gray-200/50 mb-4" />

                                        <span className="text-xs font-bold text-gray-400 uppercase block mb-1">Back</span>
                                        <p className="text-gray-600 text-sm">{card.back}</p>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 flex gap-3 z-30">
                            <button
                                onClick={() => setStep('input')}
                                className="flex-1 py-3 px-4 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveToDeck}
                                disabled={selectedIndices.size === 0}
                                className="flex-[2] py-3 px-4 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                            >
                                <Save className="w-5 h-5" />
                                Create Deck ({selectedIndices.size})
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}

function ArrowUpIcon() {
    return (
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="m5 12 7-7 7 7" />
            <path d="M12 19V5" />
        </svg>
    );
}
