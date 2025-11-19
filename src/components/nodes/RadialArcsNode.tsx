
import React, { useCallback, useEffect, useRef } from 'react';
import { Node } from '../../types/index.ts';

interface RadialArcsNodeProps {
    node: Node;
    onNodeDataChange: (id: string, keyOrData: any, value?: any) => void;
}

export const RadialArcsNode: React.FC<RadialArcsNodeProps> = ({ node, onNodeDataChange }) => {
    const params = node.data.inputs;
    // We use a ref to track the last serialized params to avoid infinite loops 
    // if onNodeDataChange triggers a re-render that triggers useEffect again with same data
    const lastParamsRef = useRef<string>('');

    const updateParam = (key: string, value: any) => {
        onNodeDataChange(node.id, 'inputs', { ...params, [key]: value });
    };

    const generateSvg = useCallback(() => {
        const { count, radius, innerRadius, strokeWidth, jitter, startAngle, endAngle, color } = params;
        const cx = 150, cy = 150; 
        let paths = '';
        
        for (let i = 0; i < count; i++) {
            const t = i / (count - 1 || 1);
            const baseAngle = startAngle + t * (endAngle - startAngle);
            const angleRad = (baseAngle * Math.PI) / 180;
            
            const jitterOffset = (Math.random() - 0.5) * jitter * 20;
            const finalAngle = angleRad + (jitterOffset * Math.PI / 180);

            const x1 = cx + innerRadius * Math.cos(finalAngle);
            const y1 = cy + innerRadius * Math.sin(finalAngle);
            const x2 = cx + radius * Math.cos(finalAngle);
            const y2 = cy + radius * Math.sin(finalAngle);

            const sw = strokeWidth * (1 + Math.sin(i * 0.5) * 0.2);

            paths += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" />`;
        }

        return `<svg width="300" height="300" viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg">
            <rect width="300" height="300" fill="#1a1b1e"/>
            ${paths}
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
                    <label className="block text-[10px] text-gray-400">Rays: {params.count}</label>
                    <input type="range" min="10" max="120" value={params.count} onChange={(e) => updateParam('count', parseInt(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label className="block text-[10px] text-gray-400">Radius: {params.radius}</label>
                    <input type="range" min="50" max="150" value={params.radius} onChange={(e) => updateParam('radius', parseInt(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                    <label className="block text-[10px] text-gray-400">Inner R: {params.innerRadius}</label>
                    <input type="range" min="0" max="100" value={params.innerRadius} onChange={(e) => updateParam('innerRadius', parseInt(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                     <label className="block text-[10px] text-gray-400">Width: {params.strokeWidth}</label>
                    <input type="range" min="1" max="10" step="0.5" value={params.strokeWidth} onChange={(e) => updateParam('strokeWidth', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                <div>
                     <label className="block text-[10px] text-gray-400">Jitter: {params.jitter}</label>
                    <input type="range" min="0" max="1" step="0.1" value={params.jitter} onChange={(e) => updateParam('jitter', parseFloat(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer range-sm" />
                </div>
                 <div>
                    <label className="block text-[10px] text-gray-400">Color</label>
                    <input type="color" value={params.color} onChange={(e) => updateParam('color', e.target.value)} className="w-full h-4 bg-transparent border-0 p-0" />
                </div>
            </div>
        </div>
    );
};
