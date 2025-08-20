import { Box, Flex, Text, Checkbox } from '@radix-ui/themes';

export const LabeledField = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <Flex align="center" justify="between" gap="3" style={{ width: '100%' }}>
    <Text size="2" style={{ width: 180 }}>{label}</Text>
    <Box style={{ marginLeft: '10%', flex: 1, display: 'flex', justifyContent: 'flex-start' }}>
      {children}
    </Box>
  </Flex>
);

export const LabeledSwitch = ({ label, checked, onChange }: { label: string; checked: boolean; onChange: (c: boolean) => void }) => (
  <Flex align="center" gap="3" style={{ width: '100%' }}>
    <Text size="2" style={{ width: 180 }}>{label}</Text>
    <Checkbox checked={checked} onCheckedChange={onChange} style={{ marginLeft: '10%' }} />
  </Flex>
);
