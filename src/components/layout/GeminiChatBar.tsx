import React, { useState, useEffect, useRef, useCallback } from 'react';
import { GoogleGenAI, FunctionDeclaration, Type } from '@google/genai';
import { cn } from "../../lib/utils.ts";
import { Textarea } from "../ui/textarea.tsx";
import { ArrowUpIcon } from "lucide-react";
import { useAutoResizeTextarea } from '../../hooks/useAutoResizeTextarea.ts';
import { ChatMessage, NodeType } from '../../types/index.ts';
import { useAppContext } from '../../contexts/AppContext.tsx';
import { SearchIcon, SpinnerIcon } from '../icons/index.ts'; // ChatIcon removed as it's now in the IconNavigation
import { Button } from '../ui/button.tsx'; // Import Button for styling

interface GeminiChatBarProps {
    // FIX: Update prop signature to match the new callback in index.tsx.
    onAddNodeFromChat: (type: NodeType) => void;
}

export const GeminiChatBar: React.FC<GeminiChatBarProps> = ({ onAddNodeFromChat }) => {
    const { showGlobalStatus, openApiKeyDialog } = useAppContext();
    const [chatInput, setChatInput] = useState('');
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isSending, setIsSending] = useState(false);
    const [useSearchGrounding, setUseSearchGrounding] = useState(false);
    const chatHistoryRef = useRef<HTMLDivElement>(null);
    const { textareaRef, adjustHeight } = useAutoResizeTextarea({ minHeight: 40, maxHeight: 120 });

    useEffect(() => {
        if (chatHistoryRef.current) {
            chatHistoryRef.current.scrollTop = chatHistoryRef.current.scrollHeight;
        }
    }, [messages]);

    const addNodeFunctionDeclaration: FunctionDeclaration = {
        name: 'addGraphNode',
        description: 'Adds a new node of a specified type to the graph editor. Use this to help the user build their graph.',
        parameters: {
            type: Type.OBJECT,
            properties: {
                type: {
                    type: Type.STRING,
                    enum: ['imageAnalysis', 'textPrompt', 'imageGeneration', 'modifyImage', 'imagePreview', 'patternGenerator'],
                    description: 'The type of node to add. Must be one of the available node types.',
                },
            },
            required: ['type'],
        },
    };

    const handleSendChat = async () => {
        if (!chatInput.trim()) return;
        const userMessage = chatInput;
        setChatInput('');
        adjustHeight(true);
        setMessages(prev => [...prev, { type: 'user', text: userMessage }]);
        setIsSending(true);

        const apiKey = process.env.API_KEY;
        if (!apiKey) {
            showGlobalStatus('AIzaSyBe3j1QUG6YNpaDxhZDHgcJVhxtWS2c7uM', true);
            setIsSending(false);
            setMessages(prev => [...prev, { type: 'gemini', text: 'API key is missing.', isError: true }]);
            return;
        }

        try {
            const ai = new GoogleGenAI({ apiKey });

            const tools = [];
            if (useSearchGrounding) {
                tools.push({ googleSearch: {} });
            }
            tools.push({ functionDeclarations: [addNodeFunctionDeclaration] });

            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash',
                contents: userMessage, // Send only the user message as the prompt
                config: {
                    tools: tools.length > 0 ? tools : undefined,
                    // responseMimeType and responseSchema are NOT allowed with googleSearch or custom tools
                },
            });

            if (response.functionCalls && response.functionCalls.length > 0) {
                // Handle function calls
                for (const fc of response.functionCalls) {
                    if (fc.name === 'addGraphNode') {
                        const nodeType = fc.args.type as NodeType;
                        onAddNodeFromChat(nodeType);
                        setMessages(prev => [...prev, { type: 'gemini', text: `Added a ${nodeType} node to the graph.` }]);
                        // You could send a tool response back if the model expects further context
                        // const result = "Node added successfully.";
                        // await ai.models.sendToolResponse({ functionResponses: { id: fc.id, name: fc.name, response: { result } } });
                    }
                }
            } else {
                // Handle text response
                const geminiText = response.text;
                let groundingUrls: Array<{ uri: string, title: string }> = [];

                if (response.candidates?.[0]?.groundingMetadata?.groundingChunks) {
                    groundingUrls = response.candidates[0].groundingMetadata.groundingChunks.map((chunk: any) => {
                        // Assuming the structure from the guideline: [{"web": {"uri": "", "title": ""},  ... }]
                        if (chunk.web) {
                            return { uri: chunk.web.uri, title: chunk.web.title || chunk.web.uri };
                        }
                        // Also handle maps grounding if it were enabled
                        if (chunk.maps) {
                            return { uri: chunk.maps.uri, title: chunk.maps.title || chunk.maps.uri };
                        }
                        return null;
                    }).filter(Boolean) as Array<{ uri: string, title: string }>; // Filter out nulls and assert type
                }
                
                setMessages(prev => [...prev, { type: 'gemini', text: geminiText, groundingUrls: groundingUrls.length > 0 ? groundingUrls : undefined }]);
            }

        } catch (e: any) {
            console.error('Gemini Chat Error:', e);
            let errorMessage = 'An error occurred during generation.';
            if (e.message.includes("API key not valid")) {
                errorMessage = "Your API key is not valid. Please select a valid key.";
                await openApiKeyDialog();
            } else if (e.message.includes("Requested entity was not found.")) {
                errorMessage = "Requested entity was not found. This might indicate an issue with the API key or service. Please try selecting your API key again.";
                await openApiKeyDialog();
            } else {
                errorMessage = `Error: ${e.message}`;
            }
            showGlobalStatus(errorMessage, true);
            setMessages(prev => [...prev, { type: 'gemini', text: errorMessage, isError: true }]);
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
        <div className="flex flex-col h-full bg-sidebar rounded-br-[18px] rounded-tr-[18px] text-sidebar-fg">
            <div className="p-4 border-b border-sidebar-border text-lg font-medium">Gemini Chat</div>
            <div ref={chatHistoryRef} className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                {messages.length === 0 && (
                    <div className="text-center text-sidebar-muted-fg py-10">
                        Start a conversation with Gemini!
                        <p className="text-sm mt-1">Try asking to "Add an image analysis node" or "Explain Perlin noise".</p>
                    </div>
                )}
                {messages.map((msg, index) => (
                    <div key={index} className={cn("mb-4 flex", { "justify-end": msg.type === 'user' })}>
                        <div className={cn("max-w-[80%] p-3 rounded-lg", {
                            "bg-blue-600 text-white": msg.type === 'user',
                            "bg-gray-700 text-sidebar-fg": msg.type === 'gemini' && !msg.isError,
                            "bg-red-700 text-white": msg.type === 'gemini' && msg.isError,
                        })}>
                            <p className="font-semibold text-xs mb-1">{msg.type === 'user' ? 'You' : 'Gemini'}</p>
                            <p className="text-sm">{msg.text}</p>
                            {msg.isProcessing && <SpinnerIcon className="ml-2 inline-block" />}
                            {msg.groundingUrls && msg.groundingUrls.length > 0 && (
                                <div className="mt-2 text-xs text-blue-300">
                                    <p className="font-semibold mb-1">Sources:</p>
                                    {msg.groundingUrls.map((link, linkIndex) => (
                                        <a key={linkIndex} href={link.uri} target="_blank" rel="noopener noreferrer" className="block underline hover:text-blue-200 truncate" title={link.title}>
                                            {link.title}
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                ))}
            </div>
            <div className="p-4 border-t border-sidebar-border">
                <div className="flex items-center space-x-2 mb-2">
                    <input
                        type="checkbox"
                        id="useSearchGrounding"
                        checked={useSearchGrounding}
                        onChange={(e) => setUseSearchGrounding(e.target.checked)}
                        className="h-4 w-4 text-blue-600 rounded focus:ring-blue-500"
                    />
                    <label htmlFor="useSearchGrounding" className="text-sm text-sidebar-fg">Use Google Search Grounding</label>
                </div>
                <div className="flex items-end space-x-2">
                    <Textarea
                        ref={textareaRef}
                        placeholder="Message Gemini..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        rows={1}
                        className="flex-1 bg-gray-800 border-gray-600 text-white resize-none rounded-md p-2 custom-scrollbar"
                        disabled={isSending}
                        aria-label="Chat input with Gemini"
                    />
                    <Button onClick={handleSendChat} disabled={isSending || !chatInput.trim()} size="icon" className="bg-primary text-primary-foreground hover:bg-primary/90">
                        {isSending ? <SpinnerIcon className="animate-spin" /> : <ArrowUpIcon className="h-4 w-4" />}
                    </Button>
                </div>
            </div>
        </div>
    );
};