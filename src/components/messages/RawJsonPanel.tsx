import { Box, Text, Code } from "@radix-ui/themes";

type RawJsonPanelProps = {
  value: unknown[] | undefined;
};

export const RawJsonPanel = ({ value }: RawJsonPanelProps) => {
  if (!Array.isArray(value) || value.length === 0) return null;
  // Prefer the final aggregate chunk if present, otherwise show the last non-aggregate line
  const aggregate = [...value].reverse().find((v) => typeof v === 'object' && v !== null && (v as any).aggregate) as unknown | undefined;
  const last = [...value].reverse().find((v) => typeof v === 'object' && v !== null && !(v as any).aggregate) as unknown | undefined;
  const display = aggregate ?? last ?? value[value.length - 1];

  return (
    <details style={{ marginTop: 8 }}>
      <summary style={{ cursor: 'pointer' }}>
        <Text size="1" color="gray">View raw JSON</Text>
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
          {typeof display === 'object' ? JSON.stringify(display, null, 2) : String(display)}
        </Code>
      </Box>
    </details>
  );
};


