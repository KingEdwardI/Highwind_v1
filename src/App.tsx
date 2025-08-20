import { useEffect, useState } from "react";
import { Box, Theme } from "@radix-ui/themes";
import { Provider } from "react-redux";
import "@radix-ui/themes/styles.css";
import "./App.css";
import { SideMenu } from "./components/Sidebar";
import { Header } from "./components/Header";
import { StatusBar } from "./components/StatusBar";
import { ChatArea } from "./components/messages/ChatArea";
import { ChatInput } from "./components/ChatInput";
import { AeonEditor } from "./components/aeonEditor";
import { SettingsPage } from "./components/settingsComponents";
import { PermissionDialog } from "./components/PermissionDialog";
import { store } from "./store";
import { createThemeCSS } from "./theme";
// Note: theme-quarantined.ts contains improved Radix alpha mappings if needed
import { useAppDispatch, useAppSelector } from "./store/hooks";
import { markPermissionAsked } from "./store/devSlice";
import { setPermissionHandler } from "./tools/permissionBridge";
import { StateInspector } from "./components/xray/StateInspector";
import { XRayKeyboardShortcuts } from "./components/xray/XRayKeyboardShortcuts";

function AppContent() {
  const [permissionRequest, setPermissionRequest] = useState<{
    toolName: string;
    toolDescription?: string;
    resolve: (granted: boolean) => void;
  } | null>(null);
  const [crashNow, setCrashNow] = useState(false);
  
  const dispatch = useAppDispatch();
  const currentConversationId = useAppSelector(state => state.chat.currentConversationId);

  useEffect(() => {
    // Apply custom theme CSS on component mount
    createThemeCSS();
    
    // Test Redux action to verify DevTools
    console.log('Testing Redux action...');
    // Register permission handler bridge
    setPermissionHandler((toolName, description) => new Promise<boolean>((resolve) => {
      setPermissionRequest({ toolName, toolDescription: description, resolve });
    }));
  }, []);

  // Dev hotkey: Ctrl+Shift+F7 to intentionally crash the UI
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && (e.key === 'F7' || e.code === 'F7')) {
        e.preventDefault();
        if (import.meta.env.DEV) setCrashNow(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleHeaderSelection = (value: string) => {
    console.log(`Header selection changed: ${value}`);
    // Add your navigation logic here
  };



  const handlePermissionDecision = (granted: boolean, rememberChoice: boolean) => {
    if (permissionRequest && currentConversationId) {
      // Mark permission as asked if user wants to remember choice
      if (rememberChoice) {
        dispatch(markPermissionAsked({
          conversationId: currentConversationId,
          toolName: permissionRequest.toolName
        }));
      }
      
      permissionRequest.resolve(granted);
      setPermissionRequest(null);
    }
  };

  // Throw during render when requested (dev only)
  if (import.meta.env.DEV && crashNow) {
    throw new Error('Intentional crash via Ctrl+Shift+F7');
  }

  const view = useAppSelector(s => s.ui.view);

  return (
    <Theme appearance="dark" scaling="90%" accentColor="green" grayColor="slate">
      			{/* <ThemePanel /> */}

      <Box
        style={{
          display: 'grid',
          gridTemplateColumns: 'var(--size-sidebar) 1fr',
          gridTemplateRows: 'var(--size-header) 1fr var(--size-statusbar)',
          gridTemplateAreas: `
            "sidebar header"
            "sidebar content"
            "sidebar status"
          `,
          height: '100vh',
          minHeight: 0,
        }}
      >
        <Box style={{ gridArea: 'sidebar', minWidth: 0, minHeight: 0 }}>
          <SideMenu />
        </Box>
        
        <Box style={{ gridArea: 'header', minWidth: 0 }}>
          <Header onSelectionChange={handleHeaderSelection} />
        </Box>

        <Box
          style={{
            gridArea: 'content',
            display: 'grid',
            gridTemplateRows: '1fr auto',
            minHeight: 0,
            minWidth: 0,
          }}
        >
          {view === 'chat' ? (
            <>
              <ChatArea />
              <ChatInput />
            </>
          ) : view === 'aeon' ? (
            <>
              <AeonEditor />
              {/* no chat input in aeon view */}
            </>
          ) : view === 'settings' ? (
            <>
              <SettingsPage />
              {/* no chat input in settings view */}
            </>
          ) : null}
        </Box>

        <Box style={{ gridArea: 'status', minWidth: 0 }}>
          <StatusBar />
        </Box>
      </Box>

      
      {/* Permission Dialog */}
      {permissionRequest && (
        <PermissionDialog
          isOpen={true}
          toolName={permissionRequest.toolName}
          toolDescription={permissionRequest.toolDescription}
          onDecision={handlePermissionDecision}
        />
      )}
      
      {/* X-Ray State Inspector */}
      <StateInspector />
      <XRayKeyboardShortcuts />
    </Theme>
  );
}

export function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export {};
