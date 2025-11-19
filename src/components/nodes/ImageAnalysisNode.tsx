
import React from 'react';
import { GoogleGenAI } from '@google/genai';
import { Node } from '../../types/index.ts';
import { useAppContext } from '../../contexts/AppContext.tsx';

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => typeof reader.result === 'string' ? resolve(reader.result.split(',')[1]) : reject(new Error('Failed to convert blob to base64.'));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

interface ImageAnalysisNodeProps {
  node: Node;
  onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
  isConnecting: boolean;
  connectingSourceHandle: string | null;
  isHandleCompatible: (sourceHandle: string, targetHandle: string) => boolean;
}

export const ImageAnalysisNode: React.FC<ImageAnalysisNodeProps> = ({ node, onNodeDataChange, isConnecting, connectingSourceHandle, isHandleCompatible }) => {
  const { showGlobalStatus, openApiKeyDialog } = useAppContext();

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      onNodeDataChange(node.id, { processing: true, status: 'Reading image...', isError: false });
      try {
        const base64 = await blobToBase64(file);
        onNodeDataChange(node.id, {
          inputs: { ...node.data.inputs, image: { base64, mimeType: file.type } },
          status: 'Image ready.',
          processing: false,
        });
      } catch (e: any) {
        onNodeDataChange(node.id, { status: `Error reading image: ${e.message}`, isError: true, inputs: { ...node.data.inputs, image: null }, processing: false });
      }
    } else {
      onNodeDataChange(node.id, 'inputs', { ...node.data.inputs, image: null });
    }
  };

  const handleAnalyze = async () => {
    const apiKey = process.env.API_KEY;
    if (!apiKey) {
      showGlobalStatus('API key is not configured.', true);
      await openApiKeyDialog();
      return;
    }
    if (!node.data.inputs.image) {
      onNodeDataChange(node.id, { status: 'Please upload an image.', isError: true });
      return;
    }

    onNodeDataChange(node.id, { processing: true, status: 'Analyzing...', isError: false });

    try {
      const ai = new GoogleGenAI({ apiKey });
      const imagePart = { inlineData: { mimeType: node.data.inputs.image.mimeType, data: node.data.inputs.image.base64 } };
      
      // Improved Prompt
      const prompt = `Analyze this image in high detail. Focus on:
1. **Subject Matter**: What is being depicted?
2. **Art Style**: (e.g., photo-realistic, abstract, oil painting, 3D render, sketch).
3. **Color Palette**: Dominant colors and lighting (e.g., neon, pastel, cinematic lighting).
4. **Composition**: Perspective, depth, and arrangement.
5. **Visual Elements**: Key textures, patterns, or shapes.

Finally, provide a concise "Image Generation Prompt" that could be used to recreate a similar image.`;

      const contents = [{ parts: [imagePart, { text: prompt }] }];
      const config: any = { thinkingConfig: node.data.inputs.thinkingMode ? { thinkingBudget: 8192 } : undefined };
      
      // Use gemini-2.5-flash for standard, or pro for thinking mode if desired, but flash is usually sufficient and faster.
      // If thinking mode is on, we must use a model that supports it (like 2.5-pro or 2.5-flash-thinking-exp if available).
      // The user prompt implies quality issues, so let's use flash by default but with a strong prompt.
      
      const response = await ai.models.generateContent({ 
          model: node.data.inputs.thinkingMode ? 'gemini-2.5-flash-thinking-exp' : 'gemini-2.5-flash', // Adjust model based on availability
          contents, 
          config 
      });
      
      onNodeDataChange(node.id, { outputs: { ...node.data.outputs, analysisText: response.text }, status: 'Analysis complete.' });
    } catch (e: any) {
      console.error(e);
      showGlobalStatus(`Analysis failed: ${e.message}`, true);
      onNodeDataChange(node.id, { status: 'Error analyzing.', isError: true });
    } finally {
      onNodeDataChange(node.id, 'processing', false);
    }
  };

  return (
    <div className="relative p-2">
      <div id={`${node.id}-output-analysisText`} className="handle handle-output right-[-14px]" style={{ top: '50%' }} data-node-id={node.id} data-handle-id="analysisText" data-handle-type="output" title="Output: Analysis Text"></div>

      <div className="mb-2">
          <input id={`${node.id}-image-upload`} type="file" accept="image/*" onChange={handleFileChange} onMouseDown={(e) => e.stopPropagation()} className="hidden" />
          <label htmlFor={`${node.id}-image-upload`} className="cursor-pointer block w-full text-center py-2 px-3 border border-dashed border-gray-600 rounded hover:bg-gray-800 text-xs text-gray-400 transition-colors">
              {node.data.inputs.image ? 'Change Image' : 'Upload Image'}
          </label>
      </div>
      
      {node.data.inputs.image && (
          <div className="mb-2 flex justify-center bg-black/20 rounded p-1">
              <img src={`data:${node.data.inputs.image.mimeType};base64,${node.data.inputs.image.base64}`} alt="Target" className="max-h-[120px] max-w-full object-contain rounded" />
          </div>
      )}
      
      <div className="mb-2">
          <label className="text-[10px] text-gray-500 uppercase font-bold tracking-wider mb-1 block">Analysis Result</label>
          <textarea 
              className="w-full bg-[#0d1117] border border-gray-700 rounded p-2 text-xs text-gray-200 resize-y min-h-[100px] focus:border-blue-500 outline-none custom-scrollbar" 
              value={node.data.outputs.analysisText || ''} 
              readOnly 
              placeholder="Analysis will appear here..."
              onMouseDown={(e) => e.stopPropagation()}
          />
      </div>
      
      <div className="flex justify-between items-center">
        <div className="flex items-center" onMouseDown={(e) => e.stopPropagation()}>
            <input 
                type="checkbox" 
                checked={node.data.inputs.thinkingMode || false} 
                onChange={(e) => onNodeDataChange(node.id, 'inputs', { ...node.data.inputs, thinkingMode: e.target.checked })} 
                className="rounded bg-gray-700 border-gray-600 text-blue-500 focus:ring-offset-0 focus:ring-0 w-3 h-3"
                id={`${node.id}-thinking-mode`} 
            />
            <label htmlFor={`${node.id}-thinking-mode`} className="ml-1 text-gray-400 text-[10px]">Deep Think</label>
        </div>
        <button 
            onClick={handleAnalyze} 
            disabled={node.data.processing} 
            className="bg-blue-600 hover:bg-blue-500 text-white text-xs py-1 px-3 rounded transition-colors disabled:opacity-50"
            onMouseDown={(e) => e.stopPropagation()}
        >
            {node.data.processing ? 'Analyzing...' : 'Analyze'}
        </button>
      </div>
    </div>
  );
};
