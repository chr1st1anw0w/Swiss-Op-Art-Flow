
import React, { useState, useCallback } from 'react';
import { Node, Edge, NodeState, NodeType } from '../types/index.ts';

const MAX_HISTORY_DEPTH = 50;
const NODE_WIDTH = 300; 
const NODE_HEIGHT = 200; 

export const useNodeGraph = (
    showGlobalStatus: (message: string, isError?: boolean) => void,
    openApiKeyDialog: () => Promise<void>
) => {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [edges, setEdges] = useState<Edge[]>([]);
  const [undoStack, setUndoStack] = useState<NodeState[]>([]);
  const [redoStack, setRedoStack] = useState<NodeState[]>([]);
  const [clipboard, setClipboard] = useState<Node | null>(null);

  const pushToHistory = useCallback((currentState: NodeState, newState: NodeState) => {
    setUndoStack((prev) => [...prev, currentState].slice(-MAX_HISTORY_DEPTH));
    setRedoStack([]);
    setNodes(newState.nodes);
    setEdges(newState.edges);
  }, []);

  const undo = useCallback(() => {
    if (undoStack.length === 0) return;
    const previousState = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRedoStack((prev) => [{ nodes, edges }, ...prev]);
    setNodes(previousState.nodes);
    setEdges(previousState.edges);
  }, [undoStack, nodes, edges]);

  const redo = useCallback(() => {
    if (redoStack.length === 0) return;
    const nextState = redoStack[0];
    setRedoStack((prev) => prev.slice(1));
    setUndoStack((prev) => [...prev, { nodes, edges }]);
    setNodes(nextState.nodes);
    setEdges(nextState.edges);
  }, [redoStack, nodes, edges]);
  
  const handleCompatibilityMap: { [sourceHandle: string]: string[] } = {
    'analysisText': ['receivedPrompt', 'prompt'],
    'prompt': ['prompt', 'receivedPrompt'],
    'image': ['imageToModify', 'imageToPreview', 'receivedImage'],
    'generatedImage': ['imageToModify', 'imageToPreview', 'receivedImage', 'elementImage'],
    'modifiedImage': ['imageToModify', 'imageToPreview', 'receivedImage'],
    'svgOutput': ['imageToPreview', 'receivedImage', 'elementImage'], 
  };

  const isHandleCompatible = useCallback((sourceHandle: string, targetHandle: string): boolean => {
    const compatibleTargets = handleCompatibilityMap[sourceHandle];
    return compatibleTargets ? compatibleTargets.includes(targetHandle) : false;
  }, []);

  const findSafePosition = (nodesToCheck: Node[], preferredX?: number, preferredY?: number) => {
      if (nodesToCheck.length === 0) return { x: preferredX || 200, y: preferredY || 150 };
      if (preferredX !== undefined && preferredY !== undefined) {
          return { x: preferredX, y: preferredY };
      }
      let maxX = -Infinity;
      nodesToCheck.forEach(n => {
          maxX = Math.max(maxX, n.position.x + NODE_WIDTH);
      });
      return { x: maxX + 50, y: 150 };
  };

  const resolveNodeOverlaps = useCallback((nodeId: string, currentPosition: {x: number, y: number}) => {
      const otherNodes = nodes.filter(n => n.id !== nodeId);
      let newX = currentPosition.x;
      let newY = currentPosition.y;
      let hasOverlap = true;
      let attempts = 0;
      const PADDING = 20;
      
      while (hasOverlap && attempts < 10) {
          hasOverlap = false;
          for (const other of otherNodes) {
              if (
                  newX < other.position.x + NODE_WIDTH + PADDING &&
                  newX + NODE_WIDTH > other.position.x - PADDING &&
                  newY < other.position.y + NODE_HEIGHT + PADDING &&
                  newY + NODE_HEIGHT > other.position.y - PADDING
              ) {
                  newY = other.position.y + NODE_HEIGHT + PADDING;
                  hasOverlap = true;
                  break; 
              }
          }
          attempts++;
      }
      return { x: newX, y: newY };
  }, [nodes]);

  const autoLayoutNodes = useCallback(() => {
    if (nodes.length === 0) return;
    const nodeLayers: Record<string, number> = {};
    nodes.forEach(n => { nodeLayers[n.id] = 0; });

    for(let i=0; i < nodes.length + 2; i++) {
        edges.forEach(edge => {
            const sourceLayer = nodeLayers[edge.source] || 0;
            if ((nodeLayers[edge.target] || 0) <= sourceLayer) {
                nodeLayers[edge.target] = sourceLayer + 1;
            }
        });
    }

    const layers: Record<number, Node[]> = {};
    Object.entries(nodeLayers).forEach(([nodeId, layer]) => {
        if (!layers[layer]) layers[layer] = [];
        const node = nodes.find(n => n.id === nodeId);
        if (node) layers[layer].push(node);
    });

    const LAYER_SPACING_X = 380; 
    const NODE_SPACING_Y = 250; 
    const START_X = 100;
    const START_Y = 100;
    const newNodes = nodes.map(n => ({ ...n }));

    Object.keys(layers).map(Number).sort((a,b) => a-b).forEach(layerNum => {
        const layerNodes = layers[layerNum];
        layerNodes.sort((a, b) => a.position.y - b.position.y);
        layerNodes.forEach((node, index) => {
            const targetNode = newNodes.find(n => n.id === node.id);
            if (targetNode) {
                targetNode.position = {
                    x: START_X + layerNum * LAYER_SPACING_X,
                    y: START_Y + index * NODE_SPACING_Y
                };
            }
        });
    });

    pushToHistory({ nodes, edges }, { nodes: newNodes, edges });
    showGlobalStatus('Layout optimized.', false);
  }, [nodes, edges, pushToHistory, showGlobalStatus]);


  const addNode = useCallback((type: NodeType, position?: { x: number; y: number }, sourceNodeId?: string, initialData?: any) => {
    const safePos = findSafePosition(nodes, position?.x, position?.y);
    
    const newNode: Node = {
      id: `${type}-${Date.now()}`,
      type: type,
      position: safePos,
      data: { label: '', inputs: {}, outputs: {}, processing: false, status: 'Ready', isError: false },
    };

    switch (type) {
        case 'imageAnalysis':
            newNode.data.label = 'Gemini Vision Analysis';
            newNode.data.inputs = { image: null, thinkingMode: false };
            newNode.data.outputs = { analysisText: '' };
            break;
        case 'textPrompt':
            newNode.data.label = 'Prompt Builder'; 
            newNode.data.inputs = { prompt: '', receivedPrompt: null, stylePreset: 'none' };
            newNode.data.outputs = { prompt: '' };
            break;
        case 'imageGeneration':
            newNode.data.label = 'Imagen 3 Generator'; 
            newNode.data.inputs = { prompt: null, aspectRatio: '1:1' };
            newNode.data.outputs = { generatedImage: null };
            break;
        case 'modifyImage':
            newNode.data.label = 'Modify Image';
            newNode.data.inputs = { prompt: '', receivedPrompt: null, image: null, imageToModify: null };
            newNode.data.outputs = { modifiedImage: null };
            break;
        case 'imagePreview':
            newNode.data.label = 'Preview Node';
            newNode.data.inputs = { imageToPreview: null };
            break;
        case 'patternGenerator':
            newNode.data.label = 'Pattern Generator';
            newNode.data.inputs = {
                prompt: '', layoutType: 'grid', rows: 5, columns: 5, elementSize: 30,
                spacingX: 20, spacingY: 20, offsetX: 0, offsetY: 0, offsetPattern: 'none', offsetAmount: 0,
                rotation: 0, randomness: 0.2, fillColor: '#60a5fa', strokeColor: '#3b82f6', strokeWidth: 1, opacity: 1, shapeType: 'circle',
            };
            newNode.data.outputs = { generatedImage: null };
            break;
        case 'radialArcs':
            newNode.data.label = 'Radial Arcs';
            newNode.data.inputs = { count: 24, radius: 120, innerRadius: 20, strokeWidth: 2, jitter: 0, startAngle: 0, endAngle: 360, color: '#f0f6fc' };
            newNode.data.outputs = { svgOutput: null };
            break;
        case 'diagonalDensity':
            newNode.data.label = 'Diagonal Density';
            newNode.data.inputs = { density: 20, angle: 45, thicknessMin: 1, thicknessMax: 5, gap: 10, width: 300, height: 300, color: '#f0f6fc' };
            newNode.data.outputs = { svgOutput: null };
            break;
        case 'chatAssistant':
            newNode.data.label = 'AI Assistant';
            newNode.data.inputs = { messages: [] };
            newNode.data.outputs = {};
            break;
    }

    if (initialData) {
        newNode.data.inputs = { ...newNode.data.inputs, ...initialData };
    }
    
    let newEdges = edges;
    if (sourceNodeId) {
        const sourceNode = nodes.find(n => n.id === sourceNodeId);
        if (sourceNode) {
            let compatibleSourceHandle: string | null = null;
            let compatibleTargetHandle: string | null = null;
            for (const outKey of Object.keys(sourceNode.data.outputs || {})) {
                const allowedInputs = handleCompatibilityMap[outKey];
                if (allowedInputs) {
                    for (const inKey of Object.keys(newNode.data.inputs)) {
                         if (allowedInputs.includes(inKey)) {
                             compatibleSourceHandle = outKey;
                             compatibleTargetHandle = inKey;
                             break;
                         }
                    }
                }
                if (compatibleSourceHandle) break;
            }
            if (compatibleSourceHandle && compatibleTargetHandle) {
                const newEdge: Edge = {
                    id: `edge-${sourceNodeId}-${compatibleSourceHandle}-${newNode.id}-${compatibleTargetHandle}-${Date.now()}`,
                    source: sourceNodeId, sourceHandle: compatibleSourceHandle,
                    target: newNode.id, targetHandle: compatibleTargetHandle,
                };
                newEdges = [...edges, newEdge];
            }
        }
    }

    const resolvedPos = resolveNodeOverlaps(newNode.id, newNode.position);
    newNode.position = resolvedPos;

    pushToHistory({ nodes, edges }, { nodes: [...nodes, newNode], edges: newEdges });
  }, [nodes, edges, pushToHistory, isHandleCompatible, resolveNodeOverlaps]);

  const updateNodeData = useCallback((id: string, keyOrData: any, value?: any, isLiveUpdate = false, forceHistory = false) => {
    let finalNodes = nodes;
    let historyChanged = false;
    finalNodes = nodes.map(node => {
        if (node.id === id) {
            const oldInputs = { ...node.data.inputs };
            const oldOutputs = { ...node.data.outputs };
            const updatedData = typeof keyOrData === 'object' ? { ...node.data, ...keyOrData } : { ...node.data, [keyOrData]: value };
            const newNode = { ...node, data: updatedData };
            historyChanged = JSON.stringify(oldInputs) !== JSON.stringify(newNode.data.inputs) || JSON.stringify(oldOutputs) !== JSON.stringify(newNode.data.outputs);
            return newNode;
        }
        return node;
    });
    
    // Propagate changes
    let propagatedNodes = finalNodes;
    nodes.forEach(node => {
        const updatedNode = finalNodes.find(n => n.id === node.id);
        if (updatedNode && JSON.stringify(node.data.outputs) !== JSON.stringify(updatedNode.data.outputs)) {
            edges.filter(edge => edge.source === updatedNode.id).forEach(edge => {
                const targetNode = propagatedNodes.find(n => n.id === edge.target);
                if (targetNode) {
                    propagatedNodes = propagatedNodes.map(n => 
                        n.id === targetNode.id ? { ...n, data: { ...n.data, inputs: { ...n.data.inputs, [edge.targetHandle]: updatedNode.data.outputs[edge.sourceHandle] } } } : n
                    );
                }
            });
        }
    });

    if (forceHistory) pushToHistory({ nodes, edges }, { nodes: propagatedNodes, edges: edges });
    else if (isLiveUpdate) setNodes(propagatedNodes);
    else if (historyChanged) pushToHistory({ nodes, edges }, { nodes: propagatedNodes, edges: edges });
  }, [nodes, edges, pushToHistory]);

  const deleteNode = useCallback((id: string) => {
    const newNodes = nodes.filter((n) => n.id !== id);
    const newEdges = edges.filter((e) => e.source !== id && e.target !== id);
    pushToHistory({ nodes, edges }, { nodes: newNodes, edges: newEdges });
  }, [nodes, edges, pushToHistory]);

  const addEdge = useCallback((sourceNodeId: string, sourceHandleId: string, targetNodeId: string, targetHandleId: string) => {
    const newEdges = edges.filter(
      (edge) => !(edge.target === targetNodeId && edge.targetHandle === targetHandleId)
    );
    const newEdge: Edge = {
      id: `edge-${sourceNodeId}-${sourceHandleId}-${targetNodeId}-${targetHandleId}-${Date.now()}`,
      source: sourceNodeId, sourceHandle: sourceHandleId,
      target: targetNodeId, targetHandle: targetHandleId,
    };
    let updatedNodes = nodes.map(node => {
        if (node.id === targetNodeId) {
            const sourceNode = nodes.find(n => n.id === sourceNodeId);
            if (sourceNode && sourceNode.data.outputs[sourceHandleId] !== undefined) {
                return { ...node, data: { ...node.data, inputs: { ...node.data.inputs, [targetHandleId]: sourceNode.data.outputs[sourceHandleId] } } };
            }
        }
        return node;
    });
    pushToHistory({ nodes: updatedNodes, edges }, { nodes: updatedNodes, edges: [...newEdges, newEdge] });
  }, [nodes, edges, pushToHistory]);

  const deleteEdge = useCallback((id: string) => {
    const deletedEdge = edges.find(e => e.id === id);
    const newEdges = edges.filter((e) => e.id !== id);
    let updatedNodes = nodes;
    if (deletedEdge) {
        updatedNodes = nodes.map(node => {
            if (node.id === deletedEdge.target) {
                return { ...node, data: { ...node.data, inputs: { ...node.data.inputs, [deletedEdge.targetHandle]: null } } };
            }
            return node;
        });
    }
    pushToHistory({ nodes: updatedNodes, edges }, { nodes: updatedNodes, edges: newEdges });
  }, [nodes, edges, pushToHistory]);

  // --- Context Menu Actions ---
  const copyNode = useCallback((id: string) => {
      const node = nodes.find(n => n.id === id);
      if (node) setClipboard(node);
  }, [nodes]);

  const pasteNode = useCallback((position: {x: number, y: number}) => {
      if (!clipboard) return;
      const newNode = {
          ...clipboard,
          id: `${clipboard.type}-${Date.now()}`,
          position: position,
          data: JSON.parse(JSON.stringify(clipboard.data))
      };
      const resolvedPos = resolveNodeOverlaps(newNode.id, position);
      newNode.position = resolvedPos;
      pushToHistory({ nodes, edges }, { nodes: [...nodes, newNode], edges });
  }, [clipboard, nodes, edges, pushToHistory, resolveNodeOverlaps]);

  const duplicateNode = useCallback((id: string) => {
      const node = nodes.find(n => n.id === id);
      if (node) {
          const offsetPos = { x: node.position.x + 40, y: node.position.y + 40 };
          const newNode = {
              ...node,
              id: `${node.type}-${Date.now()}`,
              position: offsetPos,
              data: JSON.parse(JSON.stringify(node.data))
          };
          const resolvedPos = resolveNodeOverlaps(newNode.id, offsetPos);
          newNode.position = resolvedPos;
          pushToHistory({ nodes, edges }, { nodes: [...nodes, newNode], edges });
      }
  }, [nodes, edges, pushToHistory, resolveNodeOverlaps]);

  const disconnectNode = useCallback((id: string) => {
      const newEdges = edges.filter(e => e.source !== id && e.target !== id);
      pushToHistory({ nodes, edges }, { nodes, edges: newEdges });
  }, [nodes, edges, pushToHistory]);

  const saveGraphToLocalStorage = useCallback(() => {
    try { localStorage.setItem('nodeGraphState', JSON.stringify({ nodes, edges })); showGlobalStatus('Graph saved!', false); }
    catch (error) { showGlobalStatus('Failed to save graph.', true); }
  }, [nodes, edges, showGlobalStatus]);

  const loadGraphFromLocalStorage = useCallback(() => {
    try {
      const savedState = localStorage.getItem('nodeGraphState');
      if (savedState) {
        const graphState: NodeState = JSON.parse(savedState);
        pushToHistory({ nodes, edges }, graphState);
        showGlobalStatus('Graph loaded!', false);
      } else { showGlobalStatus('No saved graph found.', true); }
    } catch (error) { showGlobalStatus('Failed to load graph.', true); }
  }, [nodes, edges, pushToHistory, showGlobalStatus]);

  const exportGraphAsJson = useCallback(() => {
    const jsonString = JSON.stringify({ nodes, edges }, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `gemini-flow-graph_${Date.now()}.json`; a.click();
    URL.revokeObjectURL(url);
    showGlobalStatus('Graph exported as JSON.', false);
  }, [nodes, edges, showGlobalStatus]);

  const importGraphFromJson = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const graphState: NodeState = JSON.parse(e.target?.result as string);
          pushToHistory({ nodes, edges }, { nodes: graphState.nodes, edges: graphState.edges });
          showGlobalStatus('Graph imported successfully!', false);
        } catch (error) { showGlobalStatus('Failed to import: Invalid JSON.', true); }
      };
      reader.readAsText(file);
    }
  }, [nodes, edges, pushToHistory, showGlobalStatus]);

  const loadPreset = useCallback((presetState: NodeState) => {
      const timestamp = Date.now();
      const safePos = findSafePosition(nodes);
      let minX = Infinity, minY = Infinity;
      presetState.nodes.forEach(n => {
          minX = Math.min(minX, n.position.x);
          minY = Math.min(minY, n.position.y);
      });

      const newNodes = presetState.nodes.map(n => ({
          ...n, 
          id: n.id.includes('-') ? `${n.id.split('-')[0]}-${timestamp}-${Math.random().toString(36).substr(2,5)}` : `${n.id}-${timestamp}`,
          position: {
              x: n.position.x - minX + safePos.x,
              y: n.position.y - minY + safePos.y
          }
      }));
      
      const idMap: {[key: string]: string} = {};
      presetState.nodes.forEach((n, i) => { idMap[n.id] = newNodes[i].id; });

      const newEdges = presetState.edges.map(e => ({
          ...e,
          id: `edge-${idMap[e.source]}-${e.sourceHandle}-${idMap[e.target]}-${e.targetHandle}-${timestamp}`,
          source: idMap[e.source], target: idMap[e.target]
      }));

      pushToHistory({ nodes, edges }, { nodes: [...nodes, ...newNodes], edges: [...edges, ...newEdges] });
  }, [nodes, edges, pushToHistory, showGlobalStatus, findSafePosition]);

  return {
    nodes, edges, undoStack, redoStack,
    addNode, deleteNode, updateNodeData, addEdge, deleteEdge,
    undo, redo, saveGraphToLocalStorage, loadGraphFromLocalStorage,
    exportGraphAsJson, importGraphFromJson, isHandleCompatible,
    loadPreset, resolveNodeOverlaps, autoLayoutNodes,
    copyNode, pasteNode, duplicateNode, disconnectNode
  };
};
