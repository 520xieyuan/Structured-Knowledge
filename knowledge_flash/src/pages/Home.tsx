import { useTranslation } from 'react-i18next';
import { useStore } from '../store/useStore';
import { Layout } from '../components/layout/Layout';
import { Pagination } from '../components/common/Pagination';
import { ArrowRight, Book, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';

import { useEffect } from 'react';

export default function Home() {
    const { t } = useTranslation();
    const { items: decks, page, totalPages } = useStore((state) => state.decksData);
    const deleteDeck = useStore((state) => state.deleteDeck);
    const isLoading = useStore((state) => state.isLoading);
    const fetchDecks = useStore((state) => state.fetchDecks);

    useEffect(() => {
        // Fetch page 1 on mount if empty? Or always refresh?
        // Let's rely on store state if present, or fetch if empty.
        // Actually, always fetching ensures freshness.
        fetchDecks(1);
    }, [fetchDecks]);

    const handlePageChange = (newPage: number) => {
        fetchDecks(newPage);
    };

    if (isLoading && decks.length === 0) {
        return (
            <Layout>
                <div className="flex justify-center items-center h-64">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
                </div>
            </Layout>
        );
    }

    return (
        <Layout>
            <div className="space-y-6">
                <section>
                    <h2 className="text-2xl font-bold text-gray-800 mb-4">{t('home.title')}</h2>
                    <div className="space-y-3">
                        {decks.map((deck) => (
                            <Link
                                key={deck.id}
                                to={`/deck/${deck.id}`}
                                className="block group relative bg-white p-5 rounded-xl border border-gray-200 shadow-sm hover:shadow-md transition-all active:scale-[0.98]"
                            >
                                <div className="flex justify-between items-start">
                                    <div>
                                        <h3 className="font-bold text-lg text-gray-900 group-hover:text-indigo-600 transition-colors">
                                            {deck.title}
                                        </h3>
                                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                                            {deck.description}
                                        </p>
                                    </div>
                                    <div className="bg-indigo-50 p-2 rounded-lg text-indigo-600">
                                        <Book className="w-5 h-5" />
                                    </div>
                                </div>

                                <div className="mt-4 flex items-center justify-between text-xs font-medium text-gray-400 uppercase tracking-wider">
                                    <span>{deck.totalCards || 0} {t('home.cards')}</span>
                                    <div className="flex items-center gap-4">
                                        <button
                                            onClick={(e) => {
                                                e.preventDefault();
                                                e.stopPropagation();
                                                if (window.confirm(t('home.deleteConfirm', { title: deck.title }))) {
                                                    deleteDeck(deck.id);
                                                }
                                            }}
                                            className="p-2 -m-2 text-gray-400 hover:text-red-500 transition-colors z-20"
                                            title={t('home.deleteDeck')}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                        <span className="flex items-center gap-1 group-hover:translate-x-1 transition-transform text-indigo-600 opacity-0 group-hover:opacity-100">
                                            {t('home.viewDeck')} <ArrowRight className="w-3 h-3" />
                                        </span>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>
                </section>

                {decks.length === 0 && !isLoading && (
                    <div className="text-center py-12 px-4 rounded-xl border-2 border-dashed border-gray-200">
                        <div className="bg-gray-50 w-16 h-16 mx-auto rounded-full flex items-center justify-center mb-4">
                            <Book className="w-8 h-8 text-gray-400" />
                        </div>
                        <h3 className="text-lg font-medium text-gray-900">{t('home.emptyTitle')}</h3>
                        <p className="text-sm text-gray-500 mt-1">
                            {t('home.emptyDesc')}
                        </p>
                    </div>
                )}

                <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    onPageChange={handlePageChange}
                />
            </div>
        </Layout>
    );
}
