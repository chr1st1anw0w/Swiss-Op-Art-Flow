
import React, { useState, useRef, useEffect } from 'react';
import { NodeType, NodeState } from '../../types/index.ts';
import {
  AnalyzeImageIcon, TextPromptIcon, GenerateImageIcon, EditImageIcon, PreviewImageIcon,
  GridPatternIcon, ChatIcon, HistoryIcon, GraphIcon, SettingsIcon, RadialIcon, DiagonalIcon, RobotIcon
} from '../icons/index.ts';
import { IconNavigation } from './IconNavigation.tsx';
import { DetailSidebar } from './DetailSidebar.tsx';
import { opArtPresets } from '../../data/opArtPresets.ts';

export interface MenuItem {
  label: string;
  icon?: React.FC<React.SVGProps<SVGSVGElement>>;
  description?: string;
  type?: NodeType | 'fileInput';
  action?: ((event?: React.ChangeEvent<HTMLInputElement>) => void) | (() => void);
  active?: boolean;
  hasDropdown?: boolean;
  children?: string[];
  disabled?: boolean;
}

export interface MenuSection {
  label: string;
  items: MenuItem[];
}

export interface SectionData {
  title: string;
  sections: MenuSection[];
}

interface TwoLevelSidebarProps {
  width: number;
  setWidth: (width: number) => void;
  onAddNode: (type: NodeType) => void;
  onDragStartNodeButton: (e: React.DragEvent, type: NodeType) => void;
  undo: () => void;
  redo: () => void;
  isUndoDisabled: boolean;
  isRedoDisabled: boolean;
  saveGraph: () => void;
  loadGraph: () => void;
  exportGraph: () => void;
  importGraph: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onAddNodeFromChat: (type: NodeType) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  loadPreset: (preset: NodeState) => void;
}

