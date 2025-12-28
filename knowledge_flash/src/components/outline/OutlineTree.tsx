import { useState } from 'react';
import { ChevronRight, ChevronDown, Sparkles, Loader2, CheckCircle2 } from 'lucide-react';
import type { OutlineNode } from '../../types';

interface OutlineTreeProps {
    outline: OutlineNode;
    onGenerateCards: (node: OutlineNode) => Promise<void>;
    generatingNodeId?: string;
    generatedNodeIds?: Set<string>;
}

export function OutlineTree({
    outline,
    onGenerateCards,
    generatingNodeId,
    generatedNodeIds = new Set()
}: OutlineTreeProps) {
    return (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gradient-to-r from-indigo-50 to-purple-50">
                <h3 className="font-semibold text-gray-900">{outline.title}</h3>
                {outline.description && (
                    <p className="text-sm text-gray-500 mt-1">{outline.description}</p>
                )}
            </div>
            <div className="p-2">
                {outline.children?.map((child, index) => (
                    <OutlineNodeItem
                        key={index}
                        node={child}
                        level={1}
                        onGenerateCards={onGenerateCards}
                        generatingNodeId={generatingNodeId}
                        generatedNodeIds={generatedNodeIds}
                    />
                ))}
            </div>
        </div>
    );
}

interface OutlineNodeItemProps {
    node: OutlineNode;
    level: number;
    onGenerateCards: (node: OutlineNode) => Promise<void>;
    generatingNodeId?: string;
    generatedNodeIds: Set<string>;
}

function OutlineNodeItem({
    node,
    level,
    onGenerateCards,
    generatingNodeId,
    generatedNodeIds
}: OutlineNodeItemProps) {
    const [isExpanded, setIsExpanded] = useState(true);
    const hasChildren = node.children && node.children.length > 0;
    const isGenerating = generatingNodeId === node.id;
    const isGenerated = node.id ? generatedNodeIds.has(node.id) : false;

    const handleGenerate = async (e: React.MouseEvent) => {
        e.stopPropagation();
        await onGenerateCards(node);
    };

    return (
        <div className="select-none">
            <div
                className={`
                    flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer
                    hover:bg-gray-50 transition-colors group
                    ${level === 1 ? 'ml-0' : 'ml-4'}
                `}
                onClick={() => hasChildren && setIsExpanded(!isExpanded)}
            >
                {/* Expand/Collapse Icon */}
                <span className="w-5 h-5 flex items-center justify-center text-gray-400">
                    {hasChildren ? (
                        isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
                    ) : (
                        <span className="w-2 h-2 rounded-full bg-indigo-300" />
                    )}
                </span>

                {/* Node Content */}
                <div className="flex-1 min-w-0">
                    <div className="font-medium text-gray-800 text-sm truncate">
                        {node.title}
                    </div>
                    {node.description && (
                        <div className="text-xs text-gray-400 truncate">
                            {node.description}
                        </div>
                    )}
                </div>

                {/* Card Count Badge */}
                {node.cardCount !== undefined && node.cardCount > 0 && (
                    <span className="px-2 py-0.5 text-xs font-medium bg-indigo-100 text-indigo-600 rounded-full">
                        {node.cardCount} 张
                    </span>
                )}

                {/* Generate Button */}
                {node.id && (
                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating}
                        className={`
                            opacity-0 group-hover:opacity-100 transition-opacity
                            px-2 py-1 rounded-lg text-xs font-medium
                            flex items-center gap-1
                            ${isGenerated
                                ? 'bg-green-100 text-green-600'
                                : isGenerating
                                    ? 'bg-gray-100 text-gray-400'
                                    : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'
                            }
                        `}
                    >
                        {isGenerated ? (
                            <>
                                <CheckCircle2 className="w-3 h-3" />
                                已生成
                            </>
                        ) : isGenerating ? (
                            <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                生成中
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-3 h-3" />
                                生成卡片
                            </>
                        )}
                    </button>
                )}
            </div>

            {/* Children */}
            {hasChildren && isExpanded && (
                <div className="ml-4 border-l border-gray-100">
                    {node.children!.map((child, index) => (
                        <OutlineNodeItem
                            key={index}
                            node={child}
                            level={level + 1}
                            onGenerateCards={onGenerateCards}
                            generatingNodeId={generatingNodeId}
                            generatedNodeIds={generatedNodeIds}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
