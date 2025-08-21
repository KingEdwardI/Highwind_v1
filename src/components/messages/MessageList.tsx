import { Flex } from "@radix-ui/themes";
import { MessageItem } from "./MessageItem";
import type { Message } from "../../store/chatSlice";

interface MessageListProps {
  messages: Message[];
}

export const MessageList = ({ messages }: MessageListProps) => {
  // System messages are already included in the messages array via insertSystemMessage
  // No need to create virtual system messages - this was causing duplicates
  
  return (
    <Flex direction="column" gap="3" style={{ 
      width: '100%', 
      maxWidth: '100%',
      minWidth: 0,
      overflow: 'hidden'
    }}>
      {messages.map((message) => (
        <MessageItem key={message.id} message={message} />
      ))}
    </Flex>
  );
};
