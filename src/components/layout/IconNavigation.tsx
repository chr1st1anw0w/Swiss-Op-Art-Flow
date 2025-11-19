
import React from 'react';
import {
  LogoIcon, NodesIcon, ChatIcon, HistoryIcon, GraphIcon, SettingsIcon
} from '../icons/index.ts';

// Sun/Moon Icons for Theme Toggle
const SunIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><circle cx="12" cy="12" r="5"/><path d="M12 1v2"/><path d="M12 21v2"/><path d="M4.2 4.2l1.4 1.4"/><path d="M18.4 18.4l1.4 1.4"/><path d="M1 12h2"/><path d="M21 12h2"/><path d="M4.2 19.8l1.4-1.4"/><path d="M18.4 5.6l1.4-1.4"/></svg>
);

const MoonIcon = ({ className }: { className?: string }) => (
    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
);

interface IconNavigationProps {
  activeSection: string;
  onSectionChange: (section: string) => void;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
}

export const IconNavigation: React.FC<IconNavigationProps> = ({ activeSection, onSectionChange, theme, toggleTheme }) => {
  return (
    <div className="icon-nav">
      {/* Logo */}
      <div className="mb-6 mt-2 text-blue-500" role="img" aria-label="Logo">
        <LogoIcon width={32} height={32} />
      </div>

      {/* Navigation Icons */}
      <div className="flex flex-col gap-4 w-full px-2">
        {[
            { id: 'nodes', icon: NodesIcon, title: 'Nodes' },
            { id: 'chat', icon: ChatIcon, title: 'Chat' },
            { id: 'history', icon: HistoryIcon, title: 'History' },
            { id: 'graph', icon: GraphIcon, title: 'Graph' },
        ].map((item) => (
             <button
              key={item.id}
              className={`nav-button ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => onSectionChange(item.id)}
              title={item.title}
            >
              <item.icon width={20} height={20} />
            </button>
        ))}
      </div>

      <div className="flex-1"></div>

      {/* Bottom Icons */}
      <div className="flex flex-col gap-4 w-full px-2 mb-4">
        <button
          className={`nav-button ${activeSection === 'settings' ? 'active' : ''}`}
          onClick={() => onSectionChange('settings')}
          title="Settings"
        >
          <SettingsIcon width={20} height={20} />
        </button>
        
        {/* Theme Toggle */}
        <button
            onClick={toggleTheme}
            className="w-10 h-10 rounded-xl bg-gray-800/50 hover:bg-gray-700 flex items-center justify-center text-gray-400 border border-gray-700 transition-all"
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
            {theme === 'dark' ? <SunIcon /> : <MoonIcon />}
        </button>
      </div>
    </div>
  );
};
