
import React, { useCallback, useEffect, useState, useRef } from 'react';
import { GoogleGenAI, Modality } from '@google/genai';
import { Node } from '../../types/index.ts';
import { useAppContext } from '../../contexts/AppContext.tsx';
import { MagicWandIcon, SpinnerIcon } from '../icons/index.ts';

async function blobToBase64(blob: Blob): Promise<string> {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => typeof reader.result === 'string' ? resolve(reader.result.split(',')[1]) : reject(new Error('Failed to convert blob to base64.'));
        reader.onerror = reject;
        reader.readAsDataURL(blob);
    });
}

const generatePatternSvg = (
    nodeId: string,
    params: any,
    elementImage: { src: string; type: string; } | null
): string => {
    const {
        layoutType,
        rows, columns, elementSize, spacingX, spacingY,
        offsetX, offsetY, offsetPattern, offsetAmount,
        radialRings, radialElementsPerRing, radialStartAngle, radialRingSpacing,
        spiralTurns, spiralTightness, spiralStartRadius, spiralElements,
        rotation, randomness,
        fillColor, strokeColor, strokeWidth, opacity,
        shapeType
    } = params;

    let svgElements = '';
    let boundsMinX = Infinity, boundsMinY = Infinity, boundsMaxX = -Infinity, boundsMaxY = -Infinity;
    const elementsToDraw: { x: number, y: number, rot: number }[] = [];

    // Helper to add element position and update overall bounds
    const addElementPosition = (centerX: number, centerY: number, rot: number) => {
        elementsToDraw.push({ x: centerX, y: centerY, rot });
        const halfSize = elementSize / 2;
        // Simple bounding box for elements, assuming elements are roughly centered at (centerX, centerY)
        boundsMinX = Math.min(boundsMinX, centerX - halfSize);
        boundsMinY = Math.min(boundsMinY, centerY - halfSize);
        boundsMaxX = Math.max(boundsMaxX, centerX + halfSize);
        boundsMaxY = Math.max(boundsMaxY, centerY + halfSize);
    };

    if (layoutType === 'grid') {
        const initialStartX = 0; // Relative start
        const initialStartY = 0; // Relative start
        for (let r = 0; r < rows; r++) {
            for (let c = 0; c < columns; c++) {
                let elementCenterX = initialStartX + c * (elementSize + spacingX);
                let elementCenterY = initialStartY + r * (elementSize + spacingY);

                elementCenterX += offsetX;
                elementCenterY += offsetY;

                if (offsetPattern === 'checkerboard') {
                    if ((r + c) % 2 === 1) {
                        elementCenterX += offsetAmount;
                        elementCenterY += offsetAmount;
                    }
                } else if (offsetPattern === 'rowShift') {
                    elementCenterX += r * offsetAmount;
                } else if (offsetPattern === 'columnShift') {
                    elementCenterY += c * offsetAmount;
                }

                if (randomness > 0) {
                    elementCenterX += (Math.random() - 0.5) * randomness * elementSize;
                    elementCenterY += (Math.random() - 0.5) * randomness * elementSize;
                }
                addElementPosition(elementCenterX, elementCenterY, rotation);
            }
        }
    } else if (layoutType === 'radial') {
        const totalElements = radialRings * radialElementsPerRing + (radialRings > 0 && radialElementsPerRing > 0 ? 1 : 0); // Include center if any rings
        const estimatedMaxRadius = (radialRings > 0 ? radialRings * radialRingSpacing : 0) + elementSize;
        const center = { x: estimatedMaxRadius + elementSize, y: estimatedMaxRadius + elementSize }; // Ensure center is dynamically sized

        if (radialRings === 0 && radialElementsPerRing > 0) { // Single point, but if elements per ring is specified, means one central element
            addElementPosition(center.x, center.y, rotation);
        } else {
            // Add central element if rings exist or elements per ring is set (for a single central element scenario)
            if (radialRings >= 1 || (radialRings === 0 && radialElementsPerRing > 0)) {
                addElementPosition(center.x, center.y, rotation);
            }

            for (let r = 1; r <= radialRings; r++) {
                const currentRadius = r * radialRingSpacing;
                const actualElementsInRing = radialElementsPerRing;
                for (let i = 0; i < actualElementsInRing; i++) {
                    const angle = (radialStartAngle + (360 / actualElementsInRing) * i) * (Math.PI / 180);
                    let elementCenterX = center.x + currentRadius * Math.cos(angle);
                    let elementCenterY = center.y + currentRadius * Math.sin(angle);
                    
                    if (randomness > 0) {
                        elementCenterX += (Math.random() - 0.5) * randomness * elementSize;
                        elementCenterY += (Math.random() - 0.5) * randomness * elementSize;
                    }
                    addElementPosition(elementCenterX, elementCenterY, rotation);
                }
            }
        }
    } else if (layoutType === 'spiral') {
        const estimatedMaxRadius = spiralStartRadius + spiralTightness * (spiralElements * 0.1 * spiralTurns / (2 * Math.PI));
        const center = { x: estimatedMaxRadius + elementSize, y: estimatedMaxRadius + elementSize }; // Adjust center based on max spiral extent
        
        for (let i = 0; i < spiralElements; i++) {
            const angle = 0.1 * i * (360 / spiralElements) * spiralTurns * (Math.PI / 180); // Angle increases
            const currentRadius = spiralStartRadius + spiralTightness * angle / (2 * Math.PI); // Radius increases linearly with angle
            
            let elementCenterX = center.x + currentRadius * Math.cos(angle);
            let elementCenterY = center.y + currentRadius * Math.sin(angle);

            if (randomness > 0) {
                elementCenterX += (Math.random() - 0.5) * randomness * elementSize;
                elementCenterY += (Math.random() - 0.5) * randomness * elementSize;
            }
            addElementPosition(elementCenterX, elementCenterY, rotation);
        }
    }

    // Default bounds if no elements were added (e.g., all counts are zero) or to prevent zero width/height
    if (boundsMinX === Infinity || isNaN(boundsMinX)) {
        boundsMinX = -elementSize; boundsMinY = -elementSize; boundsMaxX = elementSize; boundsMaxY = elementSize;
    }

    // Add padding around the calculated bounds
    const padding = elementSize * 0.75; // More generous padding
    const viewBoxX = boundsMinX - padding;
    const viewBoxY = boundsMinY - padding;
    const viewBoxWidth = (boundsMaxX - boundsMinX) + 2 * padding;
    const viewBoxHeight = (boundsMaxY - boundsMinY) + 2 * padding;
    
    // Render elements
    elementsToDraw.forEach(({ x, y, rot }) => {
        const transform = `translate(${x}, ${y}) rotate(${rot})`;
        if (elementImage && elementImage.src) {
            svgElements += `<image href="${elementImage.src}" x="${-elementSize / 2}" y="${-elementSize / 2}" width="${elementSize}" height="${elementSize}" transform="${transform}" opacity="${opacity}" />`;
        } else {
            switch (shapeType) {
                case 'circle':
                    svgElements += `<circle cx="0" cy="0" r="${elementSize / 2}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" transform="${transform}" opacity="${opacity}" />`;
                    break;
                case 'square':
                    svgElements += `<rect x="${-elementSize / 2}" y="${-elementSize / 2}" width="${elementSize}" height="${elementSize}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" transform="${transform}" opacity="${opacity}" />`;
                    break;
                case 'triangle': {
                    // Equilateral triangle
                    const h = elementSize * (Math.sqrt(3) / 2); // Height of the triangle
                    const r = h / 2; // Distance from centroid to base mid-point
                    const R = elementSize / Math.sqrt(3); // Distance from centroid to vertex
                    const points = `0,-${R} ${elementSize / 2},${r} -${elementSize / 2},${r}`;
                    svgElements += `<polygon points="${points}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" transform="${transform}" opacity="${opacity}" />`;
                    break;
                }
                case 'hexagon': {
                    const hexRadius = elementSize / 2;
                    let hexPoints = '';
                    for (let i = 0; i < 6; i++) {
                        hexPoints += `${hexRadius * Math.cos(Math.PI / 3 * i)},${hexRadius * Math.sin(Math.PI / 3 * i)} `;
                    }
                    svgElements += `<polygon points="${hexPoints}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" transform="${transform}" opacity="${opacity}" />`;
                    break;
                }
                default:
                    svgElements += `<circle cx="0" cy="0" r="${elementSize / 2}" fill="${fillColor}" stroke="${strokeColor}" stroke-width="${strokeWidth}" transform="${transform}" opacity="${opacity}" />`;
                    break;
            }
        }
    });

    return `<svg width="${viewBoxWidth}" height="${viewBoxHeight}" viewBox="${viewBoxX} ${viewBoxY} ${viewBoxWidth} ${viewBoxHeight}" xmlns="http://www.w3.org/2000/svg" aria-labelledby="patternTitle-${nodeId}" role="img">
                <title id="patternTitle-${nodeId}">Generated ${layoutType} pattern</title>
                <rect x="${viewBoxX}" y="${viewBoxY}" width="${viewBoxWidth}" height="${viewBoxHeight}" fill="#1a1b1e" /> <!-- Background to ensure visibility -->
                ${svgElements}
            </svg>`;
};

