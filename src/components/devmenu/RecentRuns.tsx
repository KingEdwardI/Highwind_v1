import { Badge, Box, Flex, ScrollArea, Text } from '@radix-ui/themes';
import SectionCard from './SectionCard';

type Run = { ok: boolean; name: string; ms: number; ts: number };

const formatDuration = (ms: number): string => {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
};

const RecentRuns = ({ runs }: { runs: Run[] }) => {
  return (
    <SectionCard title="Recent Runs">
      {runs.length === 0 ? (
        <Box style={{ padding: 8, borderRadius: 'var(--radius-2)', backgroundColor: 'var(--gray-2)', textAlign: 'center' as const }}>
          <Text size="2" color="gray">No recent tool executions</Text>
        </Box>
      ) : (
        <Box style={{ borderRadius: 'var(--radius-2)', backgroundColor: 'var(--gray-1)' }}>
          <ScrollArea type="scroll" scrollbars="vertical" style={{ maxHeight: 120, padding: 4 }}>
            <Flex direction="column" gap="1">
              {runs.slice(-10).reverse().map((run, index) => (
                <Flex key={index} align="center" justify="between" p="2" style={{ backgroundColor: 'var(--gray-2)', borderRadius: 'var(--radius-1)', border: '1px solid var(--gray-5)' }}>
                  <Flex align="center" gap="2">
                    <Badge color={run.ok ? 'green' : 'red'} size="1">{run.ok ? '✓' : '✗'}</Badge>
                    <Text size="2" weight="medium">{run.name}</Text>
                  </Flex>
                  <Flex align="center" gap="3">
                    <Text size="1" color="gray" style={{ minWidth: 40, textAlign: 'right' }}>{formatDuration(run.ms)}</Text>
                    <Text size="1" color="gray" style={{ minWidth: 80, textAlign: 'right' }}>{new Date(run.ts).toLocaleTimeString()}</Text>
                  </Flex>
                </Flex>
              ))}
            </Flex>
          </ScrollArea>
        </Box>
      )}
    </SectionCard>
  );
};

export default RecentRuns;


