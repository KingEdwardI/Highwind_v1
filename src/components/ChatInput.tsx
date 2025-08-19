import { Box, Flex, TextArea, Button } from "@radix-ui/themes";
import { Send } from "lucide-react";
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "../store/hooks";
import { addMessage, setIsTyping, cancelResponse } from "../store/chatSlice";
import { invokeTool } from "../store/toolSlice";
import { useDebounce } from "../hooks/useDebounce";

const ChatInput = () => {
  const [message, setMessage] = useState("");
  const dispatch = useAppDispatch();
  const { selectedModel, isLoading, activeAbortId } = useAppSelector((state) => state.chat);
  const { ollamaModels } = useAppSelector((state) => state.models);
  const canSend = !!message.trim() && !isLoading && !activeAbortId && ollamaModels.includes(selectedModel);
  const handleSendMessage = () => {
    if (message.trim() && !isLoading && !activeAbortId) {
      // Slash-command for tools: /tool-name {json}
      if (message.trim().startsWith('/')) {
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
            // Support "/add 2 3" or "/add 2,3"
            const tokens = argsText.split(/[\s,]+/).filter(Boolean);
            args = tokens;
          }
        }
        const id = Date.now().toString();
        dispatch(invokeTool({ id, name: rawName, args, timestamp: new Date().toISOString() }));
        setMessage("");
        return;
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

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Enter') {
      if (event.shiftKey) {
        // allow newline
        return;
      }
      event.preventDefault();
      handleSendMessage();
    }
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
      borderTop: "1px solid var(--gray-6)"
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
