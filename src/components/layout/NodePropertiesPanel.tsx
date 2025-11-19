import React from 'react';
import { Node } from '../../types/index.ts';
import { PropertiesIcon } from '../icons/index.tsx';
import { useAppContext } from '../../contexts/AppContext.tsx';

async function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => typeof reader.result === 'string' ? resolve(reader.result.split(',')[1]) : reject(new Error('Failed to convert blob to base64.'));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

interface NodePropertiesPanelProps {
  selectedNode: Node;
  onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
  onClose: () => void;
  panelWidth: number;
}

export const NodePropertiesPanel: React.FC<NodePropertiesPanelProps> = ({ selectedNode, onNodeDataChange, onClose, panelWidth }) => {
    const { showGlobalStatus } = useAppContext();
    const handleInputChange = (key: string, value: any) => onNodeDataChange(selectedNode.id, 'inputs', { ...selectedNode.data.inputs, [key]: value });
    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>, key: string) => {
        const file = event.target.files?.[0];
        if (file) {
            try { handleInputChange(key, { base64: await blobToBase64(file), mimeType: file.type }); }
            catch (e: any) { showGlobalStatus(`Error reading file: ${e.message}`, true); }
        }
    };

    const renderInputField = (key: string, value: any) => {
        if (key.includes('prompt')) {
            return <textarea value={value || ''} onChange={(e) => handleInputChange(key, e.target.value)} className="w-full bg-[#2a2b2e] border border-gray-600 rounded-md p-2 text-xs text-white resize-y min-h-[60px]" />;
        }
        if (key.includes('image')) {
            const imageUrl = value?.src || (value?.base64 ? `data:${value.mimeType};base64,${value.base64}` : null);
            return (
                <div>
                    {imageUrl && <img src={imageUrl} alt={key} className="max-w-full h-auto rounded-md mb-2" style={{ maxHeight: '100px' }} />}
                    <input type="file" accept="image/*" onChange={(e) => handleFileChange(e, key)} className="block w-full text-xs text-gray-400 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600" />
                </div>
            );
        }
        if (key === 'thinkingMode') {
            return <input type="checkbox" checked={value || false} onChange={(e) => handleInputChange(key, e.target.checked)} className="h-4 w-4 text-blue-600 rounded" />;
        }
        if (key === 'aspectRatio') {
            return (
                <select value={value || '1:1'} onChange={(e) => handleInputChange(key, e.target.value)} className="w-full bg-[#2a2b2e] border border-gray-600 rounded-md p-1 text-xs text-white">
                    <option value="1:1">1:1 (Square)</option><option value="16:9">16:9 (Landscape)</option><option value="9:16">9:16 (Portrait)</option>
                    <option value="4:3">4:3</option><option value="3:4">3:4</option>
                </select>
            );
        }
        return <input type="text" value={String(value ?? '')} disabled className="w-full bg-[#2a2b2e] border border-gray-600 rounded-md p-2 text-xs text-gray-400" />;
    };

    return (
        <div className="absolute top-0 right-0 h-full bg-gray-900 border-l border-gray-700 p-4 shadow-lg flex flex-col z-20" style={{ width: `${panelWidth}px` }}>
            <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-bold text-white flex items-center"><PropertiesIcon /> Properties</h3>
                <button onClick={onClose} className="text-gray-400 hover:text-red-500 text-xl leading-none px-1.5 pb-1 rounded-full">&times;</button>
            </div>
            <div className="flex-grow overflow-y-auto pr-2 custom-scrollbar">
                <h4 className="text-md font-semibold text-gray-300 mb-2">{selectedNode.data.label}</h4>
                {Object.keys(selectedNode.data.inputs).length === 0 ? (
                    <p className="text-gray-500 text-sm">No configurable inputs.</p>
                ) : (
                    Object.entries(selectedNode.data.inputs).map(([key, value]) => (
                        <div key={key} className="mb-4">
                            <label className="block text-gray-400 text-xs font-semibold mb-1 capitalize">{key.replace(/([A-Z])/g, ' $1').trim()}:</label>
                            {renderInputField(key, value)}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};