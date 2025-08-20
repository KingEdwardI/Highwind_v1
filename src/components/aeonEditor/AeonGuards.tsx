import { Box, Flex, TextField } from '@radix-ui/themes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateAeon } from '../../store/aeonsSlice';
import SectionCard from '../devmenu/SectionCard';
import { LabeledField, LabeledSwitch } from './FormComponents';

export const AeonGuards = ({ aeonId }: { aeonId: string }) => {
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  if (!aeon) return null;
  
  const { defaults } = aeon.profile;
  
  return (
    <SectionCard title="Runner Guards">
      <Flex gap="4" wrap="wrap" p="4">
        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <LabeledField label="Timeout (ms)">
            <TextField.Root 
              type="number" 
              size="1" 
              value={defaults.timeoutMs.toString()} 
              onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { profile: { defaults: { ...defaults, timeoutMs: parseInt(e.target.value) || 10000 } } as any } }))} 
              style={{ width: 140 }} 
            />
          </LabeledField>
        </Box>
        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <LabeledField label="Max Output (KB)">
            <TextField.Root 
              type="number" 
              size="1" 
              value={defaults.maxOutputKB.toString()} 
              onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { profile: { defaults: { ...defaults, maxOutputKB: parseInt(e.target.value) || 1024 } } as any } }))} 
              style={{ width: 140 }} 
            />
          </LabeledField>
        </Box>
        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <LabeledField label="Max Parallel">
            <TextField.Root 
              type="number" 
              size="1" 
              value={defaults.maxParallel.toString()} 
              onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { profile: { defaults: { ...defaults, maxParallel: parseInt(e.target.value) || 3 } } as any } }))} 
              style={{ width: 140 }} 
            />
          </LabeledField>
        </Box>
        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <LabeledSwitch 
            label="Dry Run Mode" 
            checked={defaults.dryRun} 
            onChange={(checked) => dispatch(updateAeon({ id: aeonId, changes: { profile: { defaults: { ...defaults, dryRun: checked } } as any } }))} 
          />
        </Box>
        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <LabeledSwitch 
            label="Expose OpenAI Tools" 
            checked={!!defaults.exposeOpenAITools} 
            onChange={(checked) => dispatch(updateAeon({ id: aeonId, changes: { profile: { defaults: { ...defaults, exposeOpenAITools: checked } } as any } }))} 
          />
        </Box>
        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <LabeledSwitch 
            label="Ollama XML Tool Calls" 
            checked={!!defaults.useOllamaXmlPrompt} 
            onChange={(checked) => dispatch(updateAeon({ id: aeonId, changes: { profile: { defaults: { ...defaults, useOllamaXmlPrompt: checked } } as any } }))} 
          />
        </Box>
      </Flex>
    </SectionCard>
  );
};