export const TwoLevelSidebar: React.FC<TwoLevelSidebarProps> = (props) => {
  const [activeSection, setActiveSection] = useState('nodes');
  const isResizingRef = useRef(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    isResizingRef.current = true;
    e.preventDefault(); 
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingRef.current) {
        const newWidth = Math.max(250, Math.min(e.clientX, 600));
        props.setWidth(newWidth);
      }
    };
    const handleMouseUp = () => {
      isResizingRef.current = false;
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [props.setWidth]);

  const nodeCategories = [
    {
      name: 'Swiss Presets (Op-Art)',
      items: [
          { label: 'Op-Art Starter', icon: RadialIcon, description: 'Basic radial illusion', action: () => props.loadPreset(opArtPresets['starter']) },
          { label: 'International Grid', icon: GridPatternIcon, description: 'Clean Swiss grid', action: () => props.loadPreset(opArtPresets['grid']) },
          { label: 'Kinetic Interference', icon: DiagonalIcon, description: 'Moiré effect base', action: () => props.loadPreset(opArtPresets['kinetic']) },
          { label: 'Diagonal Rhythm', icon: DiagonalIcon, description: 'Gradient line weights', action: () => props.loadPreset(opArtPresets['diagonal']) },
          { label: 'Checkerboard Fade', icon: GridPatternIcon, description: 'Op-art classic', action: () => props.loadPreset(opArtPresets['checkerboard']) },
          { label: 'Radial Expansion', icon: RadialIcon, description: 'Expanding circles', action: () => props.loadPreset(opArtPresets['radial_exp']) },
          { label: 'Typographic Tension', icon: TextPromptIcon, description: 'Helvetica style', action: () => props.loadPreset(opArtPresets['typography']) },
          { label: 'Bauhaus Geometry', icon: GridPatternIcon, description: 'Primary colors & shapes', action: () => props.loadPreset(opArtPresets['bauhaus']) },
          { label: 'Optical Sphere', icon: RadialIcon, description: '3D Sphere illusion', action: () => props.loadPreset(opArtPresets['sphere']) },
          { label: 'Digital Glitch', icon: EditImageIcon, description: 'Vaporwave style', action: () => props.loadPreset(opArtPresets['glitch']) },
      ]
    },
    {
      name: 'Swiss Op-Art Rules (Nodes)',
      items: [
        { type: 'radialArcs', label: 'Radial Arcs', icon: RadialIcon, description: 'Optical interference rays' },
        { type: 'diagonalDensity', label: 'Diagonal Density', icon: DiagonalIcon, description: 'Swiss gradient lines' },
        { type: 'patternGenerator', label: 'General Pattern', icon: GridPatternIcon, description: 'Grid / Spiral / Radial' },
      ],
    },
    {
      name: 'AI & Generation',
      items: [
        { type: 'chatAssistant', label: 'AI Assistant', icon: RobotIcon, description: 'Chat agent node' },
        { type: 'imageGeneration', label: 'Imagen 3 Generator', icon: GenerateImageIcon, description: 'High fidelity generation' },
        { type: 'textPrompt', label: 'Prompt Builder', icon: TextPromptIcon, description: 'Magic refine & presets' },
        { type: 'imageAnalysis', label: 'Gemini Vision', icon: AnalyzeImageIcon, description: 'Image to text analysis' },
        { type: 'modifyImage', label: 'Modify Image', icon: EditImageIcon, description: 'Inpainting & Editing' },
      ],
    },
    {
      name: 'Utilities',
      items: [
        { type: 'imagePreview', label: 'Preview Node', icon: PreviewImageIcon, description: 'View image results' },
      ],
    },
  ];

  const menuData: { [key: string]: SectionData } = {
    nodes: {
      title: 'Nodes & Presets',
      sections: nodeCategories.map(cat => ({
        label: cat.name,
        items: cat.items.map(item => ({
          ...item,
          type: item.type as NodeType, // Type cast for specific node types
          action: item.action || (item.type ? () => props.onAddNode(item.type as NodeType) : undefined)
        }))
      })),
    },
    chat: { title: 'Gemini Chat', sections: [] },
    history: {
      title: 'History',
      sections: [
        {
          label: 'Actions',
          items: [
            { label: 'Undo', action: props.undo, icon: HistoryIcon, disabled: props.isUndoDisabled },
            { label: 'Redo', action: props.redo, icon: HistoryIcon, disabled: props.isRedoDisabled },
          ],
        },
      ],
    },
    graph: {
      title: 'Graph',
      sections: [
        {
          label: 'Management',
          items: [
            { label: 'Save Graph', action: props.saveGraph, icon: GraphIcon },
            { label: 'Load Graph', action: props.loadGraph, icon: GraphIcon },
            { label: 'Export JSON', action: props.exportGraph, icon: GraphIcon },
            { label: 'Import JSON', type: 'fileInput', action: (e: any) => props.importGraph(e), icon: GraphIcon },
          ],
        },
      ],
    },
    settings: {
      title: 'Settings',
      sections: [
        {
          label: 'App',
          items: [
            { label: 'API Key', action: () => {}, icon: SettingsIcon, description: 'Configured via Env' },
          ],
        },
      ],
    },
  };

  return (
    <div 
        className="sidebar-wrapper flex flex-row" 
        style={{ width: `${props.width}px` }}
    >
      <IconNavigation
        activeSection={activeSection}
        onSectionChange={setActiveSection}
        theme={props.theme}
        toggleTheme={props.toggleTheme}
      />

      <div className="flex-1 relative bg-panel overflow-hidden flex flex-col h-full border-r border-subtle">
          <DetailSidebar
            sectionData={menuData[activeSection]}
            isCollapsed={false} 
            onToggleCollapse={() => {}} 
            onAddNode={props.onAddNode}
            onDragStartNodeButton={props.onDragStartNodeButton}
            onAddNodeFromChat={props.onAddNodeFromChat}
            activeSection={activeSection}
          />
          
          <div 
            className="sidebar-resizer" 
            onMouseDown={handleMouseDown}
          ></div>
      </div>
    </div>
  );
};
