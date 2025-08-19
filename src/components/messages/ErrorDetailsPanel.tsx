import { Box, Text, Code } from "@radix-ui/themes";

type ErrorDetailsPanelProps = {
  details: unknown;
};

export const ErrorDetailsPanel = ({ details }: ErrorDetailsPanelProps) => {
  if (!details) return null;
  return (
    <details style={{ marginTop: 8 }}>
      <summary style={{ cursor: 'pointer' }}>
        <Text size="1" color="gray">Error details</Text>
      </summary>
      <Box style={{ 
        marginTop: 8, 
        backgroundColor: 'var(--gray-2)', 
        border: '1px solid var(--gray-6)',
        borderRadius: 8, 
        padding: 8 
      }}>
        <Code
          size="1"
          style={{
            display: 'block',
            whiteSpace: 'pre-wrap',
            wordBreak: 'break-word',
            lineHeight: 1.35
          }}
        >
          {typeof details === 'object' ? JSON.stringify(details, null, 2) : String(details)}
        </Code>
      </Box>
    </details>
  );
};


