import { Box, Button, Text } from "@radix-ui/themes";
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, ChevronRight, Eye } from "lucide-react";
import { useState } from "react";
import type { Message } from "../../../store/chatSlice";

interface SectionRawProps {
  message: Message;
}

export const SectionRaw = ({ message }: SectionRawProps) => {
  const [showRaw, setShowRaw] = useState(false);
  
  // Don't show section for user messages or if no raw data
  if (message.isUser || !message.raw || !Array.isArray(message.raw) || message.raw.length === 0) {
    // Always show empty space as requested
    return <Box style={{ height: '1px' }} />;
  }

  return (
    <Box>
      <Button
        size="1"
        variant="ghost"
        onClick={() => setShowRaw(!showRaw)}
        style={{ marginBottom: '4px' }}
      >
        <Box style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
          {showRaw ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          <Eye size={12} />
          <Text size="1">Raw</Text>
        </Box>
      </Button>
      
      <Collapsible.Root open={showRaw}>
        <Collapsible.Content>
          <Box style={{ 
            background: 'var(--gray-2)',
            padding: '8px',
            borderRadius: '4px',
            fontSize: '12px',
            fontFamily: 'var(--font-family)',
            border: '1px solid var(--gray-4)',
            whiteSpace: 'pre-wrap',
            maxHeight: '200px',
            overflow: 'auto'
          }}>
            {message.text}
          </Box>
        </Collapsible.Content>
      </Collapsible.Root>
    </Box>
  );
};
