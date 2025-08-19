import { Box, Text } from "@radix-ui/themes";
import { JsonViewer } from "@textea/json-viewer";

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
        <JsonViewer 
          value={display as unknown}
          theme="dark"
          defaultInspectDepth={1}
          indentWidth={2}
          enableClipboard={false}
          displayDataTypes={false}
          style={{ fontSize: 12, lineHeight: 1.35, fontFamily: 'Fira Code, SF Mono, Monaco, Cascadia Code, Roboto Mono, monospace' }}
        />
      </Box>
    </details>
  );
};


