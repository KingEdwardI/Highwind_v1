import { Box, Text } from "@radix-ui/themes";
import { JsonViewer } from "@textea/json-viewer";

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
        <JsonViewer 
          value={details as object}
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


