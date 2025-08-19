import { Box, Text, TextField, Flex, Button } from '@radix-ui/themes';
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
  const { temperature, maxTokens, topP, topK } = profile.modelParams;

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
            value={maxTokens.toString()} 
            onChange={(e) => handleMaxTokensChange(parseInt(e.target.value) || 0)} 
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
          <input
            type="range"
            min="0"
            max="2"
            step="0.1"
            value={temperature}
            onChange={(e) => handleTemperatureChange(parseFloat(e.target.value))}
            style={{ width: '100%' }}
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
          <input
            type="range"
            min="0"
            max="1"
            step="0.05"
            value={topP}
            onChange={(e) => handleTopPChange(parseFloat(e.target.value))}
            style={{ width: '100%' }}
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
          <input
            type="range"
            min="1"
            max="100"
            step="1"
            value={topK}
            onChange={(e) => handleTopKChange(parseInt(e.target.value))}
            style={{ width: '100%' }}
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
