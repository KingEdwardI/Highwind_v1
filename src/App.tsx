import { useEffect } from "react";
import { Box, Theme } from "@radix-ui/themes";
import { Provider } from "react-redux";
import "@radix-ui/themes/styles.css";
import "./App.css";
import { SideMenu } from "./components/Sidebar";
import { Header } from "./components/Header";
import { StatusBar } from "./components/StatusBar";
import { ChatArea } from "./components/ChatArea";
import { ChatInput } from "./components/ChatInput";
import { store } from "./store";
import { createThemeCSS } from "./theme";

function AppContent() {
  useEffect(() => {
    // Apply custom theme CSS on component mount
    createThemeCSS();
    
    // Test Redux action to verify DevTools
    console.log('Testing Redux action...');
  }, []);

  const handleHeaderSelection = (value: string) => {
    console.log(`Header selection changed: ${value}`);
    // Add your navigation logic here
  };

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
          <ChatArea />
          <ChatInput />
        </Box>

        <Box style={{ gridArea: 'status', minWidth: 0 }}>
          <StatusBar />
        </Box>
      </Box>
    </Theme>
  );
}

function App() {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
}

export default App;
