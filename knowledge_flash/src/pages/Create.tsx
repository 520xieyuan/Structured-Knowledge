import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Layout } from '../components/layout/Layout';
import { api } from '../lib/api';
import type { GeneratedCard, OutlineNode } from '../types';
import { useStore } from '../store/useStore';
import { useNavigate } from 'react-router-dom';
import { Sparkles, Save, Check, Plus, Loader2, Network, FileStack } from 'lucide-react';
import { cn } from '../lib/utils';
import { OutlineTree } from '../components/outline/OutlineTree';

type CreateMode = 'outline' | 'direct';
type Step = 'input' | 'outline-preview' | 'cards-review';

import { rebuildOutlineTree } from '../lib/tree-utils';

export default function Create() {
    const { t } = useTranslation();
    const navigate = useNavigate();
    const addDeck = useStore((state) => state.addDeck);
    const addCard = useStore((state) => state.addCard);

    // Mode selection
    const [mode, setMode] = useState<CreateMode>('outline');

    // Input state
    const [topic, setTopic] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    // Outline state
    const [outline, setOutline] = useState<OutlineNode | null>(null);
    const [savedDeckId, setSavedDeckId] = useState<string | null>(null);
    const [generatingNodeId, setGeneratingNodeId] = useState<string | undefined>();
    const [generatedNodeIds, setGeneratedNodeIds] = useState<Set<string>>(new Set());

    // Direct cards state (legacy mode)
    const [drafts, setDrafts] = useState<GeneratedCard[]>([]);
    const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());

    const [step, setStep] = useState<Step>('input');

    // Generate outline
    const handleGenerateOutline = async () => {
        if (!topic.trim()) return;
        setIsGenerating(true);
        try {
            const result = await api.generateOutline(topic);
            setOutline(result);
            setStep('outline-preview');
        } catch (e) {
            console.error(e);
            alert(t('create.error.generateOutline'));
        } finally {
            setIsGenerating(false);
        }
    };

    // Save outline and create deck
    const handleSaveOutline = async () => {
        if (!outline) return;
        setIsGenerating(true);
        try {
            // Create deck first (if not already saved)
            let deckId = savedDeckId;
            if (!deckId) {
                const deckTitle = topic.length > 20 ? topic.substring(0, 20) + "..." : topic;
                const newDeck = await addDeck(deckTitle, `AI 知识框架: ${topic}`);
                deckId = newDeck?.id || null;
            }



            if (!deckId) {
                alert(t('create.error.createDeck'));
                return;
            }

            // Save outline to backend
            await api.saveOutline(deckId, outline);
            setSavedDeckId(deckId);

            // Reload deck outline to get IDs
            const savedOutlines = await api.getDeckOutline(deckId);

            // Rebuild outline with IDs
            if (savedOutlines.length > 0) {
                const outlineWithIds = rebuildOutlineTree(savedOutlines);
                setOutline(outlineWithIds);
            }
        } catch (e) {
            console.error(e);
            alert(t('create.error.saveOutline'));
        } finally {
            setIsGenerating(false);
        }
    };

    // Generate cards from a specific outline node
    const handleGenerateCardsFromNode = async (node: OutlineNode) => {
        if (!node.id || !savedDeckId) return;
        setGeneratingNodeId(node.id);
        try {
            await api.generateCardsFromOutline(node.id, savedDeckId);
            setGeneratedNodeIds(prev => new Set([...prev, node.id!]));
        } catch (e) {
            console.error(e);
            alert(t('create.error.generateCards'));
        } finally {
            setGeneratingNodeId(undefined);
        }
    };

    // Direct mode: generate cards
    const handleGenerateDirect = async () => {
        if (!topic.trim()) return;
        setIsGenerating(true);
        try {
            const cards = await api.generateCards(topic);
            setDrafts(cards);
            setSelectedIndices(new Set(cards.map((_, i) => i)));
            setStep('cards-review');
        } catch (e) {
            console.error(e);
            alert(t('create.error.generateOutline'));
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

    const handleSaveDirect = async () => {
        const deckTitle = topic.length > 20 ? topic.substring(0, 20) + "..." : topic;
        const newDeck = await addDeck(deckTitle, `AI Generated: ${topic}`);
        const targetDeckId = newDeck?.id;

        if (!targetDeckId) {
            alert(t('create.error.createDeck'));
            return;
        }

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
        navigate(`/deck/${targetDeckId}`);
    };

    return (
        <Layout>
            <div className="max-w-2xl mx-auto">
                {/* Input Step */}
                {step === 'input' && (
                    <div className="space-y-8 animate-in fade-in duration-500">
                        {/* Header */}
                        <div className="text-center space-y-2">
                            <div className="w-16 h-16 bg-gradient-to-tr from-indigo-500 to-purple-500 rounded-2xl mx-auto flex items-center justify-center shadow-xl shadow-indigo-200">
                                <Sparkles className="w-8 h-8 text-white" />
                            </div>
                            <h2 className="text-2xl font-bold text-gray-900">{t('create.header')}</h2>
                            <p className="text-gray-500">{t('create.subheader')}</p>
                        </div>

                        {/* Mode Selector */}
                        <div className="flex gap-2 p-1 bg-gray-100 rounded-xl">
                            <button
                                onClick={() => setMode('outline')}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium text-sm transition-all",
                                    mode === 'outline'
                                        ? "bg-white text-indigo-600 shadow-sm"
                                        : "text-gray-500 hover:text-gray-700"
                                )}
                            >
                                <Network className="w-4 h-4" />
                                {t('create.modeOutline')}
                            </button>
                            <button
                                onClick={() => setMode('direct')}
                                className={cn(
                                    "flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg font-medium text-sm transition-all",
                                    mode === 'direct'
                                        ? "bg-white text-indigo-600 shadow-sm"
                                        : "text-gray-500 hover:text-gray-700"
                                )}
                            >
                                <FileStack className="w-4 h-4" />
                                {t('create.modeDirect')}
                            </button>
                        </div>

                        {/* Input */}
                        <div className="relative">
                            <input
                                type="text"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder={mode === 'outline' ? t('create.placeholder.outline') : t('create.placeholder.direct')}
                                className="w-full px-6 py-4 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-0 outline-none text-lg shadow-sm transition-all"
                                onKeyDown={(e) => e.key === 'Enter' && (mode === 'outline' ? handleGenerateOutline() : handleGenerateDirect())}
                            />
                            <button
                                onClick={mode === 'outline' ? handleGenerateOutline : handleGenerateDirect}
                                disabled={isGenerating || !topic.trim()}
                                className="absolute right-2 top-2 bottom-2 bg-indigo-600 text-white px-4 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                            >
                                {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                                {isGenerating ? t('create.generating') : t('create.generate')}
                            </button>
                        </div>

                        {/* Quick Topics */}
                        <div className="flex flex-wrap gap-2 justify-center text-xs text-gray-400">
                            <span>{t('create.tryTopics')}</span>
                            <button onClick={() => setTopic("Python Basics")} className="bg-white border px-2 py-1 rounded-md hover:border-indigo-300 transition-colors">Python Basics</button>
                            <button onClick={() => setTopic("Intro to Machine Learning")} className="bg-white border px-2 py-1 rounded-md hover:border-indigo-300 transition-colors">Intro to Machine Learning</button>
                            <button onClick={() => setTopic("History of Tang Dynasty")} className="bg-white border px-2 py-1 rounded-md hover:border-indigo-300 transition-colors">History of Tang Dynasty</button>
                        </div>
                    </div>
                )}

                {/* Outline Preview Step */}
                {step === 'outline-preview' && outline && (
                    <div className="space-y-6 animate-in slide-in-from-right duration-300">
                        <header className="flex justify-between items-center">
                            <div>
                                <h2 className="font-bold text-xl">{t('create.outlinePreview')}</h2>
                                <p className="text-gray-500 text-sm">{t('create.outlineHint')}</p>
                            </div>
                            {!savedDeckId && (
                                <button
                                    onClick={handleSaveOutline}
                                    disabled={isGenerating}
                                    className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    {t('create.saveOutline')}
                                </button>
                            )}
                        </header>

                        <OutlineTree
                            outline={outline}
                            onGenerateCards={handleGenerateCardsFromNode}
                            generatingNodeId={generatingNodeId}
                            generatedNodeIds={generatedNodeIds}
                        />

                        {savedDeckId && (
                            <div className="flex gap-3">
                                <button
                                    onClick={() => setStep('input')}
                                    className="flex-1 py-3 px-4 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50"
                                >
                                    {t('create.goBack')}
                                </button>
                                <button
                                    onClick={() => navigate(`/deck/${savedDeckId}`)}
                                    className="flex-[2] py-3 px-4 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200"
                                >
                                    {t('create.viewDeck')}
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Direct Cards Review Step */}
                {step === 'cards-review' && (
                    <div className="space-y-4 animate-in slide-in-from-right duration-300 pb-32">
                        <header className="flex justify-between items-center py-2">
                            <h2 className="font-bold text-lg">{t('create.reviewCards')}</h2>
                            <span className="text-sm text-indigo-600 font-medium">{selectedIndices.size} {t('create.selected')}</span>
                        </header>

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
                                        <span className="text-xs font-bold text-gray-400 uppercase">{t('create.front')}</span>
                                        {isSelected ? <Check className="w-5 h-5 text-indigo-600" /> : <Plus className="w-5 h-5 text-gray-300" />}
                                    </div>
                                    <p className="font-medium text-gray-900 mb-4">{card.front}</p>
                                    <div className="w-full h-px bg-gray-200/50 mb-4" />
                                    <span className="text-xs font-bold text-gray-400 uppercase block mb-1">{t('create.back')}</span>
                                    <p className="text-gray-600 text-sm">{card.back}</p>
                                </div>
                            );
                        })}

                        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 flex gap-3 z-30">
                            <button
                                onClick={() => setStep('input')}
                                className="flex-1 py-3 px-4 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50"
                            >
                                {t('create.cancel')}
                            </button>
                            <button
                                onClick={handleSaveDirect}
                                disabled={selectedIndices.size === 0}
                                className="flex-[2] py-3 px-4 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                            >
                                <Save className="w-5 h-5" />
                                {t('create.createDeck')} ({selectedIndices.size})
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}


