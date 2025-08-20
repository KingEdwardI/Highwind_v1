import { Text, Spinner, Flex, Badge, Box } from '@radix-ui/themes';
import { User, Bot } from 'lucide-react';
import { BaseBubble } from './BaseBubble';
import { MessageContent } from './MessageContent';
import { StreamingCaret } from './StreamingCaret';
import { ErrorDetailsPanel } from './ErrorDetailsPanel';
import { RawJsonPanel } from './RawJsonPanel';
import { DetailsQuick } from './details';
import type { MessageRendererProps } from './RendererRegistry';

export const ChatBubble = ({ message }: MessageRendererProps) => {
  const role = message.isUser ? 'user' : 'assistant';
  const Icon = message.isUser ? User : Bot;
  
  // Estimate token count for user messages (~4 chars per token)
  const estimatedTokens = Math.ceil(message.text.length / 4);
  
  const badges = [
    ...(message.responseTime ? [
      <Badge key="response-time" size="1" variant="soft" color="gray">
        <Text size="1">{message.responseTime}ms</Text>
      </Badge>
    ] : []),
    // Show actual tokens for assistant, estimated for user
    <Badge key="tokens" size="1" variant="soft" color="gray">
      <Text size="1">
        {message.tokens ? `${message.tokens} tokens` : `~${estimatedTokens} tokens`}
      </Text>
    </Badge>
  ];

  return (
    <BaseBubble
      message={message}
      icon={<Icon size={14} style={{ color: message.isUser ? 'var(--green-9)' : 'var(--gray-9)' }} />}
      title={role}
      badges={badges}
      details={<DetailsQuick message={message} />}
    >
      {/* Message content with proper containment */}
      <Box style={{ 
        wordWrap: 'break-word',
        overflowWrap: 'break-word',
        maxWidth: '100%'
      }}>
        {(!message.isUser && message.status === 'failed') && (
          <Flex align="center" gap="2" style={{ marginBottom: 6, color: 'var(--red-11)' }}>
            <Text size="1" style={{ color: 'var(--red-11)' }}>Delivery failed</Text>
          </Flex>
        )}
        
        {(!message.isUser && message.status === 'sending' && (!message.text || message.text.length === 0)) ? (
          <Flex align="center" gap="2">
            <Spinner size="1" />
            <Text size="2" color="gray">Thinking…</Text>
          </Flex>
        ) : (
          <MessageContent text={message.text} isUser={message.isUser} />
        )}
        
        {(!message.isUser && message.status === 'sending' && message.text && message.text.length > 0) && (
          <StreamingCaret />
        )}

        {!message.isUser && message.status === 'failed' && !!message.errorDetails && (
          <ErrorDetailsPanel details={message.errorDetails} />
        )}

        {!message.isUser && Array.isArray(message.raw) && message.raw.length > 0 && (
          <RawJsonPanel value={message.raw} />
        )}
      </Box>
    </BaseBubble>
  );
};
