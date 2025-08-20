import { Box, Flex, Text, TextField, Slider } from '@radix-ui/themes';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { updateAeon } from '../../store/aeonsSlice';
import SectionCard from '../devmenu/SectionCard';

export const AeonModelParams = ({ aeonId }: { aeonId: string }) => {
  const dispatch = useAppDispatch();
  const aeon = useAppSelector((s) => s.aeons.aeons[aeonId]);
  if (!aeon) return null;
  
  // Add null checks and fallback values
  const modelParams = aeon.profile?.modelParams;
  if (!modelParams) return null;
  
  const { 
    temperature = 0.7, 
    maxTokens = 2048, 
    topP = 0.9, 
    topK = 40 
  } = modelParams;
  
  return (
    <SectionCard title="Model Parameters">
      <Flex gap="4" wrap="wrap" p="4">
        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <Flex align="center" justify="between" gap="3">
            <Text size="2" style={{ width: 140 }}>Max Tokens</Text>
            <TextField.Root 
              type="number" 
              size="1" 
              value={maxTokens?.toString() || '2048'} 
              onChange={(e) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { maxTokens: parseInt(e.target.value) || 2048 } as any } as any } }))}
              style={{ width: 120 }} 
              min="1"
              max="4000"
            />
          </Flex>
        </Box>

        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <Flex direction="column" gap="2">
            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Temperature</Text>
              <Text size="2" style={{ width: 96, textAlign: 'center' }}>{temperature || 0.7}</Text>
            </Flex>
            <Slider
              value={[temperature || 0.7]}
              onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { temperature: value } as any } as any } }))}
              min={0}
              max={2}
              step={0.1}
              style={{ width: '100%' }}
            />
          </Flex>
        </Box>

        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <Flex direction="column" gap="2">
            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Top P</Text>
              <Text size="2" style={{ width: 96, textAlign: 'center' }}>{topP || 0.9}</Text>
            </Flex>
            <Slider
              value={[topP || 0.9]}
              onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { topP: value } as any } as any } }))}
              min={0}
              max={1}
              step={0.05}
              style={{ width: '100%' }}
            />
          </Flex>
        </Box>

        <Box style={{ flex: '1 1 48%', minWidth: 300 }}>
          <Flex direction="column" gap="2">
            <Flex align="center" justify="between" gap="3">
              <Text size="2" style={{ width: 140 }}>Top K</Text>
              <Text size="2" style={{ width: 96, textAlign: 'center' }}>{topK || 40}</Text>
            </Flex>
            <Slider
              value={[topK || 40]}
              onValueChange={([value]) => dispatch(updateAeon({ id: aeonId, changes: { profile: { modelParams: { topK: value } as any } as any } }))}
              min={1}
              max={100}
              step={1}
              style={{ width: '100%' }}
            />
          </Flex>
        </Box>
      </Flex>
    </SectionCard>
  );
};
