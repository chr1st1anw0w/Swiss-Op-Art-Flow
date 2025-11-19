
import React from 'react';
import { Button } from '../ui/button.tsx';
import { PlusIcon, MinusIcon, PlayIcon, DownloadIcon } from '../icons/index.ts';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip.tsx';

interface TopBarProps {
  scale: number;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomToFit: () => void;
  onExport: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({ scale, zoomIn, zoomOut, zoomToFit, onExport }) => {
  return (
    <div className="h-12 bg-[#1A1A1A] border-b border-[#333] flex items-center justify-between px-4 z-50 relative">
      <div className="flex items-center gap-4">
        <div className="font-bold text-white flex items-center gap-2 text-sm">
           <span className="w-4 h-4 bg-gradient-to-br from-green-400 to-blue-500 rounded-md inline-block"></span>
           Op-Art Flow
        </div>
      </div>

      <div className="flex items-center gap-2">
        <div className="hidden md:flex items-center bg-[#111] rounded-lg border border-[#333] p-0.5 mr-2">
           <Tooltip>
               <TooltipTrigger asChild>
                   <Button variant="ghost" size="xs" onClick={zoomOut}><MinusIcon /></Button>
               </TooltipTrigger>
               <TooltipContent>Zoom Out</TooltipContent>
           </Tooltip>
           
           <span className="w-10 text-center text-[10px] text-[#888] cursor-pointer hover:text-white" onClick={zoomToFit}>{Math.round(scale * 100)}%</span>
           
           <Tooltip>
               <TooltipTrigger asChild>
                   <Button variant="ghost" size="xs" onClick={zoomIn}><PlusIcon /></Button>
               </TooltipTrigger>
               <TooltipContent>Zoom In</TooltipContent>
           </Tooltip>
        </div>

        <Tooltip>
            <TooltipTrigger asChild>
                <Button size="sm" variant="secondary" onClick={onExport}><DownloadIcon className="md:mr-1 w-3 h-3" /> <span className="hidden md:inline">Export</span></Button>
            </TooltipTrigger>
            <TooltipContent>Export as JSON</TooltipContent>
        </Tooltip>

        <Tooltip>
             <TooltipTrigger asChild>
                <Button size="sm" variant="default"><PlayIcon className="md:mr-1 w-3 h-3" /> <span className="hidden md:inline">Run</span></Button>
             </TooltipTrigger>
             <TooltipContent>Run Flow</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
};
