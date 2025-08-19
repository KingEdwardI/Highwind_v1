import React from 'react';
import { Box, Button, Flex, Text, TextArea } from '@radix-ui/themes';

export function CommandInspector({
  name,
  description,
  visible,
  onClose,
  onRun,
}: {
  name: string;
  description?: string;
  visible: boolean;
  onClose: () => void;
  onRun: (args: unknown) => void;
}) {
  const [input, setInput] = React.useState('');
  React.useEffect(() => { setInput(''); }, [name, visible]);
  if (!visible) return null;
  return (
    <Box style={{
      position: 'fixed', right: 20, bottom: 88,
      width: 440, background: 'var(--gray-2)', border: '1px solid var(--gray-6)', borderRadius: 10,
      boxShadow: '0 16px 40px rgba(0,0,0,0.35)', padding: 12, zIndex: 1100,
    }}>
      <Flex align="center" justify="between" style={{ marginBottom: 8 }}>
        <Text size="3" style={{ fontWeight: 600 }}>
          :{name}
        </Text>
        <Button size="1" variant="ghost" onClick={onClose}>Close</Button>
      </Flex>
      {description && (
        <Text size="2" color="gray" style={{ display: 'block', marginBottom: 8 }}>{description}</Text>
      )}
      <Text size="1" color="gray" style={{ marginBottom: 4 }}>Arguments (JSON or space/comma separated)</Text>
      <TextArea value={input} onChange={(e) => setInput(e.target.value)} rows={4} style={{ width: '100%' }} />
      <Flex gap="2" style={{ marginTop: 10 }}>
        <Button size="2" variant="soft" onClick={() => onRun(input)}>
          Run
        </Button>
      </Flex>
    </Box>
  );
}


