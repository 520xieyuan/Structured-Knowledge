import type { OutlineNode } from '../types';

/**
 * Rebuilds a nested tree structure from a flat list of nodes.
 * Assumes nodes have `id` and `parentId` fields.
 */
export function rebuildOutlineTree(nodes: OutlineNode[]): OutlineNode {
    const nodeMap = new Map<string, OutlineNode>();
    let root: OutlineNode | null = null;

    // First pass: create map
    for (const node of nodes) {
        if (!node.id) continue;
        // Create a shallow copy to avoid mutating the original if needed, 
        // also ensure children array exists
        nodeMap.set(node.id, { ...node, children: node.children || [] });
    }

    // Second pass: build tree
    for (const node of nodes) {
        if (!node.id) continue;
        const current = nodeMap.get(node.id)!;

        if (node.parentId) {
            const parent = nodeMap.get(node.parentId);
            if (parent) {
                parent.children = parent.children || [];
                parent.children.push(current);
            }
        } else {
            // Assume the node without parent (or with null parent) is root
            // If multiple roots exist, this logic might need adjustment (e.g. return array of roots)
            // For now, we assume single root for Knowledge Outline
            root = current;
        }
    }

    // Sort children by 'order' if available
    nodeMap.forEach(node => {
        if (node.children?.length) {
            node.children.sort((a, b) => (a.order || 0) - (b.order || 0));
        }
    });

    return root || { title: 'Empty', description: '' };
}
