
import React, { useEffect, useRef } from 'react';

interface ContextMenuProps {
  x: number;
  y: number;
  type: 'canvas' | 'node';
  targetId?: string;
  onClose: () => void;
  onAction: (action: string, targetId?: string) => void;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({ x, y, type, targetId, onClose, onAction }) => {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [onClose]);

  const options = type === 'node' ? [
    { label: 'Duplicate', action: 'duplicate' },
    { label: 'Copy', action: 'copy' },
    { label: 'Disconnect All', action: 'disconnect' },
    { label: 'Delete', action: 'delete', danger: true },
  ] : [
    { label: 'Paste Node', action: 'paste' },
    { label: 'Organize Layout', action: 'layout' },
  ];

  return (
    <div 
      ref={menuRef}
      className="fixed z-[1000] bg-[#2C2C2C] border border-[#444] rounded-md shadow-xl py-1 min-w-[160px] animate-in fade-in zoom-in-95 duration-100"
      style={{ top: y, left: x }}
    >
      {options.map((opt) => (
        <button
          key={opt.action}
          className={`w-full text-left px-4 py-2 text-xs hover:bg-[#383838] transition-colors ${opt.danger ? 'text-red-400 hover:text-red-300' : 'text-gray-200 hover:text-white'}`}
          onClick={() => { onAction(opt.action, targetId); onClose(); }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
};
