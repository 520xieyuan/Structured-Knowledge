import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useStore } from '../store/useStore';
import { Layout } from '../components/layout/Layout';
import { ArrowLeft, Book, Trash2, Plus, Play } from 'lucide-react';
import { cn } from '../lib/utils';

export default function DeckDetail() {
    const { deckId } = useParams<{ deckId: string }>();
    const navigate = useNavigate();

    const deck = useStore((state) => state.decks.find(d => d.id === deckId));
    const allCards = useStore((state) => state.cards);
    const deckCards = allCards.filter(c => c.deckId === deckId);
    const getDeckCards = useStore((state) => state.getDeckCards);

    useEffect(() => {
        if (deckId) {
            getDeckCards(deckId);
        }
    }, [deckId, getDeckCards]);

    const deleteDeck = useStore((state) => state.deleteDeck);
    const deleteCard = useStore((state) => state.deleteCard);
    const addCard = useStore((state) => state.addCard);

    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [newFront, setNewFront] = useState('');
    const [newBack, setNewBack] = useState('');

    if (!deck) {
        return (
            <Layout>
                <div className="text-center py-12">
                    <h2 className="text-xl font-bold text-gray-900">Deck not found</h2>
                    <Link to="/" className="text-indigo-600 hover:underline mt-2 inline-block">Go Home</Link>
                </div>
            </Layout>
        );
    }

    const handleDeleteDeck = () => {
        if (window.confirm(`Delete "${deck.title}"? This cannot be undone.`)) {
            deleteDeck(deck.id);
            navigate('/');
        }
    };

    const handleAddCard = () => {
        if (!newFront.trim() || !newBack.trim()) return;

        addCard({
            deckId: deck.id,
            front: newFront,
            back: newBack,
            tags: [],
            aiSource: 'manual'
        });

        setNewFront('');
        setNewBack('');
        setIsAddModalOpen(false);
    };

    return (
        <Layout>
            <div className="space-y-6 animate-in fade-in duration-500 pb-20">
                {/* Header */}
                <header className="space-y-4">
                    <Link to="/" className="inline-flex items-center text-gray-400 hover:text-gray-600 transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-1" /> Back to Decks
                    </Link>

                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">{deck.title}</h1>
                            <p className="text-gray-500 mt-1">{deck.description}</p>
                            <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
                                <span className="flex items-center gap-1">
                                    <Book className="w-4 h-4" /> {deck.totalCards} Cards
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleDeleteDeck}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete Deck"
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                            <Link
                                to={`/deck/${deck.id}/study`}
                                className={cn(
                                    "flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-white shadow-lg transition-all",
                                    deckCards.length > 0
                                        ? "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
                                        : "bg-gray-300 cursor-not-allowed shadow-none"
                                )}
                                onClick={(e) => deckCards.length === 0 && e.preventDefault()}
                            >
                                <Play className="w-4 h-4" /> Study Now
                            </Link>
                        </div>
                    </div>
                </header>

                <hr className="border-gray-100" />

                {/* Cards List */}
                <section>
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-xl font-bold text-gray-800">Cards</h2>
                        <button
                            onClick={() => setIsAddModalOpen(true)}
                            className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 text-gray-700 font-medium rounded-lg hover:bg-gray-50 transition-colors shadow-sm"
                        >
                            <Plus className="w-4 h-4" /> Add Card
                        </button>
                    </div>

                    {deckCards.length === 0 ? (
                        <div className="text-center py-12 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                            <p className="text-gray-500">No cards yet. Add one manually or use AI generation.</p>
                            <button
                                onClick={() => setIsAddModalOpen(true)}
                                className="mt-4 text-indigo-600 font-medium hover:underline"
                            >
                                Create your first card
                            </button>
                        </div>
                    ) : (
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {deckCards.map((card) => (
                                <div key={card.id} className="group relative bg-white border border-gray-200 rounded-xl p-4 hover:shadow-md transition-all">
                                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                        <button
                                            onClick={() => {
                                                if (window.confirm('Delete this card?')) {
                                                    deleteCard(card.id);
                                                }
                                            }}
                                            className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>

                                    <div className="mb-3">
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Front</span>
                                        <p className="font-medium text-gray-900 line-clamp-3">{card.front}</p>
                                    </div>
                                    <div className="w-full h-px bg-gray-100 my-2" />
                                    <div>
                                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Back</span>
                                        <p className="text-sm text-gray-600 line-clamp-3">{card.back}</p>
                                    </div>

                                    <div className="mt-3 pt-2 border-t border-gray-50 flex justify-between items-center text-xs text-gray-400">
                                        <span>SRS: {card.easeFactor.toFixed(1)}x</span>
                                        <span>Next: {new Date(card.nextReviewDate).toLocaleDateString()}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Add Card Modal */}
            {isAddModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                            <h3 className="font-bold text-lg">Add New Card</h3>
                            <button
                                onClick={() => setIsAddModalOpen(false)}
                                className="text-gray-400 hover:text-gray-600"
                            >
                                ✕
                            </button>
                        </div>
                        <div className="p-6 space-y-4">
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Front (Question)</label>
                                <textarea
                                    value={newFront}
                                    onChange={(e) => setNewFront(e.target.value)}
                                    className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none h-24"
                                    placeholder="e.g. What is the powerhouse of the cell?"
                                    autoFocus
                                />
                            </div>
                            <div className="space-y-2">
                                <label className="text-sm font-medium text-gray-700">Back (Answer)</label>
                                <textarea
                                    value={newBack}
                                    onChange={(e) => setNewBack(e.target.value)}
                                    className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none h-24"
                                    placeholder="e.g. Mitochondria"
                                />
                            </div>
                        </div>
                        <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
                            <button
                                onClick={() => setIsAddModalOpen(false)}
                                className="px-4 py-2 font-medium text-gray-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-gray-200"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleAddCard}
                                disabled={!newFront.trim() || !newBack.trim()}
                                className="px-6 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:shadow-none"
                            >
                                Add Card
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </Layout>
    );
}
