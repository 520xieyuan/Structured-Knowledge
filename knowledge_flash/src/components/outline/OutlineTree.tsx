import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ChevronRight, ChevronDown, Sparkles, Loader2, RefreshCw } from 'lucide-react';
import type { OutlineNode } from '../../types';

interface OutlineTreeProps {
    outline: OutlineNode;
    onGenerateCards?: (node: OutlineNode) => Promise<void>;
    generatingNodeId?: string;
    generatedNodeIds?: Set<string>;
    onNodeSelect?: (node: OutlineNode) => void;
    selectedNodeId?: string;
}

export function OutlineTree({
    outline,
    onGenerateCards,
    generatingNodeId,
    generatedNodeIds = new Set(),
    onNodeSelect,
    selectedNodeId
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
                        onNodeSelect={onNodeSelect}
                        selectedNodeId={selectedNodeId}
                    />
                ))}
            </div>
        </div>
    );
}

interface OutlineNodeItemProps {
    node: OutlineNode;
    level: number;
    onGenerateCards?: (node: OutlineNode) => Promise<void>;
    generatingNodeId?: string;
    generatedNodeIds: Set<string>;
    onNodeSelect?: (node: OutlineNode) => void;
    selectedNodeId?: string;
}

function OutlineNodeItem({
    node,
    level,
    onGenerateCards,
    generatingNodeId,
    generatedNodeIds,
    onNodeSelect,
    selectedNodeId
}: OutlineNodeItemProps) {
    const { t } = useTranslation();
    const [isExpanded, setIsExpanded] = useState(true);
    const hasChildren = node.children && node.children.length > 0;
    const isGenerating = generatingNodeId === node.id;
    const isGenerated = (node.id && generatedNodeIds.has(node.id)) || (node.cardCount !== undefined && node.cardCount > 0);
    const isSelected = selectedNodeId === node.id;

    const handleGenerate = async (e: React.MouseEvent) => {
        e.stopPropagation();
        if (onGenerateCards) {
            await onGenerateCards(node);
        }
    };

    const handleNodeClick = () => {
        if (onNodeSelect) {
            onNodeSelect(node);
        } else if (hasChildren) {
            setIsExpanded(!isExpanded);
        }
    };

    const handleExpandClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsExpanded(!isExpanded);
    }

    return (
        <div className="select-none">
            <div
                className={`
                    flex items-center gap-2 px-3 py-2 rounded-xl cursor-pointer
                    transition-colors group
                    ${level === 1 ? 'ml-0' : 'ml-4'}
                    ${isSelected ? 'bg-indigo-50 border-indigo-200 ring-1 ring-indigo-200' : 'hover:bg-gray-50 border border-transparent'}
                `}
                onClick={handleNodeClick}
            >
                {/* Expand/Collapse Icon */}
                <span
                    className="w-5 h-5 flex items-center justify-center text-gray-400 hover:text-gray-600 transition-colors"
                    onClick={hasChildren ? handleExpandClick : undefined}
                >
                    {hasChildren ? (
                        isExpanded ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />
                    ) : (
                        <span className="w-2 h-2 rounded-full bg-indigo-300" />
                    )}
                </span>

                {/* Node Content */}
                <div className="flex-1 min-w-0">
                    <div className={`font-medium text-sm truncate ${isSelected ? 'text-indigo-900' : 'text-gray-800'}`}>
                        {node.title}
                    </div>
                    {node.description && (
                        <div className="text-xs text-gray-400 line-clamp-2 whitespace-normal mt-0.5">
                            {node.description}
                        </div>
                    )}
                </div>

                {/* Card Count Badge */}
                {node.cardCount !== undefined && node.cardCount > 0 && (
                    <span className={`shrink-0 px-2 py-0.5 text-xs font-medium rounded-full ${isSelected ? 'bg-indigo-200 text-indigo-700' : 'bg-indigo-100 text-indigo-600'}`}>
                        {t('outline.cardCount', { count: node.cardCount })}
                    </span>
                )}

                {/* Generate Button - Only show if onGenerateCards is provided */}
                {node.id && onGenerateCards && (
                    <button
                        onClick={handleGenerate}
                        disabled={isGenerating}
                        className={`
                            shrink-0
                            px-2 py-1 rounded-lg text-xs font-medium
                            flex items-center gap-1
                            transition-colors
                            ${isGenerated
                                ? 'bg-orange-50 text-orange-600 hover:bg-orange-100'
                                : isGenerating
                                    ? 'bg-gray-100 text-gray-400'
                                    : 'bg-indigo-100 text-indigo-600 hover:bg-indigo-200'
                            }
                        `}
                        title={isGenerated ? t('outline.regenerate') : t('outline.generate')}
                    >
                        {isGenerating ? (
                            <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span className="hidden sm:inline">{t('outline.generating')}</span>
                            </>
                        ) : isGenerated ? (
                            <>
                                <RefreshCw className="w-3 h-3" />
                                <span className="hidden sm:inline">{t('outline.regenerate')}</span>
                            </>
                        ) : (
                            <>
                                <Sparkles className="w-3 h-3" />
                                <span className="hidden sm:inline">{t('outline.generate')}</span>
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
                            onNodeSelect={onNodeSelect}
                            selectedNodeId={selectedNodeId}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}
