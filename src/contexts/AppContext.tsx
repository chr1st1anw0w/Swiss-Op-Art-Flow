
import React, { createContext, useContext } from 'react';
import { NodeType } from '../types/index.ts';

interface AppContextType {
  showGlobalStatus: (message: string, isError?: boolean) => void;
  openApiKeyDialog: () => Promise<void>;
  addNode: (type: NodeType, position?: { x: number; y: number }, sourceNodeId?: string, initialData?: any) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider = AppContext.Provider;

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
