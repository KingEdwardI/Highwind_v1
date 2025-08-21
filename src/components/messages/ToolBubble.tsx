import { Text, Badge, Flex, Box } from '@radix-ui/themes';
import { Wrench, Clock, CheckCircle, XCircle, Loader, User, Bot } from 'lucide-react';
import { BaseBubble } from './BaseBubble';
import { getTool } from '../../tools/registry';
import { DetailsQuick } from './details';
import type { MessageRendererProps } from './RendererRegistry';

const getCategoryIcon = (category?: string) => {
  switch (category?.toLowerCase()) {
    case 'system':
      return Clock;
    case 'text':
      return Wrench;
    default:
      return Wrench;
  }
};

const getStatusIcon = (status: string) => {
  switch (status) {
    case 'running':
      return Loader;
    case 'success':
      return CheckCircle;
    case 'failed':
      return XCircle;
    default:
      return Wrench;
  }
};



export const ToolBubble = ({ message }: MessageRendererProps) => {
  
  // Parse tool message format from messageFactory 
  const parseToolMessage = (text: string) => {
    // Handle messageFactory format: ✅ **title** (category) — 123ms\n```json\n{result}\n```
    const messageFactoryMatch = text.match(/^[✅❌]\s*\*\*([^*]+?)\*\*(?:\s*\([^)]+\))?\s*—\s*\d+ms\s*\n```json\n([\s\S]*?)\n```$/);
    if (messageFactoryMatch) {
      const [, title, resultStr] = messageFactoryMatch;
      // Extract tool name from title (remove " Error" suffix if present)
      const name = title.replace(/ Error$/, '').toLowerCase().replace(/\s+/g, '_');
      try {
        const result = JSON.parse(resultStr);
        return { name, result, error: null };
      } catch {
        return { name, result: resultStr, error: null };
      }
    }

    // Handle messageFactory error format: ❌ **title Error** (category) — 123ms\nError message
    const messageFactoryErrorMatch = text.match(/^❌\s*\*\*([^*]+?)\s*Error\*\*(?:\s*\([^)]+\))?\s*—\s*\d+ms\s*\n(.+)$/s);
    if (messageFactoryErrorMatch) {
      const [, title, errorMsg] = messageFactoryErrorMatch;
      const name = title.toLowerCase().replace(/\s+/g, '_');
      return { name, result: null, error: { message: errorMsg, details: message.errorDetails } };
    }

    // Handle old format: **Tool: name** (category)\n```json\n{result}\n```
    const oldFormatMatch = text.match(/^\*\*Tool:\s*([\w_]+)\*\*(?:\s*\([^)]+\))?\s*\n```json\n([\s\S]*?)\n```$/);
    if (oldFormatMatch) {
      const [, name, resultStr] = oldFormatMatch;
      try {
        const result = JSON.parse(resultStr);
        return { name, result, error: null };
      } catch {
        return { name, result: resultStr, error: null };
      }
    }

    // Handle legacy formats for backward compatibility
    const successMatch = text.match(/^Tool ([\w_]+) → (.+)$/);
    const errorMatch = text.match(/^Tool ([\w_]+) error → (.+)$/);
    const failedMatch = text.match(/^Tool ([\w_]+) failed: (.+)$/);
    
    if (successMatch) {
      const [, name, resultStr] = successMatch;
      try {
        const result = JSON.parse(resultStr);
        return { name, result, error: null };
      } catch {
        return { name, result: resultStr, error: null };
      }
    } else if (errorMatch || failedMatch) {
      const match = errorMatch || failedMatch;
      const [, name, errorMsg] = match!;
      return { name, result: null, error: { message: errorMsg, details: message.errorDetails } };
    }
    
    return { name: 'unknown', result: text, error: null };
  };

  // Use toolCalls metadata if available (from messageFactory), otherwise parse text
  let toolName: string;
  let result: unknown = null;
  let error: { message: string; details?: unknown } | null = null;
  let args: unknown = {};
  let duration: number | undefined;

  if (message.toolCalls && message.toolCalls.length > 0) {
    // Use rich metadata from messageFactory
    const toolCall = message.toolCalls[0]; // Take first tool call
    toolName = toolCall.name;
    args = toolCall.args;
    duration = message.responseTime; // Duration from message metadata
    
    // Parse result/error from text for display
    const parsed = parseToolMessage(message.text);
    result = parsed.result;
    error = parsed.error;
  } else {
    // Fallback to text parsing for legacy messages
    const parsed = parseToolMessage(message.text);
    toolName = parsed.name;
    result = parsed.result;
    error = parsed.error;
  }

  const tool = getTool(toolName);
  
  // Extract additional details from raw data if needed (for legacy messages)
  if (message.raw && Array.isArray(message.raw) && (!message.toolCalls || message.toolCalls.length === 0)) {
    const aggregate = message.raw.find((r: any) => r?.aggregate);
    if (aggregate && typeof aggregate === 'object' && 'summary' in aggregate) {
      const summary = (aggregate as any).summary;
      if (summary && typeof summary.totalDurationMs === 'number') {
        duration = Math.round(summary.totalDurationMs);
      }
    }
    
    const toolData = message.raw.find((r: any) => r?.name === toolName);
    if (toolData && typeof toolData === 'object' && 'args' in toolData) {
      args = (toolData as any).args;
    }
  }

  const status = message.status === 'sending' ? 'running' : 
                 (error ? 'failed' : 'success');

  const Icon = getCategoryIcon(tool?.category);
  const StatusIcon = getStatusIcon(status);
  
  const hasArgs: boolean = (() => {
    if (args === null || args === undefined) return false;
    if (typeof args === 'object') {
      if (Array.isArray(args)) return args.length > 0;
      try {
        return Object.keys(args as Record<string, unknown>).length > 0;
      } catch {
        return true;
      }
    }
    return true;
  })();

  const getResultPreview = () => {
    if (status === 'running' && !result && !error) return 'Executing...';
    if (error) return error.message;
    if (!result) return '';
    
    const str = typeof result === 'object' ? JSON.stringify(result) : String(result);
    return str.length > 60 ? str.substring(0, 60) + '...' : str;
  };

  const badges = [
    // Initiator badge
    <Badge key="initiator" size="1" variant="soft" color="orange">
      <Flex align="center" gap="1">
        {message.isUser ? <User size={8} /> : <Bot size={8} />}
        <Text size="1">{message.isUser ? 'user' : 'assistant'}</Text>
      </Flex>
    </Badge>,
    // Duration badge
    ...(duration !== undefined ? [
      <Badge key="duration" size="1" variant="soft" color="orange">
        <Text size="1">{duration}ms</Text>
      </Badge>
    ] : []),
    // Status badge
    <Badge key="status" size="1" variant="soft" color="orange">
      <Flex align="center" justify="center">
        <StatusIcon size={10} className={status === 'running' ? 'animate-spin' : ''} />
      </Flex>
    </Badge>
  ];

  return (
    <BaseBubble
      message={message}
      icon={<Icon size={14} style={{ color: 'var(--orange-9)' }} />}
      title={toolName}
      badges={badges}
      details={<DetailsQuick message={message} />}
    >
      {/* Compact preview content */}
      <Box style={{ width: '100%' }}>
        {/* Compact args preview */}
        {hasArgs && (
          <Text size="1" color="gray" style={{ 
            fontFamily: 'monospace',
            display: 'block',
            marginBottom: '2px',
            wordWrap: 'break-word',
            overflowWrap: 'break-word'
          }}>
            ({typeof args === 'object' && args !== null
              ? Object.keys(args as Record<string, unknown>).join(', ')
              : String(args).substring(0, 20)})
          </Text>
        )}

        {/* Result preview */}
        <Text size="1" color={error ? "red" : "gray"} style={{ 
          fontFamily: 'monospace',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
          display: 'block',
          wordWrap: 'break-word',
          overflowWrap: 'break-word'
        }}>
          {getResultPreview()}
        </Text>
      </Box>
    </BaseBubble>
  );
};
