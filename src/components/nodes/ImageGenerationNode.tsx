import React, { useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Node } from '../../types/index.ts';
import { useAppContext } from '../../contexts/AppContext.tsx';

interface ImageGenerationNodeProps {
  node: Node;
  onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
  isConnecting: boolean;
  connectingSourceHandle: string | null;
  isHandleCompatible: (sourceHandle: string, targetHandle: string) => boolean;
}

export const ImageGenerationNode: React.FC<ImageGenerationNodeProps> = ({ node, onNodeDataChange, isConnecting, connectingSourceHandle, isHandleCompatible }) => {
  const { showGlobalStatus, openApiKeyDialog } = useAppContext();

  const handleInputHandleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isConnecting && connectingSourceHandle && isHandleCompatible(connectingSourceHandle, (e.currentTarget as HTMLElement).dataset.handleId!)) {
      e.currentTarget.classList.add('handle-hover-active');
    }
  }, [isConnecting, connectingSourceHandle, isHandleCompatible]);

  const handleInputHandleMouseLeave = useCallback((e: React.MouseEvent) => {
    e.currentTarget.classList.remove('handle-hover-active');
  }, []);
  
  const handleGenerate = async () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) { showGlobalStatus('API key required.', true); await openApiKeyDialog(); return; }
    if (!node.data.inputs.prompt) { onNodeDataChange(node.id, {status: 'Missing prompt.', isError: true }); return; }

    onNodeDataChange(node.id, {processing: true, status: 'Generating...', isError: false });

    try {
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateImages({
        model: 'imagen-4.0-generate-001',
        prompt: node.data.inputs.prompt,
        config: { numberOfImages: 1, outputMimeType: 'image/jpeg', aspectRatio: node.data.inputs.aspectRatio || '1:1' },
      });
      const images = response.generatedImages;
      if (!images?.length) throw new Error('No images generated.');
      onNodeDataChange(node.id, {
        outputs: { ...node.data.outputs, generatedImage: { src: `data:image/jpeg;base64,${images[0].image.imageBytes}`, type: 'image/jpeg' } },
        status: 'Success.'
      });
    } catch (e: any) {
      onNodeDataChange(node.id, { status: 'Error generating.', isError: true });
      showGlobalStatus(e.message, true);
    } finally {
      onNodeDataChange(node.id, 'processing', false);
    }
  };

  return (
    <>
      {/* Input Row */}
      <div className="node-row">
        <div className="node-label">Prompt Input</div>
        <div id={`${node.id}-input-prompt`} data-node-id={node.id} data-handle-id="prompt" data-handle-type="input" className="handle handle-input" onMouseMove={handleInputHandleMouseMove} onMouseLeave={handleInputHandleMouseLeave}></div>
        <div className="text-xs text-gray-400 truncate mt-1 bg-[#0d1117] p-1 rounded border border-gray-700">
            {node.data.inputs.prompt || 'Waiting for prompt...'}
        </div>
      </div>

      {/* Settings Row */}
      <div className="node-row">
        <div className="node-label mb-1">Settings</div>
        <select 
            value={node.data.inputs.aspectRatio || '1:1'} 
            onChange={(e) => onNodeDataChange(node.id, 'inputs', { ...node.data.inputs, aspectRatio: e.target.value })} 
            onMouseDown={(e) => e.stopPropagation()} 
            className="w-full bg-[#0d1117] border border-gray-700 rounded p-1 text-xs text-gray-300"
        >
            <option value="1:1">1:1 Square</option>
            <option value="16:9">16:9 Landscape</option>
            <option value="9:16">9:16 Portrait</option>
        </select>
      </div>

      {/* Action & Output Row */}
      <div className="node-row">
        {node.data.outputs.generatedImage?.src && (
            <img src={node.data.outputs.generatedImage.src} alt="Gen" className="w-full h-32 object-cover rounded mb-2 border border-gray-700" />
        )}
        <div className="flex justify-between items-center">
            <button 
                onClick={handleGenerate} 
                disabled={node.data.processing || !node.data.inputs.prompt} 
                className="bg-blue-700 hover:bg-blue-600 text-white text-xs py-1 px-3 rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                onMouseDown={(e) => e.stopPropagation()}
            >
                {node.data.processing ? 'Generating...' : 'Generate'}
            </button>
            <div className="relative">
                <div className="node-label text-right mr-2">Image</div>
                <div id={`${node.id}-output-generatedImage`} className="handle handle-output" data-node-id={node.id} data-handle-id="generatedImage" data-handle-type="output"></div>
            </div>
        </div>
      </div>
    </>
  );
};