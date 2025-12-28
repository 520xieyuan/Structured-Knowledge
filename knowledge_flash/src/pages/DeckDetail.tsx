import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useStore } from '../store/useStore';
import { Layout } from '../components/layout/Layout';
import { ArrowLeft, Book, Trash2, Plus, Play, LayoutList, Network } from 'lucide-react';
import { cn } from '../lib/utils';
import { api } from '../lib/api';
import { Pagination } from '../components/common/Pagination';
import { OutlineTree } from '../components/outline/OutlineTree';
import { rebuildOutlineTree } from '../lib/tree-utils';
import type { OutlineNode } from '../types';

export default function DeckDetail() {
    const { t } = useTranslation();
    const { deckId } = useParams<{ deckId: string }>();
    const navigate = useNavigate();

    const deck = useStore((state) => state.activeDeck);
    const { items: cards, page, totalPages, total: totalCardsCount } = useStore((state) => state.currentDeckCardsData);

    const getDeckCards = useStore((state) => state.getDeckCards);
    const fetchDeck = useStore((state) => state.fetchDeck);

    // View State
    const [viewMode, setViewMode] = useState<'cards' | 'outline'>('outline');
    const [outline, setOutline] = useState<OutlineNode | null>(null);
    const [selectedNodeId, setSelectedNodeId] = useState<string | undefined>();
    // const [isLoadingOutline, setIsLoadingOutline] = useState(false); // Removed unused

    // Generation State
    const [generatingNodeId, setGeneratingNodeId] = useState<string | undefined>();
    const [generatedNodeIds, setGeneratedNodeIds] = useState<Set<string>>(new Set());

    useEffect(() => {
        if (deckId) {
            fetchDeck(deckId); // Fetch deck details (title, etc)
            getDeckCards(deckId, 1, 20, selectedNodeId); // Fetch cards (page 1)

            // Allow pre-fetching outline or fetch on demand
            api.getDeckOutline(deckId).then(nodes => {
                if (nodes.length > 0) {
                    setOutline(rebuildOutlineTree(nodes));
                }
            }).catch(console.error);
        }
    }, [deckId, fetchDeck, getDeckCards, selectedNodeId]); // selectedNodeId dependency triggers refetch

    const handlePageChange = (newPage: number) => {
        if (deckId) {
            getDeckCards(deckId, newPage, 20, selectedNodeId);
            // Scroll to top of cards
            window.scrollTo({ top: 300, behavior: 'smooth' });
        }
    };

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
                    <h2 className="text-xl font-bold text-gray-900">{t('deckDetail.deckNotFound')}</h2>
                    <Link to="/" className="text-indigo-600 hover:underline mt-2 inline-block">{t('deckDetail.goHome')}</Link>
                </div>
            </Layout>
        );
    }

    const handleDeleteDeck = () => {
        if (window.confirm(t('home.deleteConfirm', { title: deck.title }))) {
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
            aiSource: 'manual',
            outlineId: selectedNodeId // Auto-link to selected node if any
        });

        setNewFront('');
        setNewBack('');
        setIsAddModalOpen(false);
    };

    const handleGenerateCardsFromNode = async (node: OutlineNode) => {
        if (!deckId || !node.id) return;

        try {
            setGeneratingNodeId(node.id);
            await api.generateCardsFromOutline(node.id, deckId);

            setGeneratedNodeIds(prev => new Set(prev).add(node.id!));

            // Refetch cards to show new ones
            getDeckCards(deckId, 1, 20, selectedNodeId);

            // Update outline to reflect new card counts (optional, but good for persistence)
            api.getDeckOutline(deckId).then(nodes => {
                if (nodes.length > 0) {
                    setOutline(rebuildOutlineTree(nodes));
                }
            });

        } catch (error) {
            console.error('Failed to generate cards:', error);
            alert(t('deckDetail.failed'));
        } finally {
            setGeneratingNodeId(undefined);
        }
    };

    return (
        <Layout>
            <div className="space-y-6 animate-in fade-in duration-500 pb-20">
                {/* Header */}
                <header className="space-y-4">
                    <Link to="/" className="inline-flex items-center text-gray-400 hover:text-gray-600 transition-colors">
                        <ArrowLeft className="w-4 h-4 mr-1" /> {t('deckDetail.backToDecks')}
                    </Link>

                    <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                        <div>
                            <h1 className="text-3xl font-bold text-gray-900">{deck.title}</h1>
                            <p className="text-gray-500 mt-1">{deck.description}</p>
                            <div className="flex items-center gap-4 mt-3 text-sm text-gray-400">
                                <span className="flex items-center gap-1">
                                    <Book className="w-4 h-4" /> {deck.totalCards} {t('deckDetail.cards')}
                                </span>
                            </div>
                        </div>

                        <div className="flex items-center gap-2">
                            <button
                                onClick={handleDeleteDeck}
                                className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title={t('deckDetail.deleteDeck')}
                            >
                                <Trash2 className="w-5 h-5" />
                            </button>
                            <Link
                                to={`/deck/${deck.id}/study${selectedNodeId ? `?outlineId=${selectedNodeId}` : ''}`}
                                className={cn(
                                    "flex items-center gap-2 px-6 py-2.5 rounded-xl font-bold text-white shadow-lg transition-all",
                                    (cards.length > 0)
                                        ? "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-200"
                                        : "bg-gray-300 cursor-not-allowed shadow-none"
                                )}
                                onClick={(e) => cards.length === 0 && e.preventDefault()}
                            >
                                <Play className="w-4 h-4" />
                                {selectedNodeId ? t('deckDetail.studyScope') : t('deckDetail.studyNow')}
                            </Link>
                        </div>
                    </div>
                </header>

                <hr className="border-gray-100" />

                {/* View Switcher / Tabs */}
                <div className="flex items-center gap-1 bg-gray-100 p-1.5 rounded-xl w-fit mb-6">
                    {outline && (
                        <button
                            onClick={() => setViewMode('outline')}
                            className={cn(
                                "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all",
                                viewMode === 'outline'
                                    ? "bg-white text-indigo-600 shadow-sm"
                                    : "text-gray-500 hover:text-gray-700"
                            )}
                        >
                            <Network className="w-4 h-4" /> {t('deckDetail.outline')}
                        </button>
                    )}
                    <button
                        onClick={() => { setViewMode('cards'); setSelectedNodeId(undefined); }}
                        className={cn(
                            "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-bold transition-all",
                            viewMode === 'cards'
                                ? "bg-white text-gray-900 shadow-sm"
                                : "text-gray-500 hover:text-gray-700"
                        )}
                    >
                        <LayoutList className="w-4 h-4" /> {t('deckDetail.cardsList')}
                    </button>
                </div>

                {/* Content Area - Mutually Exclusive Views */}
                <div className="min-h-[500px]">
                    {viewMode === 'outline' && outline ? (
                        <div className="max-w-3xl mx-auto animate-in fade-in zoom-in-95 duration-200">
                            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
                                <h2 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                                    <Network className="w-5 h-5 text-indigo-600" />
                                    {t('deckDetail.knowledgeGraph')}
                                </h2>
                                <p className="text-gray-500 text-sm mb-6">
                                    {t('deckDetail.selectTopicHint')}
                                </p>
                                <OutlineTree
                                    outline={outline}
                                    onNodeSelect={(node) => {
                                        setSelectedNodeId(node.id);
                                        setViewMode('cards'); // Auto-switch to cards view
                                    }}
                                    selectedNodeId={selectedNodeId}
                                    onGenerateCards={handleGenerateCardsFromNode}
                                    generatingNodeId={generatingNodeId}
                                    generatedNodeIds={generatedNodeIds}
                                />
                            </div>
                        </div>
                    ) : (
                        <div className="animate-in fade-in slide-in-from-bottom-4 duration-300">
                            {/* Cards View Header */}
                            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                                <div className="flex items-center gap-3">
                                    <h2 className="text-2xl font-bold text-gray-900">
                                        {selectedNodeId ? t('deckDetail.scopedCards') : t('deckDetail.allCards')}
                                        <span className="ml-2 text-lg text-gray-400 font-medium">
                                            {totalCardsCount}
                                        </span>
                                    </h2>

                                    {selectedNodeId && (
                                        <button
                                            onClick={() => setSelectedNodeId(undefined)}
                                            className="px-3 py-1 text-xs font-bold text-indigo-600 bg-indigo-50 rounded-full hover:bg-indigo-100 transition-colors flex items-center gap-1"
                                        >
                                            <ArrowLeft className="w-3 h-3" /> {t('deckDetail.clearScope')}
                                        </button>
                                    )}
                                </div>

                                <button
                                    onClick={() => setIsAddModalOpen(true)}
                                    className="flex items-center gap-2 px-5 py-2.5 bg-gray-900 text-white font-bold rounded-xl hover:bg-gray-800 transition-all shadow-lg shadow-gray-200 active:scale-95"
                                >
                                    <Plus className="w-4 h-4" />
                                    {t('deckDetail.addCard')}
                                </button>
                            </div>

                            {/* Cards Grid */}
                            {cards.length === 0 ? (
                                <div className="text-center py-20 bg-white rounded-3xl border border-gray-100 shadow-sm">
                                    <div className="w-20 h-20 bg-gray-50 rounded-3xl flex items-center justify-center mx-auto mb-6">
                                        <Book className="w-10 h-10 text-gray-300" />
                                    </div>
                                    <h3 className="text-xl font-bold text-gray-900 mb-2">{t('deckDetail.noCards')}</h3>
                                    <p className="text-gray-500 max-w-sm mx-auto mb-8 leading-relaxed">
                                        {selectedNodeId
                                            ? t('deckDetail.noCardsHint.scoped')
                                            : t('deckDetail.noCardsHint.default')}
                                    </p>
                                    <button
                                        onClick={() => setIsAddModalOpen(true)}
                                        className="inline-flex items-center gap-2 px-8 py-4 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200"
                                    >
                                        <Plus className="w-5 h-5" /> {t('deckDetail.createFirstCard')}
                                    </button>
                                </div>
                            ) : (
                                <div className="grid grid-cols-1 gap-4 max-w-4xl mx-auto">
                                    {cards.map((card) => (
                                        <div key={card.id} className="group relative bg-white border border-gray-100 rounded-2xl p-6 hover:border-indigo-200 hover:shadow-xl hover:shadow-indigo-50/50 transition-all duration-300 flex flex-col">
                                            <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity z-10">
                                                <button
                                                    onClick={(e) => {
                                                        e.preventDefault();
                                                        if (window.confirm(t('deckDetail.deleteCardConfirm'))) deleteCard(card.id);
                                                    }}
                                                    className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-xl transition-colors"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>

                                            <div className="flex-1 space-y-6">
                                                <div>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-indigo-500"></span>
                                                        <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">{t('deckDetail.question')}</span>
                                                    </div>
                                                    <p className="text-lg font-bold text-gray-900 leading-snug">{card.front}</p>
                                                </div>

                                                <div className="w-full border-t border-dashed border-gray-100" />

                                                <div>
                                                    <div className="flex items-center gap-2 mb-2">
                                                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                                        <span className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest">{t('deckDetail.answer')}</span>
                                                    </div>
                                                    <p className="text-gray-600 leading-relaxed">{card.back}</p>
                                                </div>
                                            </div>

                                            <div className="mt-6 pt-4 border-t border-gray-50 flex justify-between items-center">
                                                <div className="flex items-center gap-2 px-2.5 py-1 bg-gray-50 rounded-lg">
                                                    <div className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                                                    <span className="text-xs font-bold text-gray-600">SRS: {card.easeFactor.toFixed(1)}x</span>
                                                </div>
                                                <span className="text-xs font-medium text-gray-400">
                                                    {new Date(card.nextReviewDate) < new Date() ? t('deckDetail.reviewNow') : new Date(card.nextReviewDate).toLocaleDateString()}
                                                </span>
                                            </div>
                                        </div>
                                    ))}

                                    <Pagination
                                        currentPage={page}
                                        totalPages={totalPages}
                                        onPageChange={handlePageChange}
                                    />
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Add Card Modal */}
            {
                isAddModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                        <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-gray-50/50">
                                <h3 className="font-bold text-lg">{t('deckDetail.addNewCard')}</h3>
                                <button
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="text-gray-400 hover:text-gray-600"
                                >
                                    ✕
                                </button>
                            </div>
                            <div className="p-6 space-y-4">
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">{t('deckDetail.frontQuestion')}</label>
                                    <textarea
                                        value={newFront}
                                        onChange={(e) => setNewFront(e.target.value)}
                                        className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none h-24"
                                        placeholder={t('deckDetail.frontPlaceholder')}
                                        autoFocus
                                    />
                                </div>
                                <div className="space-y-2">
                                    <label className="text-sm font-medium text-gray-700">{t('deckDetail.backAnswer')}</label>
                                    <textarea
                                        value={newBack}
                                        onChange={(e) => setNewBack(e.target.value)}
                                        className="w-full px-4 py-3 rounded-lg border border-gray-200 focus:ring-2 focus:ring-indigo-500 outline-none resize-none h-24"
                                        placeholder={t('deckDetail.backPlaceholder')}
                                    />
                                </div>
                            </div>
                            <div className="px-6 py-4 bg-gray-50 flex justify-end gap-3">
                                <button
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="px-4 py-2 font-medium text-gray-600 hover:bg-white rounded-lg transition-colors border border-transparent hover:border-gray-200"
                                >
                                    {t('deckDetail.cancel')}
                                </button>
                                <button
                                    onClick={handleAddCard}
                                    disabled={!newFront.trim() || !newBack.trim()}
                                    className="px-6 py-2 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:shadow-none"
                                >
                                    {t('deckDetail.addCard')}
                                </button>
                            </div>
                        </div>
                    </div>
                )
            }
        </Layout >
    );
}
