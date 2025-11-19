
import React, { useCallback, useEffect, useRef } from 'react';
import { Node } from '../../types/index.ts';

interface DiagonalDensityNodeProps {
    node: Node;
    onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
}

export const DiagonalDensityNode: React.FC<DiagonalDensityNodeProps> = ({ node, onNodeDataChange }) => {
    const params = node.data.inputs;
    const lastParamsRef = useRef<string>('');

    const updateParam = (key: string, value: any) => {
        onNodeDataChange(node.id, 'inputs', { ...params, [key]: value });
    };

    const generateSvg = useCallback(() => {
        const { density, angle, thicknessMin, thicknessMax, color, width, height } = params;
        let lines = '';
        
        const diag = Math.sqrt(width * width + height * height);
        const step = width / density; 

        for (let i = -diag; i < diag; i += step) {
            const t = (i + diag) / (2 * diag);
            const strokeW = thicknessMin + t * (thicknessMax - thicknessMin);
            
            lines += `<line x1="${i}" y1="${-diag}" x2="${i}" y2="${diag}" stroke="${color}" stroke-width="${strokeW}" transform="rotate(${angle}, ${width/2}, ${height/2})" />`;
        }

        return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" xmlns="http://www.w3.org/2000/svg">
            <rect width="${width}" height="${height}" fill="#1a1b1e"/>
            <g>${lines}</g>
        </svg>`;
    }, [params]);

    useEffect(() => {
        const currentParamsStr = JSON.stringify(params);
        if (lastParamsRef.current === currentParamsStr) return;

        const timer = setTimeout(() => {
            const svg = generateSvg();
            onNodeDataChange(node.id, { outputs: { ...node.data.outputs, svgOutput: { src: `data:image/svg+xml;base64,${btoa(svg)}`, type: 'image/svg+xml' } } }, true);
            lastParamsRef.current = currentParamsStr;
        }, 50);
        
        return () => clearTimeout(timer);
    }, [params, generateSvg, onNodeDataChange, node.id]);

    return (
        <div className="relative">
            <div id={`${node.id}-output-svgOutput`} className="handle handle-output right-[-10px]" style={{ top: '50%' }} data-node-id={node.id} data-handle-id="svgOutput" data-handle-type="output"></div>

            <div className="flex justify-center mb-2 bg-[#1a1b1e] rounded overflow-hidden border border-gray-700 h-[150px]">
                {node.data.outputs.svgOutput?.src && (
                    <img src={node.data.outputs.svgOutput.src} alt="Preview" className="h-full object-contain" />
                )}
            </div>

            <div className="grid grid-cols-2 gap-2">
                <div>
                    <label className="block text-[10px] text-gray-400">Density: {params.density}</label>
                    <input type="range" min="5" max="50" value={params.density} onChange={(e) => updateParam('density', parseInt(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label className="block text-[10px] text-gray-400">Angle: {params.angle}°</label>
                    <input type="range" min="0" max="180" value={params.angle} onChange={(e) => updateParam('angle', parseInt(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label className="block text-[10px] text-gray-400">Min Thick: {params.thicknessMin}</label>
                    <input type="range" min="0.5" max="10" step="0.5" value={params.thicknessMin} onChange={(e) => updateParam('thicknessMin', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label className="block text-[10px] text-gray-400">Max Thick: {params.thicknessMax}</label>
                    <input type="range" min="1" max="20" step="0.5" value={params.thicknessMax} onChange={(e) => updateParam('thicknessMax', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
            </div>
        </div>
    );
};
