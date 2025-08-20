import { Box, Text } from "@radix-ui/themes";
import type { Message } from "../../../store/chatSlice";

interface SectionParsedProps {
  message: Message;
}

export const SectionParsed = ({ message }: SectionParsedProps) => {
  return (
    <Box>
      <Text size="1" color="gray" weight="medium" style={{ marginBottom: '4px', display: 'block' }}>
        Raw Output
      </Text>
      <Box style={{ 
        padding: '8px 12px',
        background: 'var(--gray-2)',
        borderRadius: '4px',
        border: '1px solid var(--gray-4)',
        fontSize: '12px',
        fontFamily: 'var(--font-family)',
        whiteSpace: 'pre-wrap',
        wordBreak: 'break-word',
        overflowWrap: 'break-word',
        maxHeight: '200px',
        overflow: 'auto',
        maxWidth: '100%',
        boxSizing: 'border-box'
      }}>
        {message.text}
      </Box>
    </Box>
  );
};
