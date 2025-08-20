import { Box, Text } from "@radix-ui/themes";
import type { Message } from "../../store/chatSlice";
import { useViewContext } from "./ViewContext";
import { rendererRegistry, getMessageKind } from "./RendererRegistry";
import { format, parseISO } from 'date-fns';

interface MessageItemProps {
  message: Message;
}

const formatTimestamp = (timestamp: string) => format(parseISO(timestamp), 'p');
const formatModelName = (model: string) => model.charAt(0).toUpperCase() + model.slice(1);

export const MessageItem = ({ message }: MessageItemProps) => {
  const { mode } = useViewContext();
  const messageKind = getMessageKind(message);
  
  // Get the appropriate renderer from registry
  const RendererComponent = rendererRegistry.resolve(messageKind, mode);
  
  if (!RendererComponent) {
    // Fallback for unregistered components
    return (
      <Box style={{ 
        padding: '8px 12px', 
        background: 'var(--red-3)', 
        border: '1px solid var(--red-6)', 
        borderRadius: '4px' 
      }}>
        <Text size="1" color="red">
          No renderer found for {messageKind}:{mode}
        </Text>
      </Box>
    );
  }

  const showMeta = mode !== 'compact' && !message.isUser && message.model && message.kind !== 'tool';

  return (
    <Box style={{ 
      display: 'flex',
      flexDirection: 'column',
      alignItems: message.isUser ? 'flex-end' : 'flex-start',
      width: '100%'
    }}>
      {/* Message metadata */}
      {showMeta && (
        <Box style={{ marginBottom: '4px', opacity: 0.7 }}>
          <Text size="1" color="gray">
            {formatModelName(message.model!)} • {formatTimestamp(message.timestamp)}
          </Text>
        </Box>
      )}
      
      {/* Rendered message */}
      <RendererComponent message={message} />
    </Box>
  );
};
