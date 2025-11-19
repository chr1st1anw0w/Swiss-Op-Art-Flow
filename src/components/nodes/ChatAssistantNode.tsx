
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, FunctionDeclaration, Type } from '@google/genai';
import { Node, NodeType, ChatMessage } from '../../types/index.ts';
import { useAppContext } from '../../contexts/AppContext.tsx';
import { SpinnerIcon, ArrowUpIcon } from '../icons/index.ts';

interface ChatAssistantNodeProps {
    node: Node;
    onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
}

export const ChatAssistantNode: React.FC<ChatAssistantNodeProps> = ({ node, onNodeDataChange }) => {
    const { showGlobalStatus, openApiKeyDialog, addNode } = useAppContext();
    const [chatInput, setChatInput] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>(node.data.inputs.messages || []);
    const [isSending, setIsSending] = useState(false);
    const chatHistoryRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        onNodeDataChange(node.id, 'inputs', { ...node.data.inputs, messages });
    }, [messages, node.id]);

    useEffect(() => {
        if (chatHistoryRef.current) {
            chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
        }
    }, [messages]);

    const addNodeFunctionDeclaration: FunctionDeclaration = {
        name: 'addGraphNode',
        description: 'Adds a new node of a specified type to the graph editor. Use this to help the user build their graph. You can also specify initial parameters.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                type: {
                    type: Type.STRING,
                    enum: ['imageAnalysis', 'textPrompt', 'imageGeneration', 'modifyImage', 'imagePreview', 'patternGenerator', 'radialArcs', 'diagonalDensity'],
                    description: 'The type of node to add.',
                },
                parameters: {
                    type: Type.OBJECT,
                    description: "Optional parameters to initialize the node with. For radialArcs: count, radius, innerRadius. For patternGenerator: rows, columns, shapeType. For diagonalDensity: density, angle.",
                    properties: {
                        count: { type: Type.NUMBER },
                        radius: { type: Type.NUMBER },
                        innerRadius: { type: Type.NUMBER },
                        density: { type: Type.NUMBER },
                        angle: { type: Type.NUMBER },
                        rows: { type: Type.NUMBER },
                        columns: { type: Type.NUMBER },
                        shapeType: { type: Type.STRING },
                        prompt: { type: Type.STRING }
                    }
                }
            },
            required: ['type'],
        },
    };

    const handleSendChat = async () => {
        if (!chatInput.trim()) return;
        const userMessage = chatInput;
        setChatInput('');
        setMessages(prev => [...prev, { type: 'user', text: userMessage }]);
        setIsSending(true);

        const apiKey = process.env.API_KEY;
        if (!apiKey) {
            showGlobalStatus('API key required.', true);
            await openApiKeyDialog();
            setIsSending(false);
            return;
        }

        try {
            const ai = new GoogleGenAI({ apiKey });
            const tools = [{ functionDeclarations: [addNodeFunctionDeclaration] }];

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: userMessage,
                config: { tools },
            });

            if (response.functionCalls && response.functionCalls.length > 0) {
                for (const fc of response.functionCalls) {
                    if (fc.name === 'addGraphNode') {
                        const nodeType = fc.args.type as NodeType;
                        const params = fc.args.parameters;
                        
                        const nodePos = { x: node.position.x + 350, y: node.position.y }; 
                        addNode(nodeType, nodePos, node.id, params); 
                        
                        setMessages(prev => [...prev, { type: 'gemini', text: `Added a ${nodeType} node${params ? ' with parameters.' : '.'}` }]);
                    }
                }
            } else {
                setMessages(prev => [...prev, { type: 'gemini', text: response.text || 'I processed that.' }]);
            }
        } catch (e: any) {
            console.error(e);
            setMessages(prev => [...prev, { type: 'gemini', text: `Error: ${e.message}`, isError: true }]);
        } finally {
            setIsSending(false);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey && !isSending) {
            e.preventDefault();
            handleSendChat();
        }
    };

    return (
        <div className="flex flex-col h-[300px]">
            <div ref={chatHistoryRef} className="flex-1 overflow-y-auto p-2 custom-scrollbar bg-[#0d1117] border-b border-gray-700">
                {messages.length === 0 && (
                    <div className="text-center text-gray-500 py-4 text-xs">
                        Ask me to "Add a radial node with 50 rays"...
                    </div>
                )}
                {messages.map((msg, index) => (
                    <div key={index} className={`mb-2 flex ${msg.type === 'user' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[85%] p-2 rounded text-xs ${
                            msg.type === 'user' ? 'bg-blue-600 text-white' : 
                            msg.isError ? 'bg-red-900/50 text-red-200' : 'bg-gray-700 text-gray-200'
                        }`}>
                            {msg.text}
                        </div>
                    </div>
                ))}
                {isSending && <div className="text-gray-500 text-xs ml-2"><SpinnerIcon /> Thinking...</div>}
            </div>
            <div className="p-2 bg-[#161b22]">
                <div className="flex items-end gap-2">
                    <textarea
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        onMouseDown={(e) => e.stopPropagation()}
                        placeholder="Chat with Gemini..."
                        className="flex-1 bg-gray-800 border border-gray-600 text-white text-xs rounded p-2 resize-none focus:outline-none focus:border-blue-500 h-16 custom-scrollbar"
                    />
                    <button 
                        onClick={handleSendChat} 
                        disabled={isSending || !chatInput.trim()}
                        className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded disabled:opacity-50"
                        onMouseDown={(e) => e.stopPropagation()}
                    >
                        {isSending ? <SpinnerIcon className="w-4 h-4" /> : <ArrowUpIcon className="w-4 h-4" />}
                    </button>
                </div>
            </div>
        </div>
    );
};
