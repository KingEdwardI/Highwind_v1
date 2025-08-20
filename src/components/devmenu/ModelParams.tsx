import { Box, Text, Flex, Button, Slider, TextField } from '@radix-ui/themes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateModelParams, resetModelParams } from '../../store/devSlice';
import SectionCard from './SectionCard';

interface ModelParamsProps {
  conversationId: string;
}

export const ModelParams = ({ conversationId }: ModelParamsProps) => {
  const dispatch = useAppDispatch();
  const devState = useAppSelector(state => state.dev);
  
  const profile = devState.profiles[conversationId] || devState.globalDefaults;
  // Merge with global defaults to ensure all fields are defined (handles older persisted profiles)
  const mergedParams = {
    ...devState.globalDefaults.modelParams,
    ...(profile.modelParams || {}),
  };
  const { temperature, maxTokens, topP, topK } = mergedParams;

  const handleMaxTokensChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { maxTokens: value } }));
  };

  const handleTemperatureChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { temperature: value } }));
  };

  const handleTopPChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { topP: value } }));
  };

  const handleTopKChange = (value: number) => {
    dispatch(updateModelParams({ conversationId, modelParams: { topK: value } }));
  };

  return (
    <SectionCard title="Model Parameters">
      <Flex direction="column" gap="3">
        <Flex align="center" justify="between" gap="3">
          <Text size="2" style={{ width: 140 }}>Max Tokens</Text>
          <TextField.Root
            type="number"
            size="1"
            value={String(maxTokens)}
            onChange={(e) => {
              const parsed = parseInt(e.target.value, 10);
              const clamped = Number.isFinite(parsed)
                ? Math.max(1, Math.min(1_000_000, parsed))
                : devState.globalDefaults.modelParams.maxTokens;
              handleMaxTokensChange(clamped);
            }}
            style={{ width: 96 }}
            min="1"
            max="4000"
          />
        </Flex>
        
        <Flex direction="column" gap="2">
          <Flex align="center" justify="between" gap="3">
            <Text size="2" style={{ width: 140 }}>Temperature</Text>
            <Text size="2" style={{ width: 96, textAlign: 'center' }}>{temperature}</Text>
          </Flex>
          <Slider
            value={[temperature]}
            onValueChange={([v]) => handleTemperatureChange(parseFloat(v.toFixed(1)))}
            min={0}
            max={2}
            step={0.1}
          />
          <Text size="1" color="gray" style={{ textAlign: 'center' }}>
            Creativity level (0 = focused, 2 = creative)
          </Text>
        </Flex>

        <Flex direction="column" gap="2">
          <Flex align="center" justify="between" gap="3">
            <Text size="2" style={{ width: 140 }}>Top P</Text>
            <Text size="2" style={{ width: 96, textAlign: 'center' }}>{topP}</Text>
          </Flex>
          <Slider
            value={[topP]}
            onValueChange={([v]) => handleTopPChange(parseFloat(v.toFixed(2)))}
            min={0}
            max={1}
            step={0.05}
          />
          <Text size="1" color="gray" style={{ textAlign: 'center' }}>
            Nucleus sampling (0 = deterministic, 1 = diverse)
          </Text>
        </Flex>

        <Flex direction="column" gap="2">
          <Flex align="center" justify="between" gap="3">
            <Text size="2" style={{ width: 140 }}>Top K</Text>
            <Text size="2" style={{ width: 96, textAlign: 'center' }}>{topK}</Text>
          </Flex>
          <Slider
            value={[topK]}
            onValueChange={([v]) => handleTopKChange(Math.round(v))}
            min={1}
            max={100}
            step={1}
          />
          <Text size="1" color="gray" style={{ textAlign: 'center' }}>
            Top-k sampling (1 = greedy, 100 = diverse)
          </Text>
        </Flex>

        <Box style={{ 
          padding: '8px', 
          backgroundColor: 'var(--gray-3)', 
          borderRadius: 'var(--radius-1)',
          border: '1px solid var(--gray-6)',
          marginTop: '8px'
        }}>
          <Text size="1" color="gray" style={{ textAlign: 'center' }}>
            These settings apply to the current conversation only.
          </Text>
        </Box>

        <Flex justify="end" mt="2">
          <Button size="1" variant="soft" onClick={() => dispatch(resetModelParams(conversationId))}>
            Reset
          </Button>
        </Flex>
      </Flex>
    </SectionCard>
  );
};

export default ModelParams;
