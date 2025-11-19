
import React, { useState, useEffect } from 'react';
import { Node, NodeType, NodeState } from '../../types/index.ts';
import { LayersIcon, GridIcon, PlusIcon, ImageIcon, RobotIcon, TypeIcon, RadialIcon, DiagonalIcon, EditImageIcon } from '../icons/index.ts';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip.tsx';
import { opArtPresets } from '../../data/opArtPresets.ts';

interface LeftSidebarProps {
  nodes: Node[];
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
  onAddNode: (type: NodeType) => void;
  onAddNodeFromChat: (type: NodeType) => void; // Kept for prop compatibility
  loadPreset: (preset: NodeState) => void;
  mobileIsOpen?: boolean;
  mobileActiveTab?: 'layers' | 'assets';
  onClose?: () => void;
}

export const LeftSidebar: React.FC<LeftSidebarProps> = ({ 
  nodes, selectedNodeId, onSelectNode, onAddNode, loadPreset,
  mobileIsOpen, mobileActiveTab, onClose 
}) => {
  const [activeTab, setActiveTab] = useState<'layers' | 'assets'>('layers');

  useEffect(() => {
    if (mobileActiveTab) setActiveTab(mobileActiveTab);
  }, [mobileActiveTab]);

  const assets = [
    { label: 'Radial Arcs', type: 'radialArcs', icon: RadialIcon },
    { label: 'Pattern Gen', type: 'patternGenerator', icon: GridIcon },
    { label: 'Diagonal Density', type: 'diagonalDensity', icon: DiagonalIcon },
    { label: 'Prompt Builder', type: 'textPrompt', icon: TypeIcon },
    { label: 'Imagen Gen', type: 'imageGeneration', icon: ImageIcon },
    { label: 'Modify Image', type: 'modifyImage', icon: EditImageIcon },
    { label: 'AI Assistant', type: 'chatAssistant', icon: RobotIcon },
    { label: 'Gemini Vision', type: 'imageAnalysis', icon: ImageIcon },
    { label: 'Preview', type: 'imagePreview', icon: ImageIcon },
  ];

  const presets = Object.keys(opArtPresets).map(key => ({
      id: key, label: key.charAt(0).toUpperCase() + key.slice(1).replace('_', ' '), state: opArtPresets[key]
  }));

  const handleAddNode = (type: NodeType) => {
      onAddNode(type);
      if (onClose) onClose();
  }
  const handleLoadPreset = (state: NodeState) => {
      loadPreset(state);
      if (onClose) onClose();
  }

  const containerClasses = mobileIsOpen !== undefined
    ? `mobile-drawer bottom-drawer ${mobileIsOpen ? 'open' : ''}`
    : `w-16 hover:w-64 transition-all duration-300 bg-[#1A1A1A] border-r border-[#333] flex flex-col z-40 desktop-sidebar group overflow-hidden`;

  return (
    <div className={containerClasses}>
      <div className="md:hidden w-12 h-1 bg-gray-600 rounded-full mx-auto mt-3 mb-2" />

      {/* Tabs */}
      <div className="flex flex-col md:flex-row border-b border-[#333]">
        <button 
           className={`h-12 md:h-10 flex items-center justify-center md:justify-start md:px-4 text-xs font-medium ${activeTab === 'layers' ? 'text-white border-l-2 md:border-l-0 md:border-b-2 border-[#4ADE80] bg-[#222]' : 'text-[#888]'}`}
           onClick={() => setActiveTab('layers')}
        >
          <LayersIcon width={18} height={18} className="md:mr-2" />
          <span className="hidden group-hover:inline">Layers</span>
        </button>
        <button 
           className={`h-12 md:h-10 flex items-center justify-center md:justify-start md:px-4 text-xs font-medium ${activeTab === 'assets' ? 'text-white border-l-2 md:border-l-0 md:border-b-2 border-[#4ADE80] bg-[#222]' : 'text-[#888]'}`}
           onClick={() => setActiveTab('assets')}
        >
          <PlusIcon width={18} height={18} className="md:mr-2" />
          <span className="hidden group-hover:inline">Assets</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-2 pb-8 custom-scrollbar">
        {activeTab === 'layers' ? (
          <div className="flex flex-col gap-1">
            {nodes.map(node => (
              <Tooltip key={node.id} delayDuration={500}>
                  <TooltipTrigger asChild>
                      <div 
                        className={`flex items-center p-2 rounded-md cursor-pointer ${selectedNodeId === node.id ? 'bg-[#4ADE80] text-black font-bold' : 'hover:bg-[#333] text-[#CCC]'}`}
                        onClick={() => { onSelectNode(node.id); if(onClose) onClose(); }}
                      >
                         <span className="mr-2 opacity-70 shrink-0"><LayersIcon width={16} height={16}/></span>
                         <span className="truncate text-xs whitespace-nowrap md:opacity-0 md:group-hover:opacity-100 transition-opacity">{node.data.label || node.type}</span>
                      </div>
                  </TooltipTrigger>
                  <TooltipContent side="right">Select {node.data.label}</TooltipContent>
              </Tooltip>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
              <div>
                  <div className="text-[10px] font-bold text-[#666] uppercase mb-2 px-2 md:opacity-0 md:group-hover:opacity-100 transition-opacity">Nodes</div>
                  <div className="grid grid-cols-4 md:grid-cols-1 gap-2">
                    {assets.map((asset) => (
                       <Tooltip key={asset.type}>
                           <TooltipTrigger asChild>
                               <div 
                                 className="flex items-center p-2 bg-[#252525] hover:bg-[#333] rounded-lg cursor-pointer border border-[#333] hover:border-[#555]"
                                 onClick={() => handleAddNode(asset.type as NodeType)}
                                 draggable
                                 onDragStart={(e) => { e.dataTransfer.setData('nodeType', asset.type); }}
                               >
                                  <asset.icon className="text-[#4ADE80] shrink-0" width={20} height={20} />
                                  <span className="ml-3 text-xs text-[#EEE] font-medium hidden group-hover:inline">{asset.label}</span>
                               </div>
                           </TooltipTrigger>
                           <TooltipContent side="right">Add {asset.label}</TooltipContent>
                       </Tooltip>
                    ))}
                  </div>
              </div>
              
              <div>
                  <div className="text-[10px] font-bold text-[#666] uppercase mb-2 px-2 md:opacity-0 md:group-hover:opacity-100 transition-opacity">Presets</div>
                  <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
                      {presets.map(preset => (
                          <Tooltip key={preset.id}>
                              <TooltipTrigger asChild>
                                  <div 
                                    className="p-2 bg-[#252525] hover:bg-[#333] rounded-lg cursor-pointer border border-[#333] text-xs text-[#CCC] hover:text-white truncate"
                                    onClick={() => handleLoadPreset(preset.state)}
                                  >
                                      {preset.label}
                                  </div>
                              </TooltipTrigger>
                              <TooltipContent side="right">Load {preset.label}</TooltipContent>
                          </Tooltip>
                      ))}
                  </div>
              </div>
          </div>
        )}
      </div>
    </div>
  );
};
