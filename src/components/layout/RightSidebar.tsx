
import React from 'react';
import { Node } from '../../types/index.ts';
import { SettingsIcon, LayersIcon } from '../icons/index.ts';

interface RightSidebarProps {
  selectedNode: Node | undefined;
  onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
  // Mobile Props
  mobileIsOpen?: boolean;
  onClose?: () => void;
}

export const RightSidebar: React.FC<RightSidebarProps> = ({ selectedNode, onNodeDataChange, mobileIsOpen, onClose }) => {
  
  const renderNodeInputs = () => {
     if (!selectedNode) return null;
     const inputs = selectedNode.data.inputs;
     
     return (
       <div className="flex flex-col gap-4 p-4 pb-20">
          <div className="text-[11px] font-bold text-[#858585] uppercase tracking-wider">Properties</div>
          
          <div className="flex flex-col gap-1">
            <label className="text-[#B3B3B3]">Label</label>
            <input 
              type="text" 
              value={selectedNode.data.label} 
              onChange={(e) => onNodeDataChange(selectedNode.id, 'label', e.target.value)}
              className="bg-[#1E1E1E] border border-[#444] rounded p-2 text-white"
            />
          </div>

          <div className="h-px bg-[#444] my-2"></div>
          
          {Object.entries(inputs).map(([key, value]) => (
             <div key={key} className="flex flex-col gap-1">
                <label className="text-[#B3B3B3] capitalize">{key.replace(/([A-Z])/g, ' $1')}</label>
                {typeof value === 'number' ? (
                   <div className="flex gap-2">
                      <input 
                        type="range" 
                        className="flex-1 h-4 bg-[#444] rounded-lg appearance-none cursor-pointer mt-2"
                        min={0} max={100} 
                        value={Number(value)} 
                        onChange={(e) => onNodeDataChange(selectedNode.id, 'inputs', { ...inputs, [key]: parseFloat(e.target.value) })}
                      />
                      <input 
                        type="number" 
                        className="w-14 text-right bg-[#1E1E1E] border border-[#444] rounded p-1 text-white" 
                        value={Number(value)} 
                        onChange={(e) => onNodeDataChange(selectedNode.id, 'inputs', { ...inputs, [key]: parseFloat(e.target.value) })}
                      />
                   </div>
                ) : typeof value === 'boolean' ? (
                    <div className="flex items-center h-8">
                        <input 
                          type="checkbox" 
                          checked={Boolean(value)}
                          onChange={(e) => onNodeDataChange(selectedNode.id, 'inputs', { ...inputs, [key]: e.target.checked })}
                          className="w-5 h-5"
                        />
                    </div>
                ) : (
                    <textarea 
                      rows={key.includes('prompt') ? 4 : 1}
                      value={String(value || '')}
                      onChange={(e) => onNodeDataChange(selectedNode.id, 'inputs', { ...inputs, [key]: e.target.value })}
                      className="bg-[#1E1E1E] border border-[#444] rounded p-2 text-white w-full"
                    />
                )}
             </div>
          ))}
       </div>
     );
  };

  // Determine classes based on mobile state
  const containerClasses = mobileIsOpen !== undefined
    ? `mobile-drawer ${mobileIsOpen ? 'open' : ''}`
    : `w-64 bg-[#2C2C2C] border-l border-[#444] flex flex-col z-40 overflow-y-auto desktop-sidebar`;

  return (
    <div className={containerClasses}>
      {/* Mobile Handle */}
      <div className="md:hidden w-12 h-1 bg-gray-600 rounded-full mx-auto mt-2 mb-1" />

      {selectedNode ? (
        <>
           <div className="h-10 border-b border-[#444] flex items-center px-4 font-semibold text-[#E0E0E0] justify-between">
              <div className="flex items-center">
                <LayersIcon className="mr-2 w-4 h-4 text-[#0C8CE9]"/> 
                <span className="truncate max-w-[150px]">{selectedNode.data.label}</span>
              </div>
              {onClose && <button onClick={onClose} className="text-gray-400 md:hidden px-2">Done</button>}
           </div>
           <div className="flex-1 overflow-y-auto">
             {renderNodeInputs()}
           </div>
        </>
      ) : (
        <div className="flex flex-col gap-4 p-4">
           <div className="text-[11px] font-bold text-[#858585] uppercase tracking-wider">Canvas Settings</div>
           <div className="text-[#B3B3B3] text-xs">No node selected. Tap a node to edit.</div>
           
           <div className="flex items-center justify-between mt-4">
              <span className="text-[#B3B3B3]">Snap to Grid</span>
              <input type="checkbox" checked readOnly className="w-4 h-4" />
           </div>
           <div className="flex items-center justify-between">
              <span className="text-[#B3B3B3]">Show Grid</span>
              <input type="checkbox" checked readOnly className="w-4 h-4" />
           </div>
           {onClose && <button onClick={onClose} className="mt-4 bg-[#333] text-white py-2 rounded md:hidden">Close</button>}
        </div>
      )}
    </div>
  );
};
