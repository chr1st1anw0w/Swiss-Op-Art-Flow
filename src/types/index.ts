
export interface NodeData {
  label: string;
  inputs: { [key: string]: any };
  outputs: { [key: string]: any };
  processing: boolean;
  status: string;
  isError: boolean;
}

export type NodeType = 
  | 'imageAnalysis' 
  | 'textPrompt' 
  | 'imageGeneration' 
  | 'modifyImage' 
  | 'imagePreview' 
  | 'patternGenerator'
  | 'radialArcs'
  | 'diagonalDensity'
  | 'chatAssistant'; // New

export interface Node {
  id: string;
  type: NodeType;
  position: { x: number; y: number };
  data: NodeData;
}

export interface Edge {
  id:string;
  source: string;
  sourceHandle: string;
  target: string;
  targetHandle: string;
}

export interface NodeState {
    nodes: Node[];
    edges: Edge[];
}

export interface ChatMessage {
  type: 'user' | 'gemini';
  text: string;
  isProcessing?: boolean;
  isError?: boolean;
  groundingUrls?: Array<{ uri: string, title: string }>;
}
