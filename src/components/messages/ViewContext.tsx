import { createContext, useContext, ReactNode } from 'react';

export type ViewMode = 'normal' | 'compact' | 'xray';

export interface ViewContextValue {
  mode: ViewMode;
  setMode: (mode: ViewMode) => void;
}

const ViewContext = createContext<ViewContextValue | null>(null);

export const useViewContext = () => {
  const context = useContext(ViewContext);
  if (!context) {
    throw new Error('useViewContext must be used within a ViewProvider');
  }
  return context;
};

interface ViewProviderProps {
  mode: ViewMode;
  setMode: (mode: ViewMode) => void;
  children: ReactNode;
}

export const ViewProvider = ({ mode, setMode, children }: ViewProviderProps) => {
  return (
    <ViewContext.Provider value={{ mode, setMode }}>
      {children}
    </ViewContext.Provider>
  );
};
