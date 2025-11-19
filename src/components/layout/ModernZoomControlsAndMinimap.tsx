
import React from 'react';
import { MinusIcon, PlusIcon, ActualSizeIcon, FitContentIcon, LayoutIcon } from '../icons/index.ts';

interface ModernZoomControlsProps {
  scale: number;
  zoomIn: () => void;
  zoomOut: () => void;
  zoomTo100: () => void;
  zoomToFit: () => void;
  autoLayout?: () => void;
}

export const ModernZoomControlsAndMinimap: React.FC<ModernZoomControlsProps> = ({
  scale,
  zoomIn,
  zoomOut,
  zoomTo100,
  zoomToFit,
  autoLayout
}) => {
  const displayScale = Math.round(scale * 100);

  return (
    <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-50 flex flex-col items-center">
      {/* Hover-expand Zoom Pill */}
      <div className="zoom-pill bg-[#161b22] text-white rounded-full shadow-2xl flex items-center border border-gray-700 h-10 px-2 cursor-default group transition-all hover:border-blue-500 backdrop-blur-md bg-opacity-80">
        
        <button
          onClick={zoomOut}
          className="zoom-btn flex items-center justify-center hover:text-blue-400"
          title="Zoom Out"
        >
          <MinusIcon className="h-4 w-4" />
        </button>

        <span className="zoom-text text-xs font-bold text-gray-300" title="Current Zoom">
          {displayScale}%
        </span>

        <button
          onClick={zoomIn}
          className="zoom-btn flex items-center justify-center hover:text-blue-400"
          title="Zoom In"
        >
          <PlusIcon className="h-4 w-4" />
        </button>
        
        <div className="w-px h-4 bg-gray-700 mx-1 hidden group-hover:block"></div>

        <button
          onClick={zoomToFit}
          className="zoom-btn flex items-center justify-center hover:text-blue-400"
          title="Fit to Screen"
        >
          <FitContentIcon className="h-4 w-4" />
        </button>

        <button
          onClick={zoomTo100}
          className="zoom-btn flex items-center justify-center hover:text-blue-400"
          title="Actual Size"
        >
          <ActualSizeIcon className="h-4 w-4" />
        </button>

        {autoLayout && (
          <>
            <div className="w-px h-4 bg-gray-700 mx-1 hidden group-hover:block"></div>
            <button
              onClick={autoLayout}
              className="zoom-btn flex items-center justify-center hover:text-green-400"
              title="Auto Layout"
            >
              <LayoutIcon className="h-4 w-4" />
            </button>
          </>
        )}
      </div>
    </div>
  );
};
