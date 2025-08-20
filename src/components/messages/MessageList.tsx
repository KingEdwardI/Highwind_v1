import { Flex } from "@radix-ui/themes";
import { MessageItem } from "./MessageItem";
import { useAppSelector } from "../../store/hooks";
import { getCurrentSystemPrompt } from "../../lib/systemPrompt";
import type { Message } from "../../store/chatSlice";

interface MessageListProps {
  messages: Message[];
}

export const MessageList = ({ messages }: MessageListProps) => {
  const currentConversationId = useAppSelector(state => state.chat.currentConversationId);
  const state = useAppSelector(state => state);
  
  // Get the current system prompt
  const systemPrompt = getCurrentSystemPrompt(state, currentConversationId);
  
  // Create a virtual system message if we have a system prompt
  const systemMessage: Message | null = systemPrompt ? {
    id: 'system-prompt',
    text: systemPrompt,
    isUser: false,
    timestamp: new Date().toISOString(),
    kind: 'system' as const,
    status: 'sent' as const,
  } : null;

  // Combine system message with regular messages
  const allMessages = systemMessage ? [systemMessage, ...messages] : messages;

  return (
    <Flex direction="column" gap="3">
      {allMessages.map((message) => (
        <MessageItem key={message.id} message={message} />
      ))}
    </Flex>
  );
};