interface PatternGeneratorNodeProps {
    node: Node;
    onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
    isConnecting: boolean;
    connectingSourceHandle: string | null;
    isHandleCompatible: (sourceHandle: string, targetHandle: string) => boolean;
}

export const PatternGeneratorNode: React.FC<PatternGeneratorNodeProps> = ({ node, onNodeDataChange, isConnecting, connectingSourceHandle, isHandleCompatible }) => {
    const { showGlobalStatus, openApiKeyDialog } = useAppContext();
    const [aiSuggestions, setAiSuggestions] = useState<string[]>([]);
    const [isSuggesting, setIsSuggesting] = useState(false);
    const [isGeneratingElementImage, setIsGeneratingElementImage] = useState(false);
    const previewDebounceTimeout = useRef<number | null>(null);
    const suggestionDebounceTimeout = useRef<number | null>(null);

    const params = node.data.inputs;

    const updateParam = useCallback((key: string, value: any) => {
        onNodeDataChange(node.id, 'inputs', { ...params, [key]: value });
    }, [node.id, params, onNodeDataChange]);

    const handleInputHandleMouseMove = useCallback((e: React.MouseEvent) => {
        if (isConnecting && connectingSourceHandle && isHandleCompatible(connectingSourceHandle, (e.currentTarget as HTMLElement).dataset.handleId!)) {
            e.currentTarget.classList.add('handle-hover-active');
        }
    }, [isConnecting, connectingSourceHandle, isHandleCompatible]);

    const handleInputHandleMouseLeave = useCallback((e: React.MouseEvent) => {
        e.currentTarget.classList.remove('handle-hover-active');
    }, []);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            onNodeDataChange(node.id, { processing: true, status: 'Reading custom image...', isError: false });
            try {
                const base64 = await blobToBase64(file);
                updateParam('elementImage', { src: `data:${file.type};base64,${base64}`, type: file.type });
                onNodeDataChange(node.id, { status: 'Custom image ready.', processing: false });
            } catch (e: any) {
                onNodeDataChange(node.id, { status: `Error reading image: ${e.message}`, isError: true, inputs: { ...params, elementImage: null }, processing: false });
            }
        } else {
            updateParam('elementImage', null);
        }
    };

    const generatePreview = useCallback(() => {
        const svg = generatePatternSvg(node.id, params, params.elementImage);
        onNodeDataChange(node.id, { outputs: { ...node.data.outputs, generatedImage: { src: `data:image/svg+xml;base64,${btoa(svg)}`, type: 'image/svg+xml' } } }, true);
    }, [node.id, params, onNodeDataChange, node.data.outputs]);

    useEffect(() => {
        // Debounce preview generation
        if (previewDebounceTimeout.current) clearTimeout(previewDebounceTimeout.current);
        previewDebounceTimeout.current = window.setTimeout(generatePreview, 100); // Small delay for smoother slider interaction
        return () => { if (previewDebounceTimeout.current) clearTimeout(previewDebounceTimeout.current); };
    }, [params, generatePreview]); // Regenerate preview whenever parameters change

    // Handle incoming image or text prompt from other nodes
    useEffect(() => {
        // Only update if receivedImage has a value AND it's different from the current elementImage
        if (params.receivedImage !== null && JSON.stringify(params.receivedImage) !== JSON.stringify(params.elementImage)) {
            updateParam('elementImage', params.receivedImage);
        }
    }, [params.receivedImage, params.elementImage, updateParam]);

    useEffect(() => {
        // Only update if receivedPrompt has a value AND it's different from the current prompt
        if (params.receivedPrompt !== null && params.receivedPrompt !== params.prompt) {
            updateParam('prompt', params.receivedPrompt);
        }
    }, [params.receivedPrompt, params.prompt, updateParam]);

    const fetchAISuggestions = useCallback(async (currentPrompt: string) => {
        if (!currentPrompt || currentPrompt.trim().length < 3) { setAiSuggestions([]); return; }
        const apiKey = process.env.API_KEY; if (!apiKey) {
            console.warn('API key is not configured for PatternGeneratorNode suggestions.');
            return;
        }
        setIsSuggesting(true); setAiSuggestions([]);
        try {
            const ai = new GoogleGenAI({ apiKey });
            // Updated prompt to explicitly ask for shapes
            const prompt = `Analyze this pattern description: "${currentPrompt}". Suggest 3 distinct variations. 
            If the description implies a specific geometry, suggest shapes (Circle, Square, Triangle, Hexagon). 
            If it implies style/color, suggest keywords.
            Return ONLY the 3 terms separated by a pipe character (|). Example: "Triangle|Neon Blue|Radial"`;
            
            const response = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
            setAiSuggestions(response.text.split('|').map(s => s.trim()).filter(Boolean));
        } catch (error) {
            console.error('Error fetching pattern suggestions:', error);
            showGlobalStatus(`Error getting suggestions: ${error instanceof Error ? error.message : 'Unknown error'}`, true);
            setAiSuggestions([]);
        } finally {
            setIsSuggesting(false);
        }
    }, [showGlobalStatus]);

    const handlePromptChange = (event: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newPrompt = event.target.value;
        updateParam('prompt', newPrompt);
        if (suggestionDebounceTimeout.current) clearTimeout(suggestionDebounceTimeout.current);
        suggestionDebounceTimeout.current = window.setTimeout(() => fetchAISuggestions(newPrompt), 1000);
    };

    const handleSuggestionClick = (suggestion: string) => {
        // Smart Apply: Check if suggestion matches a shape type
        const cleanSuggestion = suggestion.replace(/[^a-zA-Z ]/g, "").trim().toLowerCase();
        const validShapes = ['circle', 'square', 'triangle', 'hexagon'];
        
        if (validShapes.includes(cleanSuggestion)) {
            // Apply Shape directly
            updateParam('shapeType', cleanSuggestion);
            // Optionally also append to prompt for context, or just notify user via status
            showGlobalStatus(`Applied shape: ${cleanSuggestion}`, false);
        } else {
            // Append to prompt as style/description
            const newPrompt = ((params.prompt || '').trim() + ' ' + suggestion).trim();
            updateParam('prompt', newPrompt);
        }
        setAiSuggestions([]);
    };

    const generateElementImageFromPrompt = async () => {
        const apiKey = process.env.API_KEY;
        if (!apiKey) {
            showGlobalStatus('API key is not configured. Please add your API key.', true);
            await openApiKeyDialog();
            return;
        }
        if (!params.prompt || params.prompt.trim() === '') {
            showGlobalStatus('Please enter a prompt to generate an element image.', true);
            return;
        }

        setIsGeneratingElementImage(true);
        onNodeDataChange(node.id, { processing: true, status: 'Generating element image...', isError: false });

        try {
            const ai = new GoogleGenAI({ apiKey });
            const response = await ai.models.generateImages({
                model: 'imagen-4.0-generate-001',
                prompt: `A small, simple and distinct object, suitable for repetition in a pattern, based on: ${params.prompt}`,
                config: { numberOfImages: 1, outputMimeType: 'image/png', aspectRatio: '1:1' },
            });

            const images = response.generatedImages;
            if (!images || images.length === 0) throw new Error('No images were generated. The prompt may have been blocked.');

            const base64ImageBytes = images[0].image.imageBytes;
            updateParam('elementImage', { src: `data:image/png;base64,${base64ImageBytes}`, type: 'image/png' });
            onNodeDataChange(node.id, { status: 'Element image generated.', processing: false });
        } catch (e: any) {
            console.error('Pattern Generator Node Error (Element Image):', e);
            let errorMessage = 'An unexpected error occurred during element image generation.';
            if (e.message.includes("API key not valid")) {
                errorMessage = "Your API key is not valid. Please select a valid key.";
                await openApiKeyDialog();
            } else if (e.message.includes("Requested entity was not found.")) {
                errorMessage = "Requested entity was not found. This might indicate an issue with the API key or service. Please try selecting your API key again.";
                await openApiKeyDialog();
            } else if (e.message.includes("400 Bad Request") || e.message.includes("bad request")) {
                errorMessage = "Bad request to API for element image. Check your prompt or inputs for invalid content.";
            } else if (e.message.includes("429 Too Many Requests")) {
                errorMessage = "Too many requests for element image. Please wait a moment and try again.";
            } else if (e.message.includes("500 Internal Server Error")) {
                errorMessage = "API internal server error during element image generation. Please try again later.";
            } else if (e.message.includes("content blocked")) {
                errorMessage = "Element image content blocked due to safety concerns. Please adjust your prompt.";
            } else {
                errorMessage = `Error generating element image: ${e.message}`;
            }
            showGlobalStatus(errorMessage, true);
            onNodeDataChange(node.id, { status: errorMessage, isError: true });
        } finally {
            setIsGeneratingElementImage(false);
            onNodeDataChange(node.id, 'processing', false);
        }
    };

    return (
        <div className="relative">
            <div id={`${node.id}-input-receivedImage`} data-node-id={node.id} data-handle-id="receivedImage" data-handle-type="input" className="handle handle-input left-[-10px]" style={{ top: '80px' }} onMouseMove={handleInputHandleMouseMove} onMouseLeave={handleInputHandleMouseLeave} role="button" aria-label="Input: Custom Element Image" title="Input: Custom Element Image"></div>
            <div id={`${node.id}-input-receivedPrompt`} data-node-id={node.id} data-handle-id="receivedPrompt" data-handle-type="input" className="handle handle-input left-[-10px]" style={{ top: '220px' }} onMouseMove={handleInputHandleMouseMove} onMouseLeave={handleInputHandleMouseLeave} role="button" aria-label="Input: Text Prompt" title="Input: Text Prompt"></div>
            <div id={`${node.id}-output-generatedImage`} className="handle handle-output right-[-10px]" style={{ top: '80px' }} data-node-id={node.id} data-handle-id="generatedImage" data-handle-type="output" role="button" aria-label="Output: Generated Image" title="Output: Generated Image"></div>

            <div className="flex space-x-2 mb-2">
                <div className="w-1/2">
                    <p className="block text-xs text-gray-400 mb-1">Preview:</p>
                    <div className="w-full h-[120px] bg-[#1a1b1e] border border-gray-600 rounded-md flex items-center justify-center overflow-hidden">
                        {node.data.outputs.generatedImage?.src ? (
                            <img src={node.data.outputs.generatedImage.src} alt="Pattern Preview" className="max-w-full max-h-full object-contain" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}/>
                        ) : (
                            <p className="text-xs text-gray-500 text-center p-1">Generating preview...</p>
                        )}
                    </div>
                </div>
                <div className="w-1/2">
                    <p className="block text-xs text-gray-400 mb-1">Custom Element:</p>
                    <div className="w-full h-[120px] bg-[#1a1b1e] border border-gray-600 rounded-md flex items-center justify-center overflow-hidden">
                        {params.elementImage?.src ? (
                            <img src={params.elementImage.src} alt="Element" className="max-w-full max-h-full object-contain" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()}/>
                        ) : (
                            <p className="text-xs text-gray-500 text-center p-1">No Custom Element</p>
                        )}
                    </div>
                    <input id={`${node.id}-element-image-upload`} type="file" accept="image/png,image/svg+xml,image/jpeg" onChange={handleFileChange} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="block w-full text-xs text-gray-400 file:mr-2 file:py-1 file:px-2 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-blue-500 file:text-white hover:file:bg-blue-600 mt-1" aria-label="Upload custom element image" />
                    <button onClick={generateElementImageFromPrompt} disabled={isGeneratingElementImage || node.data.processing || !params.prompt} className="mt-1 w-full bg-blue-600 hover:bg-blue-700 text-white text-xs py-1 px-2 rounded-md disabled:opacity-50 flex items-center justify-center" onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} aria-label={isGeneratingElementImage ? 'Generating element...' : 'Generate Element (AI)'}>
                        {isGeneratingElementImage ? <SpinnerIcon className="mr-1" /> : <MagicWandIcon className="mr-1" />} {isGeneratingElementImage ? 'Generating...' : 'Generate Element (AI)'}
                    </button>
                </div>
            </div>

            <label htmlFor={`${node.id}-prompt`} className="block text-xs text-gray-400 mb-1">Prompt (for AI):</label>
            <textarea id={`${node.id}-prompt`} className="w-full bg-[#2a2b2e] border border-gray-600 rounded-md p-2 text-xs text-white resize-y min-h-[40px]" value={params.prompt || ''} onChange={handlePromptChange} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} placeholder="Describe desired pattern elements or style for AI suggestions..." aria-label="Pattern description prompt input" />
            <div className="mt-2 min-h-[24px]" aria-live="polite">
                {isSuggesting && <p className="text-xs text-gray-400 animate-pulse">Generating AI ideas...</p>}
                {!isSuggesting && aiSuggestions.length > 0 && (
                    <div className="flex flex-wrap gap-2" role="group" aria-label="Pattern suggestions">
                        {aiSuggestions.map((s, i) => (
                            <button key={i} onClick={() => handleSuggestionClick(s)} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="flex items-center bg-gray-600 hover:bg-gray-500 text-white text-xs py-1 px-2 rounded-full transition-colors" aria-label={`Suggest: ${s}`}>
                                <MagicWandIcon className="mr-1" />{s}
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <hr className="border-gray-700 my-3" />

            {/* New Layout Type Selector */}
            <div className="mb-4">
                <label htmlFor={`${node.id}-layout-type`} className="block text-xs text-gray-400 mb-1">Layout Type:</label>
                <select id={`${node.id}-layout-type`} value={params.layoutType} onChange={(e) => updateParam('layoutType', e.target.value)} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full bg-[#2a2b2e] border border-gray-600 rounded-md p-1 text-xs text-white">
                    <option value="grid">Grid</option>
                    <option value="radial">Radial</option>
                    <option value="spiral">Spiral</option>
                </select>
            </div>

            <div className="grid grid-cols-2 gap-x-4 gap-y-2">
                {params.layoutType === 'grid' && (
                    <>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Rows: {params.rows}</label>
                            <input type="range" min="1" max="20" value={params.rows} onChange={(e) => updateParam('rows', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Columns: {params.columns}</label>
                            <input type="range" min="1" max="20" value={params.columns} onChange={(e) => updateParam('columns', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Spacing X: {params.spacingX}</label>
                            <input type="range" min="0" max="100" value={params.spacingX} onChange={(e) => updateParam('spacingX', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Spacing Y: {params.spacingY}</label>
                            <input type="range" min="0" max="100" value={params.spacingY} onChange={(e) => updateParam('spacingY', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Offset X: {params.offsetX}</label>
                            <input type="range" min="-100" max="100" value={params.offsetX} onChange={(e) => updateParam('offsetX', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Offset Y: {params.offsetY}</label>
                            <input type="range" min="-100" max="100" value={params.offsetY} onChange={(e) => updateParam('offsetY', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label htmlFor={`${node.id}-offset-pattern`} className="block text-xs text-gray-400 mb-1">Offset Type:</label>
                            <select id={`${node.id}-offset-pattern`} value={params.offsetPattern} onChange={(e) => updateParam('offsetPattern', e.target.value)} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full bg-[#2a2b2e] border border-gray-600 rounded-md p-1 text-xs text-white">
                                <option value="none">None</option>
                                <option value="checkerboard">Checkerboard</option>
                                <option value="rowShift">Row Shift</option>
                                <option value="columnShift">Column Shift</option>
                            </select>
                        </div>
                        {params.offsetPattern !== 'none' && (
                            <div>
                                <label className="block text-xs text-gray-400 mb-1">Offset Amount: {params.offsetAmount}</label>
                                <input type="range" min="-100" max="100" value={params.offsetAmount} onChange={(e) => updateParam('offsetAmount', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                            </div>
                        )}
                    </>
                )}

                {params.layoutType === 'radial' && (
                    <>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Rings: {params.radialRings}</label>
                            <input type="range" min="0" max="10" value={params.radialRings} onChange={(e) => updateParam('radialRings', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Elements/Ring: {params.radialElementsPerRing}</label>
                            <input type="range" min="1" max="20" value={params.radialElementsPerRing} onChange={(e) => updateParam('radialElementsPerRing', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Start Angle: {params.radialStartAngle}°</label>
                            <input type="range" min="0" max="360" value={params.radialStartAngle} onChange={(e) => updateParam('radialStartAngle', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Ring Spacing: {params.radialRingSpacing}</label>
                            <input type="range" min="10" max="150" value={params.radialRingSpacing} onChange={(e) => updateParam('radialRingSpacing', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                    </>
                )}

                {params.layoutType === 'spiral' && (
                    <>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Turns: {params.spiralTurns}</label>
                            <input type="range" min="1" max="10" value={params.spiralTurns} onChange={(e) => updateParam('spiralTurns', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Tightness: {params.spiralTightness}</label>
                            <input type="range" min="1" max="50" value={params.spiralTightness} onChange={(e) => updateParam('spiralTightness', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Start Radius: {params.spiralStartRadius}</label>
                            <input type="range" min="0" max="100" value={params.spiralStartRadius} onChange={(e) => updateParam('spiralStartRadius', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                        <div>
                            <label className="block text-xs text-gray-400 mb-1">Elements: {params.spiralElements}</label>
                            <input type="range" min="10" max="200" value={params.spiralElements} onChange={(e) => updateParam('spiralElements', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                        </div>
                    </>
                )}

                {/* Common parameters for all layout types */}
                <div>
                    <label className="block text-xs text-gray-400 mb-1">Element Size: {params.elementSize}</label>
                    <input type="range" min="10" max="100" value={params.elementSize} onChange={(e) => updateParam('elementSize', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label className="block text-xs text-gray-400 mb-1">Rotation: {params.rotation}°</label>
                    <input type="range" min="0" max="360" value={params.rotation} onChange={(e) => updateParam('rotation', parseInt(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label className="block text-xs text-gray-400 mb-1">Randomness: {params.randomness.toFixed(2)}</label>
                    <input type="range" min="0" max="1" step="0.05" value={params.randomness} onChange={(e) => updateParam('randomness', parseFloat(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label htmlFor={`${node.id}-shape-type`} className="block text-xs text-gray-400 mb-1">Shape Type:</label>
                    <select id={`${node.id}-shape-type`} value={params.shapeType} onChange={(e) => updateParam('shapeType', e.target.value)} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full bg-[#2a2b2e] border border-gray-600 rounded-md p-1 text-xs text-white">
                        <option value="circle">Circle</option>
                        <option value="square">Square</option>
                        <option value="triangle">Triangle</option>
                        <option value="hexagon">Hexagon</option>
                    </select>
                </div>
                <div>
                    <label htmlFor={`${node.id}-fill-color`} className="block text-xs text-gray-400 mb-1">Fill Color:</label>
                    <input type="color" id={`${node.id}-fill-color`} value={params.fillColor} onChange={(e) => updateParam('fillColor', e.target.value)} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-8 bg-[#2a2b2e] border border-gray-600 rounded-md" />
                </div>
                <div>
                    <label htmlFor={`${node.id}-stroke-color`} className="block text-xs text-gray-400 mb-1">Stroke Color:</label>
                    <input type="color" id={`${node.id}-stroke-color`} value={params.strokeColor} onChange={(e) => updateParam('strokeColor', e.target.value)} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-8 bg-[#2a2b2e] border border-gray-600 rounded-md" />
                </div>
                <div>
                    <label className="block text-xs text-gray-400 mb-1">Stroke Width: {params.strokeWidth}</label>
                    <input type="range" min="0" max="10" step="0.5" value={params.strokeWidth} onChange={(e) => updateParam('strokeWidth', parseFloat(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label className="block text-xs text-gray-400 mb-1">Opacity: {params.opacity.toFixed(2)}</label>
                    <input type="range" min="0" max="1" step="0.05" value={params.opacity} onChange={(e) => updateParam('opacity', parseFloat(e.target.value))} onMouseDown={(e) => e.stopPropagation()} onTouchStart={(e) => e.stopPropagation()} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
            </div>
        </div>
    );
};
