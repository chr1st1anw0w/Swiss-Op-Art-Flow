

import React, { useState, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { AppProvider } from './src/contexts/AppContext.tsx';
import { useNodeGraph } from './src/hooks/useNodeGraph.ts';
import { NodeComponent } from './src/components/nodes/NodeComponent.tsx';
import { TopBar } from './src/components/layout/TopBar.tsx';
import { LeftSidebar } from './src/components/layout/LeftSidebar.tsx';
import { RightSidebar } from './src/components/layout/RightSidebar.tsx';
import { BottomMobileNav } from './src/components/layout/BottomMobileNav.tsx';
import { ModernZoomControlsAndMinimap } from './src/components/layout/ModernZoomControlsAndMinimap.tsx';
import { ContextMenu } from './src/components/ui/ContextMenu.tsx';
import { TooltipProvider } from './src/components/ui/tooltip.tsx';
import { NodeType } from './src/types/index.ts';

const App: React.FC = () => {
  const [scale, setScale] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [connecting, setConnecting] = useState<{ nodeId: string; handle: string; x: number; y: number } | null>(null);
  
  // Mobile State
  const [mobileTab, setMobileTab] = useState<'layers' | 'assets' | 'properties' | null>(null);
  
  // Context Menu State
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; type: 'canvas' | 'node'; targetId?: string } | null>(null);

  const canvasRef = useRef<HTMLDivElement>(null);
  const pointerState = useRef<{
      isPanning: boolean;
      isDraggingNode: boolean;
      startX: number;
      startY: number;
      initialPan: { x: number; y: number };
      initialNodePos: { x: number; y: number };
      pointers: Map<number, {x: number, y: number}>;
      initialPinchDist: number;
      initialScale: number;
  }>({
      isPanning: false, isDraggingNode: false, startX: 0, startY: 0, 
      initialPan: { x: 0, y: 0 }, initialNodePos: { x: 0, y: 0 },
      pointers: new Map(), initialPinchDist: 0, initialScale: 1
  });

  const { 
      nodes, edges, addNode, deleteNode, updateNodeData, addEdge, isHandleCompatible, 
      exportGraphAsJson, resolveNodeOverlaps, loadPreset, autoLayoutNodes,
      copyNode, pasteNode, duplicateNode, disconnectNode
  } = useNodeGraph(
      (msg) => console.log(msg), 
      async () => window.aistudio?.openSelectKey?.()
  );

  const selectedNode = nodes.find(n => n.id === selectedNodeId);

  const handleNodeSelect = useCallback((id: string | null) => {
      setSelectedNodeId(id);
      if (id && window.innerWidth <= 768) {
          setMobileTab('properties');
      }
  }, []);

  const handleAddNode = useCallback((type: NodeType, position?: { x: number; y: number }, sourceNodeId?: string, initialData?: any) => {
      // Calculate a position if not provided, adjusted by current pan/scale
      const viewportCenterX = (window.innerWidth / 2 - pan.x) / scale;
      const viewportCenterY = (window.innerHeight / 2 - pan.y) / scale;
      const finalPos = position || { x: viewportCenterX - 120, y: viewportCenterY - 100 };

      // Pass selectedNodeId for auto-connection
      addNode(type, finalPos, selectedNodeId, initialData); 
  }, [addNode, pan, scale, selectedNodeId]);

  const handleContextMenu = (e: React.MouseEvent, type: 'canvas' | 'node', targetId?: string) => {
      e.preventDefault();
      setContextMenu({ x: e.clientX, y: e.clientY, type, targetId });
  };

  const handleContextAction = (action: string, targetId?: string) => {
      const viewportCenterX = (window.innerWidth / 2 - pan.x) / scale;
      const viewportCenterY = (window.innerHeight / 2 - pan.y) / scale;

      switch (action) {
          case 'copy': if (targetId) copyNode(targetId); break;
          case 'duplicate': if (targetId) duplicateNode(targetId); break;
          case 'delete': if (targetId) deleteNode(targetId); break;
          case 'disconnect': if (targetId) disconnectNode(targetId); break;
          case 'paste': pasteNode({ x: viewportCenterX, y: viewportCenterY }); break;
          case 'layout': autoLayoutNodes(); break;
      }
      setContextMenu(null);
  };

  // Pointer Events
  const getDistance = (p1: {x:number, y:number}, p2: {x:number, y:number}) => {
      return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
  };

  const handlePointerDown = (e: React.PointerEvent) => {
      // Close context menu on click
      if (contextMenu) setContextMenu(null);

      canvasRef.current?.setPointerCapture(e.pointerId);
      pointerState.current.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointerState.current.pointers.size === 2) {
          // Pinch Start
          pointerState.current.isPanning = false;
          pointerState.current.isDraggingNode = false;
          // FIX: Explicitly cast the points array to ensure correct type inference for x and y properties.
          const points = Array.from(pointerState.current.pointers.values()) as Array<{x: number, y: number}>;
          pointerState.current.initialPinchDist = getDistance(points[0], points[1]);
          pointerState.current.initialScale = scale;
          pointerState.current.initialPan = { ...pan };
          pointerState.current.startX = (points[0].x + points[1].x) / 2;
          pointerState.current.startY = (points[0].y + points[1].y) / 2;
          return;
      }

      const target = e.target as HTMLElement;
      const nodeEl = target.closest('.node-component') as HTMLElement;
      const handleEl = target.closest('.handle') as HTMLElement;

      // Connection Drag
      if (handleEl) {
          const nodeId = handleEl.dataset.nodeId!;
          const handleId = handleEl.dataset.handleId!;
          if (handleEl.dataset.handleType === 'output') {
               setConnecting({ nodeId, handle: handleId, x: e.clientX, y: e.clientY });
          }
          // Do NOT stopPropagation here for handles, let it bubble to canvas for consistent pointer capture
          // and to distinguish between handle-drag and canvas-pan if handle is small.
          return;
      }

      // Node Drag
      if (nodeEl) {
          // Only allow drag from header
          const headerEl = target.closest('.node-header');
          if (headerEl) {
            const nodeId = nodeEl.dataset.nodeId!;
            handleNodeSelect(nodeId);
            setDraggingNodeId(nodeId);
            const node = nodes.find(n => n.id === nodeId);
            
            pointerState.current = {
                ...pointerState.current,
                isPanning: false,
                isDraggingNode: true,
                startX: e.clientX,
                startY: e.clientY,
                initialNodePos: { x: node?.position.x || 0, y: node?.position.y || 0 }
            };
            // Stop propagation only if a node header is being dragged
            e.stopPropagation(); 
            return;
          } else {
            // Clicked a node but not header/handle, still select it
            const nodeId = nodeEl.dataset.nodeId!;
            handleNodeSelect(nodeId);
          }
      } 
      
      // Canvas Pan (if not dragging node or handle)
      pointerState.current = {
          ...pointerState.current,
          isPanning: true,
          isDraggingNode: false,
          startX: e.clientX,
          startY: e.clientY,
          initialPan: { ...pan }
      };
      if (!mobileTab && !nodeEl) handleNodeSelect(null); // Deselect if clicking canvas background
  };

  const handlePointerMove = (e: React.PointerEvent) => {
      pointerState.current.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      if (pointerState.current.pointers.size === 2) {
          // Pinch Move
          // FIX: Explicitly cast the points array to ensure correct type inference for x and y properties.
          const points = Array.from(pointerState.current.pointers.values()) as Array<{x: number, y: number}>;
          const dist = getDistance(points[0], points[1]);
          const newScale = pointerState.current.initialScale * (dist / pointerState.current.initialPinchDist);
          
          const curCenter = { x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 };
          const dx = curCenter.x - pointerState.current.startX;
          const dy = curCenter.y - pointerState.current.startY;

          setScale(Math.max(0.2, Math.min(5, newScale)));
          setPan({ 
              x: pointerState.current.initialPan.x + dx, 
              y: pointerState.current.initialPan.y + dy 
          });
          return;
      }

      if (pointerState.current.isPanning) {
          const dx = e.clientX - pointerState.current.startX;
          const dy = e.clientY - pointerState.current.startY;
          setPan({
              x: pointerState.current.initialPan.x + dx,
              y: pointerState.current.initialPan.y + dy
          });
      } else if (pointerState.current.isDraggingNode && draggingNodeId) {
          const dx = (e.clientX - pointerState.current.startX) / scale;
          const dy = (e.clientY - pointerState.current.startY) / scale;
          
          const nodeEl = document.querySelector(`[data-node-id="${draggingNodeId}"]`) as HTMLElement;
          if (nodeEl) {
              // Directly update node's transform for smoother dragging
              const newX = pointerState.current.initialNodePos.x + dx;
              const newY = pointerState.current.initialNodePos.y + dy;
              nodeEl.style.transform = `translate(${newX}px, ${newY}px)`;
          }
      } else if (connecting) {
          setConnecting(prev => prev ? { ...prev, x: e.clientX, y: e.clientY } : null);
      }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
      canvasRef.current?.releasePointerCapture(e.pointerId);
      pointerState.current.pointers.delete(e.pointerId);
      
      if (pointerState.current.isDraggingNode && draggingNodeId) {
          const nodeEl = document.querySelector(`[data-node-id="${draggingNodeId}"]`) as HTMLElement;
          if (nodeEl) {
              // Get final position from transform matrix
              const style = window.getComputedStyle(nodeEl);
              const matrix = new DOMMatrixReadOnly(style.transform);
              const x = matrix.m41;
              const y = matrix.m42;
              
              // Resolve Overlaps on Drop
              const resolvedPos = resolveNodeOverlaps(draggingNodeId, { x, y });
              updateNodeData(draggingNodeId, 'position', resolvedPos);
              // Reset transform property after updating position in state
              nodeEl.style.transform = `translate(${resolvedPos.x}px, ${resolvedPos.y}px)`;
          }
      } else if (connecting) {
          const target = document.elementFromPoint(e.clientX, e.clientY);
          const handleEl = target?.closest('.handle') as HTMLElement;
          if (handleEl && handleEl.dataset.handleType === 'input') {
              addEdge(connecting.nodeId, connecting.handle, handleEl.dataset.nodeId!, handleEl.dataset.handleId!);
          }
      }

      setDraggingNodeId(null);
      setConnecting(null);
      pointerState.current.isPanning = false;
      pointerState.current.isDraggingNode = false;
  };

  const getNodeHandlePos = useCallback((nodeId: string, handleId: string) => {
      const node = nodes.find(n => n.id === nodeId);
      if(!node) return {x:0, y:0};

      // Calculate base node position, considering current transform
      const nodeEl = document.querySelector(`[data-node-id="${nodeId}"]`) as HTMLElement;
      let nodeX = node.position.x;
      let nodeY = node.position.y;
      if (nodeEl) {
        const style = window.getComputedStyle(nodeEl);
        const matrix = new DOMMatrixReadOnly(style.transform);
        nodeX = matrix.m41;
        nodeY = matrix.m42;
      }
      
      // Assume node width/height for handle positioning if element isn't rendered yet
      const NODE_COMPONENT_WIDTH = 260; // From .node-component CSS
      const HANDLE_OFFSET = -10; // Handle's left/right offset from node edge
      const HANDLE_VERTICAL_CENTER = 22; // Half of node header height

      if (handleId.includes('input') || handleId.startsWith('received')) {
          // Input handles are on the left
          return { 
              x: nodeX + HANDLE_OFFSET, 
              y: nodeY + HANDLE_VERTICAL_CENTER 
          };
      } else {
          // Output handles are on the right
          return { 
              x: nodeX + NODE_COMPONENT_WIDTH - HANDLE_OFFSET, 
              y: nodeY + HANDLE_VERTICAL_CENTER
          };
      }
  }, [nodes]);


  return (
    <TooltipProvider>
        <AppProvider value={{ showGlobalStatus: console.log, openApiKeyDialog: async () => {}, addNode: handleAddNode }}>
        <div className="app-root">
            <TopBar 
                scale={scale} 
                zoomIn={() => setScale(s => s * 1.1)} 
                zoomOut={() => setScale(s => s / 1.1)} 
                zoomToFit={() => { setScale(1); setPan({x: 0, y: 0}); }}
                onExport={exportGraphAsJson}
            />
            
            <div className="app-workspace">
                <LeftSidebar 
                    nodes={nodes} 
                    selectedNodeId={selectedNodeId} 
                    onSelectNode={handleNodeSelect} 
                    onAddNode={handleAddNode}
                    onAddNodeFromChat={handleAddNode} // Compatibility
                    loadPreset={loadPreset}
                    mobileIsOpen={mobileTab === 'layers' || mobileTab === 'assets'}
                    mobileActiveTab={mobileTab === 'assets' ? 'assets' : 'layers'}
                    onClose={() => setMobileTab(null)}
                />
                
                <div 
                    ref={canvasRef}
                    className="app-canvas bg-grid-pattern touch-none" // Add touch-action: none here
                    onPointerDown={handlePointerDown}
                    onPointerMove={handlePointerMove}
                    onPointerUp={handlePointerUp}
                    onContextMenu={(e) => handleContextMenu(e, 'canvas')}
                    onWheel={(e) => {
                        e.preventDefault();
                        const newScale = scale * (1 - e.deltaY * 0.001);
                        setScale(Math.min(Math.max(0.2, newScale), 5));
                    }}
                >
                    <div style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${scale})`, transformOrigin: '0 0', width: '100%', height: '100%' }}>
                        <svg className="absolute top-0 left-0 w-full h-full overflow-visible pointer-events-none" style={{ zIndex: 0 }}>
                            {edges.map(edge => {
                                const start = getNodeHandlePos(edge.source, edge.sourceHandle);
                                const end = getNodeHandlePos(edge.target, edge.targetHandle);
                                const midX = start.x + (end.x - start.x) / 2;
                                // Adjust control points for smoother curves
                                const d = `M ${start.x} ${start.y} C ${start.x + 50}, ${start.y}, ${end.x - 50}, ${end.y}, ${end.x} ${end.y}`;
                                return <path key={edge.id} d={d} stroke="#A87FFB" strokeWidth="2" fill="none" className="pointer-events-auto" />;
                            })}
                            {connecting && (
                                <line 
                                    x1={getNodeHandlePos(connecting.nodeId, connecting.handle).x} 
                                    y1={getNodeHandlePos(connecting.nodeId, connecting.handle).y} 
                                    x2={(connecting.x - pan.x) / scale} 
                                    y2={(connecting.y - pan.y) / scale} 
                                    stroke="#4ADE80" strokeWidth="2" strokeDasharray="5,5" 
                                />
                            )}
                        </svg>

                        {nodes.map(node => (
                            <div 
                                key={node.id} 
                                style={{ transform: `translate(${node.position.x}px, ${node.position.y}px)` }} // Apply initial position via transform
                                onContextMenu={(e) => { e.stopPropagation(); handleContextMenu(e, 'node', node.id); }}
                            >
                                <NodeComponent
                                    node={node}
                                    isSelected={selectedNodeId === node.id}
                                    onNodeSelect={handleNodeSelect}
                                    onDelete={deleteNode}
                                    onNodeDataChange={updateNodeData}
                                    isConnecting={!!connecting}
                                    connectingSourceHandle={connecting?.handle || null}
                                    isHandleCompatible={isHandleCompatible}
                                    nodeRef={() => {}} // No longer passing ref explicitly for transform handling
                                />
                            </div>
                        ))}
                    </div>
                </div>

                <ModernZoomControlsAndMinimap 
                    scale={scale}
                    zoomIn={() => setScale(s => s * 1.1)}
                    zoomOut={() => setScale(s => s / 1.1)}
                    zoomTo100={() => { setScale(1); setPan({x: 0, y: 0}); }}
                    zoomToFit={() => { setScale(1); setPan({x: 0, y: 0}); }}
                    autoLayout={autoLayoutNodes}
                />

                <RightSidebar 
                    selectedNode={selectedNode} 
                    onNodeDataChange={updateNodeData} 
                    mobileIsOpen={mobileTab === 'properties'}
                    onClose={() => setMobileTab(null)}
                />

                <div 
                    className={`mobile-drawer-overlay ${mobileTab ? 'open' : ''}`} 
                    onClick={() => setMobileTab(null)}
                />
                
                <BottomMobileNav activeTab={mobileTab} onTabChange={setMobileTab} />

                {contextMenu && (
                    <ContextMenu 
                        {...contextMenu} 
                        onClose={() => setContextMenu(null)} 
                        onAction={handleContextAction} 
                    />
                )}
            </div>
        </div>
        </AppProvider>
    </TooltipProvider>
  );
};

const root = createRoot(document.getElementById('root')!);
root.render(<App />);