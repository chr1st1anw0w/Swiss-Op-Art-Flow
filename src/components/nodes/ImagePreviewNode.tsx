import React, { useCallback } from 'react';
import { Node } from '../../types/index.ts';

interface ImagePreviewNodeProps {
  node: Node;
  onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
  // onOutputClick: (e: React.MouseEvent, nodeId: string, handleId: string) => void; // Removed
  isConnecting: boolean;
  connectingSourceHandle: string | null;
  isHandleCompatible: (sourceHandle: string, targetHandle: string) => boolean;
}

export const ImagePreviewNode: React.FC<ImagePreviewNodeProps> = ({ node, isConnecting, connectingSourceHandle, isHandleCompatible }) => {
  const image = node.data.inputs.imageToPreview;
  const imageUrl = image?.src || (image?.base64 ? `data:${image.mimeType};base64,${image.base64}` : null);

  const handleInputHandleMouseMove = useCallback((e: React.MouseEvent) => {
    // FIX: Cast e.currentTarget to HTMLElement to access dataset property.
    if (isConnecting && connectingSourceHandle && isHandleCompatible(connectingSourceHandle, (e.currentTarget as HTMLElement).dataset.handleId!)) {
      e.currentTarget.classList.add('handle-hover-active');
    }
  }, [isConnecting, connectingSourceHandle, isHandleCompatible]);

  const handleInputHandleMouseLeave = useCallback((e: React.MouseEvent) => {
    e.currentTarget.classList.remove('handle-hover-active');
  }, []);

  return (
    <div className="relative">
      <div id={`${node.id}-input-imageToPreview`} data-node-id={node.id} data-handle-id="imageToPreview" data-handle-type="input" className="handle handle-input left-[-10px]" style={{ top: '50%' }} onMouseMove={handleInputHandleMouseMove} onMouseLeave={handleInputHandleMouseLeave} role="button" aria-label="Input: Image to Preview" title="Input: Image to Preview"></div>
      {imageUrl ? (
        <img src={imageUrl} alt="Preview" className="max-w-full h-auto rounded-md" style={{ maxHeight: '200px' }} aria-live="polite" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}/>
      ) : (
        <div className="w-full h-[150px] bg-[#2a2b2e] border border-dashed border-gray-600 rounded-md flex items-center justify-center" role="img" aria-label="Connect an image to preview"><p className="text-xs text-gray-500 text-center p-2">Connect an image to preview</p></div>
      )}
    </div>
  );
};