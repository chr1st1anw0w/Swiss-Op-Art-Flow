
import React, { memo } from 'react';
import { Node } from '../../types/index.ts';
import { ImageAnalysisNode } from './ImageAnalysisNode.tsx';
import { TextPromptNode } from './TextPromptNode.tsx';
import { ImageGenerationNode } from './ImageGenerationNode.tsx';
import { ModifyImageNode } from './ModifyImageNode.tsx';
import { ImagePreviewNode } from './ImagePreviewNode.tsx';
import { PatternGeneratorNode } from './PatternGeneratorNode.tsx';
import { RadialArcsNode } from './RadialArcsNode.tsx';
import { DiagonalDensityNode } from './DiagonalDensityNode.tsx';
import { ChatAssistantNode } from './ChatAssistantNode.tsx';
import { SpinnerIcon, ErrorDotIcon, SuccessCheckIcon } from '../icons/index.ts';

const NODE_WIDTH = 260; // Ensure this matches CSS width

interface NodeComponentProps {
    node: Node;
    onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
    onDelete: (id: string) => void;
    onNodeSelect: (id: string | null) => void;
    isSelected: boolean;
    isConnecting: boolean;
    connectingSourceHandle: string | null;
    isHandleCompatible: (sourceHandle: string, targetHandle: string) => boolean;
    // nodeRef: (el: HTMLDivElement | null) => void; // Removed as transform is direct
    // onHandleClick: (e: React.MouseEvent, nodeId: string, handleId: string, handleType: string) => void; // Removed
}

export const NodeComponent: React.FC<NodeComponentProps> = memo(({ 
    node, onNodeDataChange, onDelete, onNodeSelect, isSelected, 
    isConnecting, connectingSourceHandle, isHandleCompatible, 
    // nodeRef, onHandleClick // Removed props
}) => {

    const renderContent = () => {
        const commonProps = { node, onNodeDataChange, isConnecting, connectingSourceHandle, isHandleCompatible };
        switch (node.type) {
            case 'imageAnalysis': return <ImageAnalysisNode {...commonProps} />;
            case 'textPrompt': return <TextPromptNode {...commonProps} />;
            case 'imageGeneration': return <ImageGenerationNode {...commonProps} />;
            case 'modifyImage': return <ModifyImageNode {...commonProps} />;
            case 'imagePreview': return <ImagePreviewNode {...commonProps} />;
            case 'patternGenerator': return <PatternGeneratorNode {...commonProps} />;
            case 'radialArcs': return <RadialArcsNode {...commonProps} />;
            case 'diagonalDensity': return <DiagonalDensityNode {...commonProps} />;
            case 'chatAssistant': return <ChatAssistantNode {...commonProps} />;
            default: return <div className="p-2 text-[#858585]">Unknown Type</div>;
        }
    };

    return (
        <div
            // ref={nodeRef} // Removed ref as transform is direct
            className={`node-component ${isSelected ? 'selected' : ''}`}
            style={{ 
                // left: node.position.x, top: node.position.y, // Handled by transform in parent
                width: NODE_WIDTH,
                zIndex: isSelected ? 100 : 10 // Ensure selected node is on top
            }}
            // onPointerDown is now handled by the Canvas, allowing it to capture drag
            // We set onNodeSelect here for click-to-select behavior
            onClick={(e) => {
                e.stopPropagation(); // Prevent canvas pan on click
                onNodeSelect(node.id);
            }}
            data-node-id={node.id}
        >
            {/* Flat Header */}
            <div className="node-header" 
                // This onPointerDown is for initiating drag specifically from the header
                // It will bubble up to index.tsx's handlePointerDown if not stopped
                // But index.tsx's handlePointerDown should explicitly check for node-header target
                // For selection only, onClick is enough
            >
                <div className="flex items-center gap-2 overflow-hidden">
                    <div className={`w-2 h-2 rounded-full ${isSelected ? 'bg-[#0C8CE9]' : 'bg-[#555]'}`}></div>
                    <span className="node-title">{node.data.label}</span>
                </div>
                <div className="flex items-center gap-2">
                   {node.data.processing && <SpinnerIcon />}
                   {node.data.isError && <ErrorDotIcon />}
                   <button className="text-[#858585] hover:text-white font-bold" onClick={(e) => { e.stopPropagation(); onDelete(node.id); }}>&times;</button>
                </div>
            </div>

            {/* Body */}
            <div className="node-body">
                {renderContent()}
            </div>
        </div>
    );
});
