// Main chat input wrapper component

import { Box, Flex, TextArea, Button, Tooltip } from "@radix-ui/themes";
import { Send, X } from "lucide-react";
import { useState } from "react";
import { useAppDispatch, useAppSelector } from "../../store/hooks";
import { useDebounce } from "../../hooks/useDebounce";
import { CommandMenu, useCommandItems } from "../CommandMenu";
import { CommandInspector } from "../CommandInspector";
import { useMessageHandler } from "./MessageHandler";
import { hasItems, isOpenAIModel, isAnthropicModel } from "../../lib/ramda-utils";
import { cancelResponse } from "../../store/chatSlice";

export const ChatInput = () => {
  const [message, setMessage] = useState("");
  const [showMenu, setShowMenu] = useState(false);
  const [menuIndex, setMenuIndex] = useState(0);
  const [inspector, setInspector] = useState<{ name: string; description?: string } | null>(null);
  
  const dispatch = useAppDispatch();
  const { selectedModel, isLoading, activeAbortId } = useAppSelector((state) => state.chat);
  const { ollamaModels } = useAppSelector((state) => state.models);
  const { openaiApiKey, anthropicApiKey } = useAppSelector((state) => state.settings.settings.credentials);
  
  const { handleSendMessage } = useMessageHandler();
  const menuItems = useCommandItems(useDebounce(message, 50));
  
  // Comprehensive send validation with detailed reasons
  const getSendDisabledReason = (): string | null => {
    if (!message.trim()) return "Enter a message to send";
    if (isLoading) return "AI is currently responding";
    if (activeAbortId) return "Cancel current generation first";
    
    // Provider-specific validation
    if (isOpenAIModel(selectedModel)) {
      if (!openaiApiKey?.trim()) return "OpenAI API key required (Settings)";
      // OpenAI models are always "available" via pattern matching
      return null;
    }
    
    if (isAnthropicModel(selectedModel)) {
      if (!anthropicApiKey?.trim()) return "Anthropic API key required (Settings)";
      // Anthropic models are always "available" via pattern matching
      return null;
    }
    
    // Ollama models need to be locally available
    if (!ollamaModels.includes(selectedModel)) {
      return `Model "${selectedModel}" not available in Ollama`;
    }
    
    return null;
  };

  const disabledReason = getSendDisabledReason();
  const canSend = !disabledReason;

  const onSend = () => {
    if (canSend) {
      handleSendMessage(message);
      setMessage("");
      setShowMenu(false);
    }
  };

  const onCancel = () => {
    if (activeAbortId) {
      dispatch(cancelResponse());
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (showMenu && hasItems(menuItems)) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setMenuIndex((prev) => Math.min(prev + 1, menuItems.length - 1));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setMenuIndex((prev) => Math.max(prev - 1, 0));
      } else if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        const selected = menuItems[menuIndex];
        if (selected) {
          setMessage(':' + selected.name);
          setShowMenu(false);
          setInspector({ name: selected.name, description: selected.hint });
        }
        return;
      } else if (e.key === 'Escape') {
        setShowMenu(false);
        setMenuIndex(0);
      }
    }

    if (e.key === 'Enter' && !e.shiftKey && !showMenu) {
      e.preventDefault();
      onSend();
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const value = e.target.value;
    setMessage(value);
    
    // Show command menu for commands starting with ':'
    const shouldShowMenu = value.startsWith(':');
    setShowMenu(shouldShowMenu);
    if (shouldShowMenu) {
      setMenuIndex(0);
    }
    
    // Hide inspector when message changes significantly
    if (inspector && !value.startsWith(':' + inspector.name)) {
      setInspector(null);
    }
  };

  return (
    <Box
      p="3"
      style={{
        borderTop: "1px solid var(--gray-6)",
        backgroundColor: "var(--gray-1)",
        position: "relative"
      }}
    >
      {inspector && (
        <CommandInspector
          name={inspector.name}
          description={inspector.description}
          visible={true}
          onClose={() => setInspector(null)}
          onRun={() => setInspector(null)}
        />
      )}
      
      {showMenu && hasItems(menuItems) && (
        <CommandMenu
          query={message}
          visible={true}
          index={menuIndex}
          onIndex={setMenuIndex}
          onPick={(item) => {
            setMessage(':' + item.name);
            setShowMenu(false);
            setInspector({ name: item.name, description: item.hint });
          }}
        />
      )}

      <Flex gap="2" align="end">
        <TextArea
          placeholder={
            isLoading ? "AI is thinking..." :
            activeAbortId ? "Generation in progress..." :
            "Type a message... (: for commands)"
          }
          value={message}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          style={{
            minHeight: "44px",
            resize: "none",
            flex: 1
          }}
          rows={1}
        />
        {activeAbortId ? (
          <Tooltip content="Cancel generation">
            <Button
              onClick={onCancel}
              size="3"
              color="red"
              variant="soft"
              style={{ alignSelf: "flex-end" }}
            >
              <X size={16} />
            </Button>
          </Tooltip>
        ) : (
          <Tooltip content={disabledReason || "Send message"}>
            <Button
              onClick={onSend}
              disabled={!canSend}
              size="3"
              style={{ alignSelf: "flex-end" }}
            >
              <Send size={16} />
            </Button>
          </Tooltip>
        )}
      </Flex>
    </Box>
  );
};
