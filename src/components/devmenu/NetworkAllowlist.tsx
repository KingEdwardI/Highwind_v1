import { Badge, Box, Button, Flex, Text, TextField } from '@radix-ui/themes';
import SectionCard from './SectionCard';

type NetworkAllowlistProps = {
  domains: string[];
  newDomain: string;
  setNewDomain: (s: string) => void;
  onAdd: () => void;
  onRemove: (d: string) => void;
};

const NetworkAllowlist = ({ domains, newDomain, setNewDomain, onAdd, onRemove }: NetworkAllowlistProps) => {
  return (
    <SectionCard title="Network Allowlist">
      <Flex direction="column" gap="2">
        <Flex gap="2" align="center">
          <TextField.Root placeholder="example.com" value={newDomain} onChange={(e) => setNewDomain(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && onAdd()} style={{ flex: 1 }} size="1" />
          <Button onClick={onAdd} size="1" variant="solid">Add</Button>
        </Flex>
        {domains.length > 0 ? (
          <Box style={{ padding: 6, borderRadius: 'var(--radius-2)', backgroundColor: 'var(--gray-1)' }}>
            <Flex wrap="wrap" gap="2">
              {domains.map((domain) => (
                <Badge key={domain} variant="soft" style={{ display: 'flex', alignItems: 'center', gap: '4px', paddingRight: '2px' }}>
                  {domain}
                  <Button size="1" variant="ghost" style={{ padding: '2px', width: '18px', height: '18px', minWidth: '18px', marginLeft: '4px' }} onClick={() => onRemove(domain)}>×</Button>
                </Badge>
              ))}
            </Flex>
          </Box>
        ) : (
          <Box style={{ padding: 10, borderRadius: 'var(--radius-2)', backgroundColor: 'var(--gray-2)', textAlign: 'center' as const }}>
            <Text size="2" color="gray">Network requests will be blocked</Text>
          </Box>
        )}
      </Flex>
    </SectionCard>
  );
};

export default NetworkAllowlist;


