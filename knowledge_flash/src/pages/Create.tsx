import { useState } from 'react';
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

export default function Create() {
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
            alert('生成大纲失败，请重试');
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
                await addDeck(deckTitle, `AI 知识框架: ${topic}`);

                const latestDeck = useStore.getState().decks[useStore.getState().decks.length - 1];
                deckId = latestDeck?.id;
            }



            if (!deckId) {
                alert('创建卡组失败');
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
            alert('保存大纲失败');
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
            alert('生成卡片失败');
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
            alert('生成失败，请重试');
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
        await addDeck(deckTitle, `AI Generated: ${topic}`);

        const latestDeck = useStore.getState().decks[useStore.getState().decks.length - 1];
        const targetDeckId = latestDeck?.id;

        if (!targetDeckId) {
            alert('创建卡组失败');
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
                            <h2 className="text-2xl font-bold text-gray-900">你想学什么？</h2>
                            <p className="text-gray-500">输入一个主题，AI 将为你构建知识框架</p>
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
                                知识大纲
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
                                直接生成卡片
                            </button>
                        </div>

                        {/* Input */}
                        <div className="relative">
                            <input
                                type="text"
                                value={topic}
                                onChange={(e) => setTopic(e.target.value)}
                                placeholder={mode === 'outline' ? "例如：Python 编程基础、三国历史..." : "例如：React Hooks、光合作用..."}
                                className="w-full px-6 py-4 rounded-xl border-2 border-gray-200 focus:border-indigo-500 focus:ring-0 outline-none text-lg shadow-sm transition-all"
                                onKeyDown={(e) => e.key === 'Enter' && (mode === 'outline' ? handleGenerateOutline() : handleGenerateDirect())}
                            />
                            <button
                                onClick={mode === 'outline' ? handleGenerateOutline : handleGenerateDirect}
                                disabled={isGenerating || !topic.trim()}
                                className="absolute right-2 top-2 bottom-2 bg-indigo-600 text-white px-4 rounded-lg font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                            >
                                {isGenerating ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
                                {isGenerating ? '生成中...' : '生成'}
                            </button>
                        </div>

                        {/* Quick Topics */}
                        <div className="flex flex-wrap gap-2 justify-center text-xs text-gray-400">
                            <span>试试:</span>
                            <button onClick={() => setTopic("Python 编程基础")} className="bg-white border px-2 py-1 rounded-md hover:border-indigo-300 transition-colors">Python 编程基础</button>
                            <button onClick={() => setTopic("机器学习入门")} className="bg-white border px-2 py-1 rounded-md hover:border-indigo-300 transition-colors">机器学习入门</button>
                            <button onClick={() => setTopic("唐朝历史")} className="bg-white border px-2 py-1 rounded-md hover:border-indigo-300 transition-colors">唐朝历史</button>
                        </div>
                    </div>
                )}

                {/* Outline Preview Step */}
                {step === 'outline-preview' && outline && (
                    <div className="space-y-6 animate-in slide-in-from-right duration-300">
                        <header className="flex justify-between items-center">
                            <div>
                                <h2 className="font-bold text-xl">知识大纲预览</h2>
                                <p className="text-gray-500 text-sm">确认大纲后，点击各节点生成闪卡</p>
                            </div>
                            {!savedDeckId && (
                                <button
                                    onClick={handleSaveOutline}
                                    disabled={isGenerating}
                                    className="bg-indigo-600 text-white px-4 py-2 rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                                    保存大纲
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
                                    返回
                                </button>
                                <button
                                    onClick={() => navigate(`/deck/${savedDeckId}`)}
                                    className="flex-[2] py-3 px-4 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200"
                                >
                                    查看卡组
                                </button>
                            </div>
                        )}
                    </div>
                )}

                {/* Direct Cards Review Step */}
                {step === 'cards-review' && (
                    <div className="space-y-4 animate-in slide-in-from-right duration-300 pb-32">
                        <header className="flex justify-between items-center py-2">
                            <h2 className="font-bold text-lg">审核卡片</h2>
                            <span className="text-sm text-indigo-600 font-medium">{selectedIndices.size} 已选</span>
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
                                        <span className="text-xs font-bold text-gray-400 uppercase">正面</span>
                                        {isSelected ? <Check className="w-5 h-5 text-indigo-600" /> : <Plus className="w-5 h-5 text-gray-300" />}
                                    </div>
                                    <p className="font-medium text-gray-900 mb-4">{card.front}</p>
                                    <div className="w-full h-px bg-gray-200/50 mb-4" />
                                    <span className="text-xs font-bold text-gray-400 uppercase block mb-1">背面</span>
                                    <p className="text-gray-600 text-sm">{card.back}</p>
                                </div>
                            );
                        })}

                        <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t border-gray-100 flex gap-3 z-30">
                            <button
                                onClick={() => setStep('input')}
                                className="flex-1 py-3 px-4 rounded-xl border border-gray-200 font-medium text-gray-600 hover:bg-gray-50"
                            >
                                取消
                            </button>
                            <button
                                onClick={handleSaveDirect}
                                disabled={selectedIndices.size === 0}
                                className="flex-[2] py-3 px-4 rounded-xl bg-indigo-600 text-white font-bold hover:bg-indigo-700 shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:shadow-none flex items-center justify-center gap-2"
                            >
                                <Save className="w-5 h-5" />
                                创建卡组 ({selectedIndices.size})
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </Layout>
    );
}

// Helper: Rebuild outline tree from flat list
function rebuildOutlineTree(nodes: OutlineNode[]): OutlineNode {
    const nodeMap = new Map<string, OutlineNode>();
    let root: OutlineNode | null = null;

    // First pass: create map
    for (const node of nodes) {
        nodeMap.set(node.id!, { ...node, children: [] });
    }

    // Second pass: build tree
    for (const node of nodes) {
        const current = nodeMap.get(node.id!)!;
        if (node.parentId) {
            const parent = nodeMap.get(node.parentId);
            if (parent) {
                parent.children = parent.children || [];
                parent.children.push(current);
            }
        } else {
            root = current;
        }
    }

    return root || { title: 'Unknown', description: '' };
}
