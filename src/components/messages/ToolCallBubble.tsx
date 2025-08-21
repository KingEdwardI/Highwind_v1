import { Box, Card, Flex, Text, Badge, Code } from '@radix-ui/themes';
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, ChevronRight, Wrench, Clock, CheckCircle, XCircle, Loader, FileText, Database, Globe, Shield } from 'lucide-react';
import { useState } from 'react';
import { getTool } from '../../tools/registry';

interface ToolCallBubbleProps {
  toolName: string;
  args: unknown;
  result?: unknown;
  status: 'running' | 'success' | 'failed';
  duration?: number;
  error?: { message: string; details?: unknown };
  category?: string;
}

const getCategoryIcon = (category?: string) => {
  switch (category?.toLowerCase()) {
    case 'system':
      return Clock;
    case 'text':
      return FileText;
    case 'data':
    case 'database':
      return Database;
    case 'network':
    case 'web':
      return Globe;
    case 'security':
    case 'auth':
      return Shield;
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

const getStatusColor = (status: string): "gray" | "blue" | "green" | "red" => {
  switch (status) {
    case 'running':
      return 'blue';
    case 'success':
      return 'green';
    case 'failed':
      return 'red';
    default:
      return 'gray';
  }
};

export const ToolCallBubble = ({
  toolName,
  args,
  result,
  status,
  duration,
  error,
  category
}: ToolCallBubbleProps) => {
  const [expanded, setExpanded] = useState(false);
  
  // Get enhanced metadata from tool registry
  const toolDef = getTool(toolName);
  const displayName = toolDef?.title || toolName;
  const displayCategory = category || toolDef?.category;
  const description = toolDef?.description;
  const scopes = toolDef?.scopes;
  const sideEffects = toolDef?.sideEffects;
  
  const Icon = getCategoryIcon(displayCategory);
  const StatusIcon = getStatusIcon(status);
  const statusColor = getStatusColor(status);
  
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

  // Format compact result preview
  const getResultPreview = () => {
    if (status === 'running' && !result && !error) return 'Executing...';
    if (error) return error.message;
    if (!result) return '';
    
    const str = typeof result === 'object' ? JSON.stringify(result) : String(result);
    return str.length > 60 ? str.substring(0, 60) + '...' : str;
  };

  return (
    <Box className="tool-call-bubble">
      <Card style={{ padding: '8px 12px' }}>
        {/* Compact single-line header */}
        <Flex 
          align="center" 
          gap="2" 
          onClick={() => setExpanded(!expanded)}
          style={{ cursor: 'pointer' }}
        >
          <Box style={{ display: 'inline-flex', alignItems: 'center' }}>
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </Box>
          
          <Icon size={14} style={{ color: 'var(--gray-10)' }} />
          
          <Text size="1" weight="medium" style={{ fontFamily: 'monospace' }}>
            {displayName}
          </Text>
          
          {displayCategory && (
            <Badge size="1" variant="soft" color="gray">
              {displayCategory}
            </Badge>
          )}

          {/* Compact args preview */}
          {hasArgs && !expanded && (
            <Text size="1" color="gray" style={{ fontFamily: 'monospace' }}>
              ({typeof args === 'object' && args !== null
                ? Object.keys(args as Record<string, unknown>).join(', ')
                : String(args).substring(0, 20)})
            </Text>
          )}

          <Box style={{ flex: 1 }} />

          {/* Result preview when collapsed */}
          {!expanded && (
            <Text size="1" color={error ? "red" : "gray"} style={{ 
              fontFamily: 'monospace',
              maxWidth: '200px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {getResultPreview()}
            </Text>
          )}

          <Flex align="center" gap="1">
            {duration !== undefined && (
              <Badge size="1" variant="soft" color="gray">
                <Text size="1">{duration}ms</Text>
              </Badge>
            )}
            <Badge size="1" variant="soft" color={statusColor}>
              <StatusIcon size={10} className={status === 'running' ? 'animate-spin' : ''} />
            </Badge>
          </Flex>
        </Flex>

        {/* Expanded details */}
        <Collapsible.Root open={expanded}>
          <Collapsible.Content>
            <Box style={{ marginTop: '8px', paddingLeft: '20px' }}>
              {/* Tool Description */}
              {description && (
                <Box style={{ marginBottom: '8px' }}>
                  <Text size="1" color="gray" weight="medium">Description</Text>
                  <Text size="1" style={{ display: 'block', marginTop: '2px', color: 'var(--gray-11)' }}>
                    {description}
                  </Text>
                </Box>
              )}

              {/* Tool Metadata */}
              {(scopes || sideEffects !== undefined) && (
                <Box style={{ marginBottom: '8px' }}>
                  <Flex gap="1" wrap="wrap">
                    {scopes && scopes.map(scope => (
                      <Badge key={scope} size="1" variant="soft" color="blue">
                        {scope}
                      </Badge>
                    ))}
                    {sideEffects && (
                      <Badge size="1" variant="soft" color="orange">
                        side effects
                      </Badge>
                    )}
                  </Flex>
                </Box>
              )}

              {/* Arguments */}
              {hasArgs && (
                <Box style={{ marginBottom: '8px' }}>
                  <Text size="1" color="gray" weight="medium">Arguments</Text>
                  <Code
                    size="1"
                    style={{
                      display: 'block',
                      marginTop: '4px',
                      padding: '6px',
                      borderRadius: '4px',
                      background: 'var(--gray-2)',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word',
                      fontSize: '11px',
                      lineHeight: 1.4
                    }}
                  >
                    {typeof args === 'object' ? JSON.stringify(args, null, 2) : String(args)}
                  </Code>
                </Box>
              )}

              {/* Result */}
              {(result !== undefined || error) && (
                <Box>
                  <Text size="1" color="gray" weight="medium">
                    {error ? 'Error' : 'Result'}
                  </Text>
                  {error ? (
                    <Box>
                      <Text size="1" color="red" style={{ display: 'block', marginTop: '4px' }}>
                        {error.message}
                      </Text>
                      {(() => {
                        const details = error.details;
                        const show = details !== undefined && details !== null;
                        return show ? (
                          <Code
                            size="1"
                            style={{
                              display: 'block',
                              marginTop: '4px',
                              padding: '6px',
                              borderRadius: '4px',
                              background: 'var(--gray-2)',
                              whiteSpace: 'pre-wrap',
                              wordBreak: 'break-word',
                              fontSize: '11px',
                              lineHeight: 1.4
                            }}
                          >
                            {typeof details === 'object' ? JSON.stringify(details, null, 2) : String(details)}
                          </Code>
                        ) : null;
                      })()}
                    </Box>
                  ) : (
                    <Code
                      size="1"
                      style={{
                        display: 'block',
                        marginTop: '4px',
                        padding: '6px',
                        borderRadius: '4px',
                        background: 'var(--gray-2)',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word',
                        fontSize: '11px',
                        lineHeight: 1.4
                      }}
                    >
                      {typeof result === 'object' && result !== null
                        ? JSON.stringify(result, null, 2)
                        : String(result)}
                    </Code>
                  )}
                </Box>
              )}

              {/* Running state */}
              {status === 'running' && !result && !error && (
                <Flex align="center" gap="1">
                  <Loader size={12} className="animate-spin" style={{ color: 'var(--gray-9)' }} />
                  <Text size="1" color="gray">Executing...</Text>
                </Flex>
              )}
            </Box>
          </Collapsible.Content>
        </Collapsible.Root>
      </Card>
    </Box>
  );
};