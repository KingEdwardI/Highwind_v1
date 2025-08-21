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
  
  // Parse tool message format: "**Tool: name** (category)\n```json\n{result}\n```" 
  const parseToolMessage = (text: string) => {
    // Handle new format: **Tool: name** (category)\n```json\n{result}\n```
    const newFormatMatch = text.match(/^\*\*Tool:\s*([\w_]+)\*\*(?:\s*\([^)]+\))?\s*\n```json\n([\s\S]*?)\n```$/);
    if (newFormatMatch) {
      const [, name, resultStr] = newFormatMatch;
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

  const { name: toolName, result, error } = parseToolMessage(message.text);
  const tool = getTool(toolName);
  
  // Extract duration and args from raw data if available
  let duration: number | undefined;
  let args: unknown = {};
  
  if (message.raw && Array.isArray(message.raw)) {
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
