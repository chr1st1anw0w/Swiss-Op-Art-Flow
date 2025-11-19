
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI } from '@google/genai';
import { Node } from '../../types/index.ts';
import { useAppContext } from '../../contexts/AppContext.tsx';
import { MagicWandIcon } from '../icons/index.ts';

interface TextPromptNodeProps {
  node: Node;
  onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
  isConnecting: boolean;
  connectingSourceHandle: string | null;
  isHandleCompatible: (sourceHandle: string, targetHandle: string) => boolean;
}

export const TextPromptNode: React.FC<TextPromptNodeProps> = ({ node, onNodeDataChange, isConnecting, connectingSourceHandle, isHandleCompatible }) => {
  const [isRefining, setIsRefining] = useState(false);
  const { showGlobalStatus, openApiKeyDialog } = useAppContext();

  const handleInputHandleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isConnecting && connectingSourceHandle && isHandleCompatible(connectingSourceHandle, (e.currentTarget as HTMLElement).dataset.handleId!)) {
      e.currentTarget.classList.add('handle-hover-active');
    }
  }, [isConnecting, connectingSourceHandle, isHandleCompatible]);

  const handleInputHandleMouseLeave = useCallback((e: React.MouseEvent) => {
    e.currentTarget.classList.remove('handle-hover-active');
  }, []);

  const handleMagicRefine = async () => {
    const currentPrompt = node.data.inputs.prompt;
    if (!currentPrompt || currentPrompt.trim().length < 3) return;
    
    const apiKey = process.env.API_KEY;
    if (!apiKey) { await openApiKeyDialog(); return; }

    setIsRefining(true);
    try {
        const ai = new GoogleGenAI({ apiKey });
        const style = node.data.inputs.stylePreset || 'none';
        const systemInstruction = `You are an expert Prompt Engineer for Generative AI. 
        Your task: Rewrite the user's prompt to be highly descriptive, visual, and optimized for high-quality image generation (Imagen 3).
        
        Style Requirement: ${style !== 'none' ? style : 'Keep original intent but enhance details'}.
        
        Output ONLY the refined prompt text. No explanations.`;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: currentPrompt,
            config: { systemInstruction }
        });
        
        if (response.text) {
            onNodeDataChange(node.id, { inputs: { ...node.data.inputs, prompt: response.text }, outputs: { ...node.data.outputs, prompt: response.text } });
        }
    } catch (e) {
        console.error(e);
        showGlobalStatus('Refine failed.', true);
    } finally {
        setIsRefining(false);
    }
  };

  const handlePromptChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newPrompt = event.target.value;
    onNodeDataChange(node.id, { inputs: { ...node.data.inputs, prompt: newPrompt }, outputs: { ...node.data.outputs, prompt: newPrompt } });
  };

  useEffect(() => {
    if (node.data.inputs.receivedPrompt !== null && node.data.inputs.receivedPrompt !== node.data.inputs.prompt) {
      onNodeDataChange(node.id, { inputs: { ...node.data.inputs, prompt: node.data.inputs.receivedPrompt }, outputs: { ...node.data.outputs, prompt: node.data.inputs.receivedPrompt } });
    }
  }, [node.data.inputs.receivedPrompt]);

  return (
    <>
      {/* Input Row */}
      <div className="node-row">
        <div className="node-label">Input Source</div>
        <div 
          id={`${node.id}-input-receivedPrompt`} 
          data-node-id={node.id} 
          data-handle-id="receivedPrompt" 
          data-handle-type="input" 
          className="handle handle-input" 
          onMouseMove={handleInputHandleMouseMove} 
          onMouseLeave={handleInputHandleMouseLeave}
        ></div>
        <div className="text-xs text-gray-500 italic truncate">
          {node.data.inputs.receivedPrompt ? "Connected" : "External Text"}
        </div>
      </div>

      {/* Style Preset */}
      <div className="node-row">
         <div className="node-label mb-1">Swiss Style Preset</div>
         <select 
            className="w-full bg-[#1a1b1e] border border-gray-700 rounded p-1 text-xs text-gray-300 outline-none focus:border-blue-500"
            value={node.data.inputs.stylePreset || 'none'}
            onChange={(e) => onNodeDataChange(node.id, 'inputs', { ...node.data.inputs, stylePreset: e.target.value })}
            onMouseDown={(e) => e.stopPropagation()}
         >
             <option value="none">None (Raw)</option>
             <option value="International Typographic Style, Minimalist, Grid-based, Helvetica">Swiss International Style</option>
             <option value="Bauhaus, Geometric, Primary Colors, Functionality">Bauhaus</option>
             <option value="Op-Art, Black and White, High Contrast, Optical Illusion">Op-Art (B&W)</option>
             <option value="Vaporwave, Neon, Glitch, 90s aesthetic">Vaporwave</option>
         </select>
      </div>

      {/* Main Content Row */}
      <div className="node-row">
        <div className="flex justify-between items-center mb-1">
            <div className="node-label">Prompt Builder</div>
            <button 
                onClick={handleMagicRefine} 
                disabled={isRefining}
                className="flex items-center text-[10px] bg-blue-900/50 hover:bg-blue-800 text-blue-200 px-2 py-0.5 rounded border border-blue-800 transition-colors disabled:opacity-50"
                onMouseDown={(e) => e.stopPropagation()}
            >
                <MagicWandIcon className="w-3 h-3 mr-1" />
                {isRefining ? 'Refining...' : 'Magic Refine'}
            </button>
        </div>
        <textarea 
          className="w-full bg-[#0d1117] border border-gray-700 rounded-md p-2 text-xs text-gray-200 resize-y min-h-[80px] focus:border-blue-500 outline-none transition-colors custom-scrollbar" 
          value={node.data.inputs.prompt || ''} 
          onChange={handlePromptChange} 
          onMouseDown={(e) => e.stopPropagation()} 
          onTouchStart={(e) => e.stopPropagation()} 
          placeholder="Enter core idea (e.g. 'Geometric circles')" 
        />
      </div>

      {/* Output Row */}
      <div className="node-row flex justify-end items-center">
        <div className="node-label text-right">Enhanced Prompt</div>
        <div 
          id={`${node.id}-output-prompt`} 
          className="handle handle-output" 
          data-node-id={node.id} 
          data-handle-id="prompt" 
          data-handle-type="output"
        ></div>
      </div>
    </>
  );
};
