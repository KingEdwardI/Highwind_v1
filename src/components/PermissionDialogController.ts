import type { PermissionQuery } from '@highwind/mcp-server';

// Global state for the permission dialog controller
let currentResolver: ((result: { decision: 'allow' | 'deny'; rememberGlobal: boolean; rememberConversation: boolean }) => void) | null = null;

// Function to show the permission dialog and return a promise
export const promptPermission = async (query: PermissionQuery): Promise<{ 
  decision: 'allow' | 'deny'; 
  rememberGlobal: boolean; 
  rememberConversation: boolean 
}> => {
  return new Promise((resolve) => {
    // Store the resolver globally so the component can call it
    currentResolver = resolve;
    
    // Trigger the dialog (this will be wired up in App.tsx)
    if (window.showPermissionDialog) {
      window.showPermissionDialog(query);
    }
  });
};

// Function called by the PermissionDialog component when user makes a decision
export const resolvePermission = (decision: 'allow' | 'deny', rememberGlobal: boolean, rememberConversation: boolean) => {
  if (currentResolver) {
    currentResolver({ decision, rememberGlobal, rememberConversation });
    currentResolver = null;
  }
};

// Extend window interface for TypeScript
declare global {
  interface Window {
    showPermissionDialog?: (query: PermissionQuery) => void;
  }
}
