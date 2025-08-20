import { Box, Button, Text, Badge, Code, Flex } from "@radix-ui/themes";
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, ChevronRight, Wrench } from "lucide-react";
import { useState } from "react";
import type { Message } from "../../../store/chatSlice";

interface SectionToolCallsProps {
  message: Message;
}

export const SectionToolCalls = ({ message }: SectionToolCallsProps) => {
  const [showToolCalls, setShowToolCalls] = useState(false);
  
  // Check if message has detected tool calls
  const hasToolCalls = Array.isArray(message.toolCalls) && message.toolCalls.length > 0;
  
  if (!hasToolCalls) {
    // Always show empty space as requested
    return <Box style={{ height: '1px' }} />;
  }

  return (
    <Box>
      <Button
        size="1"
        variant="ghost"
        onClick={() => setShowToolCalls(!showToolCalls)}
        style={{ marginBottom: '4px' }}
      >
        <Box style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {showToolCalls ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          <Wrench size={12} />
          <Text size="1">Tool Calls ({message.toolCalls!.length})</Text>
        </Box>
      </Button>

      <Collapsible.Root open={showToolCalls}>
        <Collapsible.Content>
          <Flex direction="column" gap="2">
            {message.toolCalls!.map((call, idx) => (
              <Box key={`${message.id}-toolcall-${idx}`} style={{ 
                background: 'var(--gray-2)',
                padding: '8px',
                borderRadius: '4px',
                border: '1px solid var(--gray-4)'
              }}>
                <Flex align="center" gap="2" style={{ marginBottom: '6px' }}>
                  <Badge size="1" color="gray">{idx + 1}</Badge>
                  <Text size="1" weight="bold" style={{ fontFamily: 'monospace' }}>
                    {(call as any).name}
                  </Text>
                  {('format' in (call as any)) && (call as any).format && (
                    <Badge size="1" variant="soft">{(call as any).format as string}</Badge>
                  )}
                </Flex>
                <Text size="1" color="gray" style={{ marginBottom: '4px' }}>Arguments</Text>
                <Code
                  size="1"
                  style={{
                    display: 'block',
                    padding: '6px',
                    borderRadius: '4px',
                    background: 'var(--gray-3)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    fontSize: '11px',
                    lineHeight: 1.4
                  }}
                >
                  {typeof (call as any).args === 'object' && (call as any).args !== null 
                    ? JSON.stringify((call as any).args, null, 2) 
                    : String((call as any).args)}
                </Code>
                <Text size="1" color="gray" style={{ marginTop: '6px', marginBottom: '4px' }}>Raw</Text>
                <Code
                  size="1"
                  style={{
                    display: 'block',
                    padding: '6px',
                    borderRadius: '4px',
                    background: 'var(--gray-3)',
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    fontSize: '11px',
                    lineHeight: 1.4
                  }}
                >
                  {(() => {
                    const raw = (call as any).raw;
                    if (typeof raw === 'string') return raw;
                    try { return JSON.stringify(raw, null, 2); } catch { return String(raw); }
                  })()}
                </Code>
              </Box>
            ))}
          </Flex>
        </Collapsible.Content>
      </Collapsible.Root>
    </Box>
  );
};
