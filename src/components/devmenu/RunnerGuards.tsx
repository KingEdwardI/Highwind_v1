import { Flex, Switch, Text, TextField, Button } from '@radix-ui/themes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { resetDefaults } from '../../store/devSlice';
import SectionCard from './SectionCard';

type RunnerGuardsProps = {
  timeoutMs: number;
  maxOutputKB: number;
  maxParallel: number;
  dryRun: boolean;
  exposeOpenAITools?: boolean;
  useOllamaXmlPrompt?: boolean;
  onChange: (field: 'timeoutMs' | 'maxOutputKB' | 'maxParallel' | 'dryRun' | 'exposeOpenAITools' | 'useOllamaXmlPrompt', value: number | boolean) => void;
};

const RunnerGuards = ({ timeoutMs, maxOutputKB, maxParallel, dryRun, exposeOpenAITools, useOllamaXmlPrompt, onChange }: RunnerGuardsProps) => {
  const dispatch = useAppDispatch();
  const conversationId = useAppSelector(s => s.chat.currentConversationId);
  return (
    <SectionCard title="Runner Guards">
      <Flex direction="column" gap="2">
        <Flex align="center" justify="between" gap="3">
          <Text size="2" style={{ width: 140 }}>Timeout (ms)</Text>
          <TextField.Root type="number" size="1" value={timeoutMs.toString()} onChange={(e) => onChange('timeoutMs', parseInt(e.target.value) || 10000)} style={{ width: 96 }} />
        </Flex>
        <Flex align="center" justify="between" gap="3">
          <Text size="2" style={{ width: 140 }}>Max Output (KB)</Text>
          <TextField.Root type="number" size="1" value={maxOutputKB.toString()} onChange={(e) => onChange('maxOutputKB', parseInt(e.target.value) || 1024)} style={{ width: 96 }} />
        </Flex>
        <Flex align="center" justify="between" gap="3">
          <Text size="2" style={{ width: 140 }}>Max Parallel</Text>
          <TextField.Root type="number" size="1" value={maxParallel.toString()} onChange={(e) => onChange('maxParallel', parseInt(e.target.value) || 3)} style={{ width: 96 }} />
        </Flex>
        <Flex align="center" justify="between" gap="3">
          <Text size="2" style={{ width: 140 }}>Dry Run Mode</Text>
          <Switch checked={dryRun} onCheckedChange={(checked) => onChange('dryRun', checked)} size="1" />
        </Flex>
        <Flex align="center" justify="between" gap="3">
          <Text size="2" style={{ width: 140 }}>Expose OpenAI Tools</Text>
          <Switch checked={!!exposeOpenAITools} onCheckedChange={(checked) => onChange('exposeOpenAITools', checked)} size="1" />
        </Flex>
        <Flex align="center" justify="between" gap="3">
          <Text size="2" style={{ width: 140 }}>Ollama XML Tool Calls</Text>
          <Switch checked={!!useOllamaXmlPrompt} onCheckedChange={(checked) => onChange('useOllamaXmlPrompt', checked)} size="1" />
        </Flex>
        <Flex justify="end" mt="2">
          <Button size="1" variant="soft" onClick={() => conversationId && dispatch(resetDefaults(conversationId))}>
            Reset
          </Button>
        </Flex>
      </Flex>
    </SectionCard>
  );
};

export default RunnerGuards;


