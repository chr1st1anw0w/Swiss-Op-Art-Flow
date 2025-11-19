import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { Node } from '../../types/index.ts';
import { useAppContext } from '../../contexts/AppContext.tsx';
import { MagicWandIcon } from '../icons/index.ts';

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => typeof reader.result === 'string' ? resolve(reader.result.split(',')[1]) : reject(new Error('Failed to convert blob to base64.'));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

interface ModifyImageNodeProps {
  node: Node;
  onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
  // onOutputClick: (e: React.MouseEvent, nodeId: string, handleId: string) => void; // Removed
  isConnecting: boolean;
  connectingSourceHandle: string | null;
  isHandleCompatible: (sourceHandle: string, targetHandle: string) => boolean;
}

export const ModifyImageNode: React.FC<ModifyImageNodeProps> = ({ node, onNodeDataChange, isConnecting, connectingSourceHandle, isHandleCompatible }) => {
  const { showGlobalStatus, openApiKeyDialog } = useAppContext();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const debounceTimeout = useRef<number | null>(null);

  const handleInputHandleMouseMove = useCallback((e: React.MouseEvent) => {
    // FIX: Cast e.currentTarget to HTMLElement to access dataset property.
    if (isConnecting && connectingSourceHandle && isHandleCompatible(connectingSourceHandle, (e.currentTarget as HTMLElement).dataset.handleId!)) {
      e.currentTarget.classList.add('handle-hover-active');
    }
  }, [isConnecting, connectingSourceHandle, isHandleCompatible]);

  const handleInputHandleMouseLeave = useCallback((e: React.MouseEvent) => {
    e.currentTarget.classList.remove('handle-hover-active');
  }, []);

  const fetchSuggestions = useCallback(async (currentText: string) => {
    if (!currentText || currentText.trim().length < 5) { setSuggestions([]); return; }
    const apiKey = process.env.API_KEY; if (!apiKey) {
      console.warn('API key is not configured for ModifyImageNode suggestions.');
      return;
    }
    setIsSuggesting(true); setSuggestions([]);
    try {
      const ai = new GoogleGenAI({ apiKey });
      const prompt = `Based on the following image modification prompt, suggest three short, distinct actions or styles. Return ONLY suggestions separated by a pipe character (|).\nPrompt: "${currentText}"`;
      const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
      setSuggestions(response.text.split('|').map(s => s.trim()).filter(Boolean));
    } catch (error) { console.error('Error fetching suggestions:', error); }
    finally { setIsSuggesting(false); }
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onNodeDataChange(node.id, { processing: true, status: 'Reading image...', isError: false });
      try {
        const base64 = await blobToBase64(file);
        onNodeDataChange(node.id, { inputs: { ...node.data.inputs, image: { base64, mimeType: file.type } }, status: 'Image ready for modification.', processing: false });
      } catch (e: any) {
        onNodeDataChange(node.id, { status: `Error reading image: ${e.message}`, isError: true, inputs: { ...node.data.inputs, image: null }, processing: false });
      }
    }
  };

  const handlePromptChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
    const newPrompt = event.target.value;
    onNodeDataChange(node.id, 'inputs', { ...node.data.inputs, prompt: newPrompt });
    if (debounceTimeout.current) clearTimeout(debounceTimeout.current);
    debounceTimeout.current = window.setTimeout(() => fetchSuggestions(newPrompt), 1000);
  };

  const handleSuggestionClick = (suggestion: string) => {
    const newPrompt = ((node.data.inputs.prompt || '').trim() + ' ' + suggestion).trim();
    onNodeDataChange(node.id, 'inputs', { ...node.data.inputs, prompt: newPrompt });
    setSuggestions([]);
  };

  useEffect(() => {
    // Only update if receivedPrompt has a value AND it's different from the current prompt input
    if (node.data.inputs.receivedPrompt !== null && node.data.inputs.receivedPrompt !== node.data.inputs.prompt) {
      onNodeDataChange(node.id, 'inputs', { ...node.data.inputs, prompt: node.data.inputs.receivedPrompt });
    }
  }, [node.data.inputs.receivedPrompt]); // Only trigger when receivedPrompt changes

  useEffect(() => () => { if (debounceTimeout.current) clearTimeout(debounceTimeout.current); }, []);

  const handleModify = async () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) { showGlobalStatus('API key is not configured.', true); await openApiKeyDialog(); return; }
    const imageInput = node.data.inputs.imageToModify || node.data.inputs.image;
    if (!imageInput) { onNodeDataChange(node.id, { status: 'Please provide an image.', isError: true }); return; }
    if (!node.data.inputs.prompt) { onNodeDataChange(node.id, { status: 'Please provide a prompt.', isError: true }); return; }
    onNodeDataChange(node.id, { processing: true, status: 'Modifying image...', isError: false });
    try {
      const ai = new GoogleGenAI({ apiKey });
      let base64Data: string, mimeType: string;
      if (imageInput.base64) {
        base64Data = imageInput.base64; mimeType = imageInput.mimeType;
      } else if (imageInput.src) {
        const parts = imageInput.src.split(',');
        mimeType = parts[0].match(/:(.*?);/)![1]; base64Data = parts[1];
      } else { throw new Error("Unsupported image format."); }
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ inlineData: { data: base64Data, mimeType } }, { text: node.data.inputs.prompt }] },
        config: { responseModalities: [Modality.IMAGE] },
      });
      const modifiedImageBytes = response.candidates[0].content.parts.find(p => p.inlineData)?.inlineData?.data;
      if (!modifiedImageBytes) throw new Error("No image returned from API.");
      onNodeDataChange(node.id, {
        outputs: { ...node.data.outputs, modifiedImage: { src: `data:${mimeType};base64,${modifiedImageBytes}`, type: mimeType } },
        status: 'Image modified successfully.'
      });
    } catch (e: any) {
      console.error('Modify Image Node Error:', e);
      let errorMessage = 'An unexpected error occurred.';
      if (e.message.includes("API key not valid")) {
          errorMessage = "Your API key is not valid. Please select a valid key.";
          await openApiKeyDialog();
      } else if (e.message.includes("Requested entity was not found.")) {
          errorMessage = "Requested entity was not found. This might indicate an issue with the API key or service. Please try selecting your API key again.";
          await openApiKeyDialog();
      } else if (e.message.includes("400 Bad Request") || e.message.includes("bad request")) {
          errorMessage = "Bad request to API. Check your prompt or inputs for invalid content.";
      } else if (e.message.includes("429 Too Many Requests")) {
          errorMessage = "Too many requests. Please wait a moment and try again.";
      } else if (e.message.includes("500 Internal Server Error")) {
          errorMessage = "API internal server error. Please try again later.";
      } else if (e.message.includes("content blocked")) {
          errorMessage = "Content blocked due to safety concerns. Please adjust your prompt.";
      } else {
          errorMessage = `Error: ${e.message}`;
      }
      showGlobalStatus(errorMessage, true);
      onNodeDataChange(node.id, { status: errorMessage, isError: true });
    } finally {
      onNodeDataChange(node.id, 'processing', false);
    }
  };

  const imageInput = node.data.inputs.imageToModify || node.data.inputs.image;

  return (
    <div className="relative">
      <div id={`${node.id}-input-imageToModify`} data-node-id={node.id} data-handle-id="imageToModify" data-handle-type="input" className="handle handle-input left-[-10px]" style={{ top: '20%' }} onMouseMove={handleInputHandleMouseMove} onMouseLeave={handleInputHandleMouseLeave} role="button" aria-label="Input: Image to Modify" title="Input: Image to Modify"></div>
      <div id={`${node.id}-input-receivedPrompt`} data-node-id={node.id} data-handle-id="receivedPrompt" data-handle-type="input" className="handle handle-input left-[-10px]" style={{ top: '40%' }} onMouseMove={handleInputHandleMouseMove} onMouseLeave={handleInputHandleMouseLeave} role="button" aria-label="Input: Received Prompt for Modification" title="Input: Received Prompt for Modification"></div>
      <div id={`${node.id}-output-modifiedImage`} className="handle handle-output right-[-10px]" style={{ top: '50%' }} data-node-id={node.id} data-handle-id="modifiedImage" data-handle-type="output" role="button" aria-label="Output: Modified Image" title="Output: Modified Image"></div>
      
      <div className="flex space-x-2 mb-2">
        <div className="w-1/2">
            <p className="text-xs text-gray-400 mb-1">Input Image</p>
            {imageInput ? <img src={imageInput.src || `data:${imageInput.mimeType};base64,${imageInput.base64}`} alt="Input" className="w-full h-auto rounded-md" style={{ maxHeight: '100px' }} aria-live="polite" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}/> : <div className="w-full h-[100px] bg-[#2a2b2e] border border-dashed border-gray-600 rounded-md flex items-center justify-center" role="img" aria-label="No input image provided"><p className="text-xs text-gray-500 text-center p-1">No Image</p></div>}
        </div>
        <div className="w-1/2">
            <p className="text-xs text-gray-400 mb-1">Output Image</p>
            {node.data.outputs.modifiedImage?.src ? <img src={node.data.outputs.modifiedImage.src} alt="Output" className="w-full h-auto rounded-md" style={{ maxHeight: '100px' }} aria-live="polite" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}/> : <div className="w-full h-[100px] bg-[#2a2b2e] border border-dashed border-gray-600 rounded-md flex items-center justify-center" role="img" aria-label="No modified image output"><p className="text-xs text-gray-500">No Output</p></div>}
        </div>
      </div>
      <label htmlFor={`${node.id}-image-upload`} className="block text-xs text-gray-400">Upload Base Image (optional if connected)</label>
      <input id={`${node.id}-image-upload`} type="file" accept="image/*" onChange={handleFileChange} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="block w-full text-xs text-gray-400 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600 mb-2" aria-label="Upload base image for modification" />
      <label htmlFor={`${node.id}-modification-prompt`} className="block text-xs text-gray-400 mb-1">Modification Prompt:</label>
      <textarea id={`${node.id}-modification-prompt`} className="w-full bg-[#2a2b2e] border border-gray-600 rounded-md p-2 text-xs text-white resize-y min-h-[60px]" value={node.data.inputs.prompt || ''} onChange={handlePromptChange} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} placeholder="Enter modification prompt..." aria-label="Image modification prompt input" />
      <div className="mt-2 min-h-[24px]" aria-live="polite">
        {isSuggesting && <p className="text-xs text-gray-400 animate-pulse">Generating ideas...</p>}
        {!isSuggesting && suggestions.length > 0 && <div className="flex flex-wrap gap-2" role="group" aria-label="Modification prompt suggestions">{suggestions.map((s, i) => <button key={i} onClick={() => handleSuggestionClick(s)} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="flex items-center bg-gray-600 hover:bg-gray-500 text-white text-xs py-1 px-2 rounded-full transition-colors" aria-label={`Suggest: ${s}`}><MagicWandIcon />{s}</button>)}</div>}
      </div>
      <button onClick={handleModify} disabled={node.data.processing || !imageInput || !node.data.inputs.prompt} className="mt-2 w-full bg-purple-600 hover:bg-purple-700 text-white text-xs py-1 px-2 rounded-md disabled:opacity-50" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} aria-label={node.data.processing ? 'Modifying image...' : 'Modify Image'}>{node.data.processing ? 'Modifying...' : 'Modify Image'}</button>
    </div>
  );
};