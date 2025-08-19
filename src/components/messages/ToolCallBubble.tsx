import { Box, Card, Flex, Text, Badge, Code } from '@radix-ui/themes';
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, ChevronRight, Wrench, Clock, CheckCircle, XCircle, Loader } from 'lucide-react';
import { useState } from 'react';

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
  // Could expand with more icons based on category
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
  const [argsOpen, setArgsOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(true);
  
  const Icon = getCategoryIcon(category);
  const StatusIcon = getStatusIcon(status);
  const statusColor = getStatusColor(status);
  
  const hasArgs = args && (
    (typeof args === 'object' && Object.keys(args).length > 0) ||
    (Array.isArray(args) && args.length > 0) ||
    (typeof args !== 'object')
  );

  return (
    <Box className="tool-call-bubble">
      <Card>
        {/* Header */}
        <Box className="tool-call-header" style={{ padding: '12px 16px' }}>
          <Flex align="center" gap="3" justify="between">
            <Flex align="center" gap="2">
              <Icon size={16} style={{ color: 'var(--gray-11)' }} />
              <Text size="2" weight="medium" style={{ fontFamily: 'monospace' }}>
                {toolName}
              </Text>
            </Flex>
            
            <Flex align="center" gap="2">
              {duration !== undefined && (
                <Badge size="1" variant="soft" color="gray">
                  <Clock size={10} />
                  <Text size="1" style={{ marginLeft: '4px' }}>{duration}ms</Text>
                </Badge>
              )}
              <Badge size="1" variant="soft" color={statusColor}>
                <StatusIcon size={12} className={status === 'running' ? 'animate-spin' : ''} />
                <Text size="1" style={{ marginLeft: '4px' }}>{status}</Text>
              </Badge>
            </Flex>
          </Flex>
        </Box>

        {/* Arguments Section */}
        {hasArgs && (
          <Box className="tool-call-args">
            <Flex
              align="center"
              gap="1"
              style={{ padding: '8px 16px', cursor: 'pointer' }}
              onClick={() => setArgsOpen(!argsOpen)}
            >
              <Box style={{ display: 'inline-flex', alignItems: 'center' }}>
                {argsOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </Box>
              <Text size="1" color="gray">Arguments</Text>
            </Flex>
            
            <Collapsible.Root open={argsOpen}>
              <Collapsible.Content>
                <Box style={{ padding: '0 16px 12px 36px' }}>
                  <Code
                    size="1"
                    style={{
                      display: 'block',
                      padding: '8px',
                      borderRadius: '4px',
                      background: 'var(--gray-1)',
                      whiteSpace: 'pre-wrap',
                      wordBreak: 'break-word'
                    }}
                  >
                    {typeof args === 'object' ? JSON.stringify(args, null, 2) : String(args)}
                  </Code>
                </Box>
              </Collapsible.Content>
            </Collapsible.Root>
          </Box>
        )}

        {/* Result Section */}
        {(result !== undefined || error) && (
          <Box className="tool-call-result">
            <Flex
              align="center"
              gap="1"
              style={{ padding: '8px 16px', cursor: 'pointer' }}
              onClick={() => setResultOpen(!resultOpen)}
            >
              <Box style={{ display: 'inline-flex', alignItems: 'center' }}>
                {resultOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </Box>
              <Text size="1" color="gray">
                {error ? 'Error' : 'Result'}
              </Text>
            </Flex>
            
            <Collapsible.Root open={resultOpen}>
              <Collapsible.Content>
                <Box style={{ padding: '0 16px 12px 36px' }}>
                  {error ? (
                    <Box>
                      <Text size="2" color="red" style={{ display: 'block', marginBottom: 4 }}>
                        {error.message}
                      </Text>
                      {error.details && (
                        <Code
                          size="1"
                          style={{
                            display: 'block',
                            padding: '8px',
                            borderRadius: '4px',
                            background: 'var(--gray-1)',
                            whiteSpace: 'pre-wrap',
                            wordBreak: 'break-word',
                            marginTop: '8px'
                          }}
                        >
                          {typeof error.details === 'object' ? JSON.stringify(error.details, null, 2) : String(error.details)}
                        </Code>
                      )}
                    </Box>
                  ) : (
                    <Code
                      size="1"
                      style={{
                        display: 'block',
                        padding: '8px',
                        borderRadius: '4px',
                        background: 'var(--gray-1)',
                        whiteSpace: 'pre-wrap',
                        wordBreak: 'break-word'
                      }}
                    >
                      {typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result)}
                    </Code>
                  )}
                </Box>
              </Collapsible.Content>
            </Collapsible.Root>
          </Box>
        )}

        {/* Empty state for running with no result yet */}
        {status === 'running' && !result && !error && (
          <Box style={{ padding: '16px', textAlign: 'center' }}>
            <Flex align="center" justify="center" gap="2">
              <Loader size={14} className="animate-spin" style={{ color: 'var(--gray-9)' }} />
              <Text size="1" color="gray">Executing...</Text>
            </Flex>
          </Box>
        )}
      </Card>
    </Box>
  );
};