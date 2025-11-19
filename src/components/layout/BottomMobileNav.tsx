
import React from 'react';
import { LayersIcon, PlusIcon, SettingsIcon } from '../icons/index.ts';
import { Tooltip, TooltipContent, TooltipTrigger } from '../ui/tooltip.tsx';

interface BottomMobileNavProps {
  activeTab: 'layers' | 'assets' | 'properties' | null;
  onTabChange: (tab: 'layers' | 'assets' | 'properties' | null) => void;
}

export const BottomMobileNav: React.FC<BottomMobileNavProps> = ({ activeTab, onTabChange }) => {
  const navItems = [
    { id: 'layers', icon: LayersIcon, label: 'Layers' },
    { id: 'assets', icon: PlusIcon, label: 'Add' },
    { id: 'properties', icon: SettingsIcon, label: 'Props' },
  ];

  return (
    <div className="mobile-bottom-nav">
      {navItems.map((item) => {
        const isActive = activeTab === item.id;
        return (
          <Tooltip key={item.id}>
            <TooltipTrigger asChild>
              <button
                className={`flex flex-col items-center justify-center w-full h-full active:scale-95 transition-transform ${isActive ? 'text-[#4ADE80]' : 'text-[#888]'}`}
                onClick={() => onTabChange(isActive ? null : item.id as any)}
              >
                <item.icon width={24} height={24} strokeWidth={isActive ? 2 : 1.5} />
                <span className="text-[10px] mt-1 font-medium">{item.label}</span>
              </button>
            </TooltipTrigger>
            <TooltipContent>{item.label}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
};
