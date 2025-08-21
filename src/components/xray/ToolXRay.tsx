import { Box, Card, Flex, Text, Badge, Code } from "@radix-ui/themes";
import * as Collapsible from '@radix-ui/react-collapsible';
import { Wrench, Clock, AlertCircle, CheckCircle, ChevronDown, ChevronRight } from "lucide-react";
import { useState } from "react";
import { type Message } from "../../store/chatSlice";
import { getTool } from "../../tools/registry";

interface ToolXRayProps {
  message: Message;
}

export const ToolXRay = ({ message }: ToolXRayProps) => {
  const [expanded, setExpanded] = useState(false);
  
  // Parse tool message to extract details
  const parseToolMessage = (text: string) => {
    // Handle new format: **Tool: name** (category)\n```json\n{result}\n```
    const newFormatMatch = text.match(/^\*\*Tool:\s*([\w_]+)\*\*(?:\s*\([^)]+\))?\s*\n```json\n([\s\S]*?)\n```$/);
    if (newFormatMatch) {
      const [, name, resultStr] = newFormatMatch;
      try {
        const result = JSON.parse(resultStr);
        return { name, result, error: null, status: 'success' as const };
      } catch {
        return { name, result: resultStr, error: null, status: 'success' as const };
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
        return { name, result, error: null, status: 'success' as const };
      } catch {
        return { name, result: resultStr, error: null, status: 'success' as const };
      }
    } else if (errorMatch || failedMatch) {
      const match = errorMatch || failedMatch;
      const [, name, errorMsg] = match!;
      return { name, result: null, error: errorMsg, status: 'failed' as const };
    }
    
    return { name: 'unknown', result: text, error: null, status: 'unknown' as const };
  };
  
  // Use toolCalls metadata if available (from messageFactory), otherwise parse text
  let name: string;
  let result: unknown = null;
  let error: string | null = null;
  let args: unknown = {};
  let duration: number | undefined;

  if (message.toolCalls && message.toolCalls.length > 0) {
    // Use rich metadata from messageFactory
    const toolCall = message.toolCalls[0]; // Take first tool call
    name = toolCall.name;
    args = toolCall.args;
    duration = message.responseTime; // Duration from message metadata
    
    // Parse result/error from text for display
    const parsed = parseToolMessage(message.text);
    result = parsed.result;
    error = parsed.error;
  } else {
    // Fallback to text parsing for legacy messages
    const parsed = parseToolMessage(message.text);
    name = parsed.name;
    result = parsed.result;
    error = parsed.error;
  }

  const status = message.status === 'sending' ? 'running' : 
                 (error ? 'failed' : 'success');
  const tool = getTool(name);
  
  // Extract execution details from raw data
  let permission: string | undefined;
  let dryRun = false;
  let openAIFunctionCalls: any[] = [];
  
  if (message.raw && Array.isArray(message.raw)) {
    const aggregate = message.raw.find((r: any) => r?.aggregate);
    if (aggregate && typeof aggregate === 'object' && 'summary' in aggregate) {
      const summary = (aggregate as any).summary;
      if (summary && typeof summary.totalDurationMs === 'number') {
        duration = Math.round(summary.totalDurationMs);
      }
    }
    
    // Find tool invocation details (only for permission and dryRun, args come from toolCalls)
    const toolData = message.raw.find((r: any) => r?.name === name);
    if (toolData && typeof toolData === 'object') {
      permission = (toolData as any).permission;
      dryRun = (toolData as any).dryRun || false;
      // Only use raw args if toolCalls didn't provide them
      if (!message.toolCalls || message.toolCalls.length === 0) {
        args = (toolData as any).args || {};
      }
    }
    
    // Extract OpenAI native function calls from raw chunks
    const openaiAggregate = message.raw.find((r: any) => r?.provider === 'openai' && r?.functionCalls);
    if (openaiAggregate && (openaiAggregate as any).functionCalls) {
      openAIFunctionCalls = (openaiAggregate as any).functionCalls;
    }
  }
  
  const statusIcon = status === 'success' ? <CheckCircle size={14} /> :
                    status === 'failed' ? <AlertCircle size={14} /> : <Wrench size={14} />;
  
  return (
    <Box style={{ margin: '8px 0' }}>
      <Flex 
        align="center" 
        gap="2" 
        style={{ 
          cursor: 'pointer',
          padding: '8px',
          background: 'var(--gray-2)',
          borderRadius: '4px',
          border: '1px solid var(--gray-4)',
        }}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
        <Wrench size={14} />
        <Badge size="1" color="orange">{name}</Badge>
        {duration && (
          <>
            <Text size="1" color="gray">—</Text>
            <Flex align="center" gap="1">
              <Clock size={12} />
              <Text size="1" color="gray">{duration}ms</Text>
            </Flex>
          </>
        )}
        <Text size="1" color="gray">—</Text>
        <Flex align="center" gap="1">
          {statusIcon}
          <Badge size="1" color="orange">{status}</Badge>
        </Flex>
        {dryRun && (
          <Badge size="1" color="orange" variant="outline">DRY RUN</Badge>
        )}
      </Flex>
      
      <Collapsible.Root open={expanded}>
        <Collapsible.Content>
          <Card style={{ 
            marginTop: '4px', 
            marginLeft: '20px',
            background: 'var(--gray-1)' 
          }}>
            <Flex direction="column" gap="3">
              {/* Tool details */}
              <Flex direction="column" gap="2">
                <Text size="2" weight="bold">Tool Execution Details</Text>
                <Box style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'auto 1fr', 
                  gap: '8px',
                  fontSize: '12px'
                }}>
                  <Text color="gray">Name:</Text>
                  <Code size="1">{name}</Code>
                  
                  {tool && (
                    <>
                      <Text color="gray">Description:</Text>
                      <Text size="1">{tool.description}</Text>
                      
                      {tool.category && (
                        <>
                          <Text color="gray">Category:</Text>
                          <Badge size="1" color="orange">{tool.category}</Badge>
                        </>
                      )}
                    </>
                  )}
                  
                  <Text color="gray">Status:</Text>
                  <Flex align="center" gap="1">
                    {statusIcon}
                    <Badge size="1" color="orange">{status}</Badge>
                  </Flex>
                  
                  {duration && (
                    <>
                      <Text color="gray">Duration:</Text>
                      <Text>{duration}ms</Text>
                    </>
                  )}
                  
                  {permission && (
                    <>
                      <Text color="gray">Permission:</Text>
                      <Badge size="1" color="orange">
                        {permission}
                      </Badge>
                    </>
                  )}
                  
                  {dryRun && (
                    <>
                      <Text color="gray">Mode:</Text>
                      <Badge size="1" color="orange">DRY RUN</Badge>
                    </>
                  )}
                </Box>
              </Flex>
              
              {/* Arguments */}
              <Flex direction="column" gap="2">
                <Text size="2" weight="bold">Arguments</Text>
                <Box style={{ 
                  background: 'var(--gray-2)',
                  padding: '8px',
                  borderRadius: '4px',
                  fontSize: '11px',
                  fontFamily: 'var(--font-family)',
                  overflow: 'auto'
                }}>
                  <pre>{JSON.stringify(args, null, 2)}</pre>
                </Box>
              </Flex>
              
              {/* OpenAI Native Function Calls */}
              {openAIFunctionCalls.length > 0 && (
                <Flex direction="column" gap="2">
                  <Text size="2" weight="bold" color="blue">OpenAI Function Calls</Text>
                  <Box style={{ 
                    background: 'var(--blue-2)',
                    padding: '8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontFamily: 'var(--font-family)',
                    overflow: 'auto'
                  }}>
                    {openAIFunctionCalls.map((fc, index) => (
                      <Box key={index} style={{ marginBottom: '8px' }}>
                        <Text size="1" weight="bold">Call #{index + 1}</Text>
                        <Box style={{ marginLeft: '8px' }}>
                          <Text size="1" color="gray">ID: </Text>
                          <Code size="1">{fc.id}</Code>
                          <br />
                          <Text size="1" color="gray">Function: </Text>
                          <Code size="1">{fc.name}</Code>
                          <br />
                          <Text size="1" color="gray">Arguments: </Text>
                          <pre style={{ margin: '4px 0', fontSize: '10px' }}>
                            {fc.arguments || 'null'}
                          </pre>
                        </Box>
                      </Box>
                    ))}
                  </Box>
                </Flex>
              )}
              
              {/* Result or Error */}
              {status === 'success' && result !== null && (
                <Flex direction="column" gap="2">
                  <Text size="2" weight="bold">Result</Text>
                  <Box style={{ 
                    background: 'var(--green-2)',
                    padding: '8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontFamily: 'var(--font-family)',
                    overflow: 'auto',
                    maxHeight: '200px'
                  }}>
                    <pre>{typeof result === 'string' ? result : JSON.stringify(result, null, 2)}</pre>
                  </Box>
                </Flex>
              )}
              
              {status === 'failed' && error && (
                <Flex direction="column" gap="2">
                  <Text size="2" weight="bold" color="red">Error</Text>
                  <Box style={{ 
                    background: 'var(--red-2)',
                    padding: '8px',
                    borderRadius: '4px',
                    fontSize: '11px',
                    fontFamily: 'var(--font-family)'
                  }}>
                    <Text>{error}</Text>
                    {message.errorDetails ? (
                      <Box style={{ marginTop: '8px' }}>
                        <pre>{typeof message.errorDetails === 'string' 
                          ? message.errorDetails 
                          : JSON.stringify(message.errorDetails, null, 2)}</pre>
                      </Box>
                    ) : null}
                  </Box>
                </Flex>
              )}
              
              {message.raw && Array.isArray(message.raw) && (
                <Flex direction="column" gap="2">
                  <Text size="2" weight="bold">Execution Timeline</Text>
                  <Box style={{ fontSize: '11px' }}>
                    <Text size="1" color="gray">
                      Parse → Validate → Execute → Serialize
                    </Text>
                  </Box>
                </Flex>
              )}
            </Flex>
          </Card>
        </Collapsible.Content>
      </Collapsible.Root>
    </Box>
  );
};
