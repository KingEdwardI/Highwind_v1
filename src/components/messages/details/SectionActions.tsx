import { Box, Button, Flex } from "@radix-ui/themes";
import { RotateCcw, GitBranch } from "lucide-react";
import { useState } from "react";
import { findLastIndex } from "ramda";
import { useAppDispatch, useAppSelector } from "../../../store/hooks";
import { addMessage } from "../../../store/chatSlice";
import { isUserMessage } from "../../../lib/ramda-utils";
import type { Message } from "../../../store/chatSlice";

interface SectionActionsProps {
  message: Message;
}

export const SectionActions = ({ message }: SectionActionsProps) => {
  const dispatch = useAppDispatch();
  const messages = useAppSelector((state) => state.chat.messages);
  const isLoading = useAppSelector((state) => state.chat.isLoading);
  const [crashNow, setCrashNow] = useState(false);

  const handleReRun = () => {
    // Find the current message's position and look backwards for the last user message
    const messageIndex = messages.findIndex(m => m.id === message.id);
    if (messageIndex === -1) return;

    // Get messages up to and including the current message, then find last user message
    const messagesUpToHere = messages.slice(0, messageIndex + 1);
    const userMessageIndex = findLastIndex(isUserMessage, messagesUpToHere);
    
    if (userMessageIndex === -1) return; // No user message found

    const userMessage = messagesUpToHere[userMessageIndex];
    
    // Re-send the user message by dispatching addMessage with new ID and timestamp
    dispatch(addMessage({
      id: `rerun-${Date.now()}`,
      text: userMessage.text,
      isUser: true,
      timestamp: new Date().toISOString(),
      status: 'sending',
    }));
  };

  const handleSplitConvo = () => {
    // Intentionally crash as requested - same as Ctrl+Shift+F7
    setCrashNow(true);
  };

  // Throw during render when requested
  if (crashNow) {
    throw new Error('Split Conversation functionality not implemented yet - you asked me to crash here so you don\'t forget!');
  }

  // Only show actions for assistant messages (not user, system, or tool messages)
  if (message.isUser || message.kind === 'system' || message.kind === 'tool') {
    return <Box style={{ height: '1px' }} />;
  }

  return (
    <Flex gap="2" justify="end" style={{ marginTop: '8px' }}>
      <Button 
        size="1" 
        variant="soft" 
        onClick={handleReRun}
        disabled={isLoading}
      >
        <RotateCcw size={12} />
        Re-run
      </Button>
      <Button size="1" variant="soft" onClick={handleSplitConvo}>
        <GitBranch size={12} />
        Split Convo
      </Button>
    </Flex>
  );
};
