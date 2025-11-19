
import React, { useState, useEffect, useRef } from 'react';
import {
  ChevronDownIcon, NodeItemIcon, SearchIconLight
} from '../icons/index.ts';
import { MenuItem, SectionData } from './TwoLevelSidebar.tsx';
import { GeminiChatBar } from './GeminiChatBar.tsx';
import { NodeType } from '../../types/index.ts';

interface DetailSidebarProps {
  sectionData: SectionData;
  isCollapsed: boolean;
  onToggleCollapse: () => void;
  onAddNode: (type: NodeType) => void;
  onDragStartNodeButton: (e: React.DragEvent, type: NodeType) => void;
  onAddNodeFromChat: (type: NodeType) => void;
  activeSection: string;
}

export const DetailSidebar: React.FC<DetailSidebarProps> = ({
  sectionData,
  onAddNode,
  onDragStartNodeButton,
  onAddNodeFromChat,
  activeSection,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const menuContentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setExpandedItems(new Set());
    setSearchTerm('');
    if (menuContentRef.current) menuContentRef.current.scrollTop = 0;
  }, [sectionData]);

  const handleItemClick = (item: MenuItem, itemId: string) => {
    if (item.hasDropdown) {
      const newExpandedItems = new Set(expandedItems);
      if (newExpandedItems.has(itemId)) newExpandedItems.delete(itemId);
      else newExpandedItems.add(itemId);
      setExpandedItems(newExpandedItems);
    } else if (item.action && item.type !== 'fileInput') {
      (item.action as (() => void))();
    } else if (item.type && item.type !== 'fileInput' && activeSection === 'nodes') {
      onAddNode(item.type as NodeType);
    }
  };

  const filteredSections = sectionData.sections.map(section => ({
    ...section,
    items: section.items.filter(item =>
      item.label.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.description || '').toLowerCase().includes(searchTerm.toLowerCase())
    )
  })).filter(section => section.items.length > 0);

  return (
    <div className="flex flex-col h-full w-full">
      {/* Header */}
      <div className="section-header shrink-0 h-14 flex items-center px-4 border-b border-subtle">
        <h3 className="section-title text-lg font-bold text-white">{sectionData.title}</h3>
      </div>

      {/* Search */}
      {activeSection !== 'chat' && (
        <div className="search-container shrink-0 p-4">
            <div className="search-input-wrapper flex items-center bg-gray-900 border border-gray-700 rounded-md px-3 py-2">
                <SearchIconLight className="text-gray-500 w-4 h-4 mr-2" />
                <input
                    type="text"
                    className="search-input bg-transparent border-none text-sm text-gray-300 w-full focus:outline-none placeholder-gray-600"
                    placeholder="Search..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </div>
      )}

      {/* Content */}
      <div className="menu-content flex-1 overflow-y-auto custom-scrollbar p-4" ref={menuContentRef}>
        {activeSection === 'chat' ? (
          <GeminiChatBar onAddNodeFromChat={onAddNodeFromChat} />
        ) : (
          filteredSections.map((section, sectionIndex) => (
            <div key={section.label || sectionIndex} className="mb-6">
              <div className="px-1 py-2 text-xs font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center">
                {section.label}
                <div className="flex-1 h-px bg-gray-800 ml-2"></div>
              </div>
              
              {/* Grid layout for Node Cards if this is the nodes section */}
              {activeSection === 'nodes' ? (
                <div className="grid grid-cols-2 gap-3">
                  {section.items.map((item, itemIndex) => {
                    const itemId = `${sectionData.title}-${section.label}-${item.label}-${itemIndex}`;
                    return (
                      <div
                        key={itemId}
                        className="node-tool-card"
                        onClick={() => handleItemClick(item, itemId)}
                        draggable={!!item.type}
                        onDragStart={(e) => item.type && onDragStartNodeButton(e, item.type as NodeType)}
                        title={item.description}
                      >
                        {item.icon ? <item.icon /> : <NodeItemIcon />}
                        <span className="title">{item.label}</span>
                        {item.description && <span className="desc">{item.description}</span>}
                      </div>
                    );
                  })}
                </div>
              ) : (
                // List layout for History / Settings / Graph
                <div className="flex flex-col gap-1">
                    {section.items.map((item, itemIndex) => {
                        const itemId = `${sectionData.title}-${section.label}-${item.label}-${itemIndex}`;
                        const isItemExpanded = expandedItems.has(itemId);
                        const itemHasChildren = item.hasDropdown && item.children && item.children.length > 0;
                        
                        if (item.type === 'fileInput') {
                        return (
                            <label key={itemId} className="menu-item group flex items-center p-2 rounded cursor-pointer hover:bg-gray-800 transition-colors">
                                <span className="mr-3 text-gray-400 group-hover:text-white">{item.icon && <item.icon width={16} height={16} />}</span>
                                <span className="flex-1 text-sm text-gray-300 group-hover:text-white">{item.label}</span>
                                <input type="file" accept=".json" onChange={item.action as any} className="hidden" />
                            </label>
                        );
                        }

                        return (
                        <React.Fragment key={itemId}>
                            <div
                            className={`menu-item group flex items-center p-2 rounded cursor-pointer hover:bg-gray-800 transition-colors ${item.active ? 'bg-blue-900/30' : ''}`}
                            onClick={() => handleItemClick(item, itemId)}
                            >
                                <div className="mr-3 text-gray-400 group-hover:text-blue-400">
                                    {item.icon ? <item.icon width={16} height={16} /> : <NodeItemIcon width={16} height={16} />}
                                </div>
                                <div className="flex flex-col flex-1 overflow-hidden">
                                    <span className="text-sm font-medium truncate text-gray-300 group-hover:text-white">{item.label}</span>
                                </div>
                                {itemHasChildren && (
                                    <span className={`text-gray-500 transition-transform ${isItemExpanded ? 'rotate-180' : ''}`}>
                                        <ChevronDownIcon width={12} height={12} />
                                    </span>
                                )}
                            </div>
                            {itemHasChildren && isItemExpanded && (
                            <div className="bg-black/20 rounded mt-1 overflow-hidden">
                                {item.children!.map((child, idx) => (
                                <button key={idx} className="w-full text-left px-10 py-2 text-xs text-gray-500 hover:text-white hover:bg-gray-800/50 block">
                                    {child}
                                </button>
                                ))}
                            </div>
                            )}
                        </React.Fragment>
                        );
                    })}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
