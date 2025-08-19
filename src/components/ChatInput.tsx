import { Box, Flex, TextArea, Button } from "@radix-ui/themes";
import { Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addMessage, setIsTyping, cancelResponse, insertSystemMessage } from "../store/chatSlice";
import { invokeTool } from "../store/toolSlice";
import { useDebounce } from "../hooks/useDebounce";
import { CommandMenu, useCommandItems } from "./CommandMenu";
import { CommandInspector } from "./CommandInspector";

const ChatInput = () => {
  const [message, setMessage] = useState("");
  const dispatch = useAppDispatch();
  const { selectedModel, isLoading, activeAbortId } = useAppSelector((state) => state.chat);
  const { ollamaModels } = useAppSelector((state) => state.models);
  const canSend = !!message.trim() && !isLoading && !activeAbortId && ollamaModels.includes(selectedModel);
  const [showMenu, setShowMenu] = useState(false);
  const [menuIndex, setMenuIndex] = useState(0);
  const [inspector, setInspector] = useState<{ name: string; description?: string } | null>(null);
  const menuItems = useCommandItems(useDebounce(message, 50));

  const handleSendMessage = () => {
    if (message.trim() && !isLoading && !activeAbortId) {
      // Command for tools: :tool-name {json}
      const trimmed = message.trim();
      if (trimmed.startsWith(':')) {
        const firstSpace = message.indexOf(' ');
        const rawName = firstSpace === -1 ? message.slice(1) : message.slice(1, firstSpace);
        const argsText = firstSpace === -1 ? '' : message.slice(firstSpace + 1).trim();
        let args: unknown = {};
        if (argsText) {
          // If looks like JSON, parse; else treat as whitespace/comma-separated tokens
          const looksJson = argsText.startsWith('{') || argsText.startsWith('[') || argsText.includes(':');
          if (looksJson) {
            try { args = JSON.parse(argsText); } catch { args = { input: argsText }; }
          } else {
            // Support ":add 2 3" or ":add 2,3"
            const tokens = argsText.split(/[\s,]+/).filter(Boolean);
            args = tokens;
          }
        }
        const id = Date.now().toString();
        dispatch(invokeTool({ id, name: rawName, args, timestamp: new Date().toISOString(), initiatedBy: 'user' }));
        setMessage("");
        setShowMenu(false);
        return;
      }
      
      // Command for system messages: :system <message>
      if (trimmed.startsWith(':system ')) {
        const systemContent = trimmed.slice(8).trim(); // Remove ':system ' prefix
        if (systemContent) {
          dispatch(insertSystemMessage({ 
            content: systemContent,
            replaceExisting: false 
          }));
          setMessage("");
          setShowMenu(false);
          return;
        }
      }
      
      dispatch(addMessage({
        id: Date.now().toString(),
        text: message.trim(),
        isUser: true,
        timestamp: new Date().toISOString(),
        model: selectedModel,
        status: 'sending'
      }));
      setMessage("");
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const caretAtStart = event.currentTarget.selectionStart === 0;

    // Menu keyboard controls
    if (showMenu && message.startsWith(':')) {
      if (event.key === 'ArrowDown') { setMenuIndex((i) => (menuItems.length ? (i + 1) % menuItems.length : 0)); event.preventDefault(); return; }
      if (event.key === 'ArrowUp') { setMenuIndex((i) => (menuItems.length ? (i - 1 + menuItems.length) % menuItems.length : 0)); event.preventDefault(); return; }
      if (event.key === 'Escape') { setShowMenu(false); return; }
      if (event.key === 'Enter') {
        event.preventDefault();
        const picked = menuItems[menuIndex];
        if (!picked) return;
        if ((event.metaKey || event.ctrlKey) && !picked.requiresArgs) {
          const id = Date.now().toString();
          dispatch(invokeTool({ id, name: picked.name, args: {}, timestamp: new Date().toISOString() }));
          setShowMenu(false);
          setMessage('');
          return;
        }
        setMessage(`:${picked.name} `);
        setShowMenu(false);
        return;
      }
    }

    if (event.key === 'Enter') {
      if (event.shiftKey) {
        // allow newline
        return;
      }
      event.preventDefault();
      handleSendMessage();
    }
    if (event.key === ':' && caretAtStart) setShowMenu(true);
  };

  const handleMessageChange = (value: string) => {
    setMessage(value);
  };

  // Debounced typing indicator driven by message length
  const debouncedIsTyping = useDebounce(message.length > 0, 200);
  useEffect(() => {
    dispatch(setIsTyping(debouncedIsTyping));
  }, [debouncedIsTyping, dispatch]);

  return (
    <Box style={{
      padding: "12px var(--space-page-x)",
      backgroundColor: "var(--gray-1)",
      borderTop: "1px solid var(--gray-6)",
      position: 'relative'
    }}>
      <Flex gap="2" align="center">
        <TextArea 
          style={{ flex: 1, resize: "none" }}
          placeholder="Type your message... (Enter to send, Shift+Enter for newline)"
          value={message}
          onChange={(e) => handleMessageChange(e.target.value)}
          onKeyDown={handleKeyDown}
          size="2"
          rows={1}
        />
        <CommandMenu
          query={message}
          visible={showMenu && message.startsWith(':')}
          index={menuIndex}
          onIndex={setMenuIndex}
          onPick={(c) => {
            setMessage(`:${c.name} `);
            setShowMenu(false);
          }}
        />
        <CommandInspector
          name={inspector?.name || ''}
          description={inspector?.description}
          visible={!!inspector}
          onClose={() => setInspector(null)}
          onRun={(raw) => {
            const text = String(raw ?? '').trim();
            const looksJson = text.startsWith('{') || text.startsWith('[') || text.includes(':');
            let args: unknown = {};
            if (text) {
              if (looksJson) { try { args = JSON.parse(text); } catch { args = { input: text }; } }
              else { args = text.split(/[\s,]+/).filter(Boolean); }
            }
            const id = Date.now().toString();
            dispatch(invokeTool({ id, name: inspector!.name, args, timestamp: new Date().toISOString() }));
            setInspector(null);
            setMessage('');
          }}
        />
        {!activeAbortId && (
        <Button 
          size="2" 
          onClick={handleSendMessage}
          disabled={!canSend}
          style={{ 
            padding: "20px 12px",
            minWidth: "44px",
            backgroundColor: "var(--green-4)",
            border: "1px solid var(--green-7)",
            color: "white"
          }}
        >
          <Send size={18} style={{ color: "var(--pastel-sage)" }} />
        </Button>
        )}
        {activeAbortId && (
          <Button
            size="2"
            onClick={() => dispatch(cancelResponse())}
            style={{
              padding: "20px 12px",
              minWidth: "44px",
              backgroundColor: "var(--gray-3)",
              border: "1px solid var(--gray-6)",
              color: "var(--gray-12)"
            }}
          >
            Cancel
          </Button>
        )}
      </Flex>
    </Box>
  );
};

export { ChatInput };
