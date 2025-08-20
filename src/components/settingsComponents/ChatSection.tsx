// Chat behavior settings section component

import { Box, Text, TextField, Switch, Flex, TextArea } from '@radix-ui/themes';

interface ChatSectionProps {
  maxTokens: number;
  temperature: number;
  systemMessageEnabled: boolean;
  systemMessagePrompt: string;
  storeRawChunks: boolean;
  onMaxTokensChange: (value: number) => void;
  onTemperatureChange: (value: number) => void;
  onSystemMessageEnabledChange: (value: boolean) => void;
  onSystemMessagePromptChange: (value: string) => void;
  onStoreRawChunksChange: (value: boolean) => void;
}

export const ChatSection = ({
  maxTokens,
  temperature,
  systemMessageEnabled,
  systemMessagePrompt,
  storeRawChunks,
  onMaxTokensChange,
  onTemperatureChange,
  onSystemMessageEnabledChange,
  onSystemMessagePromptChange,
  onStoreRawChunksChange
}: ChatSectionProps) => {
  return (
    <Box>
      <Text size="4" weight="bold" style={{ marginBottom: '12px', display: 'block' }}>
        Chat Settings
      </Text>
      
      <Box style={{ marginBottom: '16px' }}>
        <Text size="2" style={{ marginBottom: '8px', display: 'block' }}>
          Max Tokens
        </Text>
        <TextField.Root
          type="number"
          value={maxTokens.toString()}
          onChange={(e) => onMaxTokensChange(parseInt(e.target.value) || 0)}
          min="1"
          max="4000"
          style={{ width: '120px' }}
        />
        <Text size="1" color="gray" style={{ display: 'block', marginTop: '4px' }}>
          Maximum response length (1-4000)
        </Text>
      </Box>
      
      <Box style={{ marginBottom: '16px' }}>
        <Text size="2" style={{ marginBottom: '8px', display: 'block' }}>
          Temperature: {temperature}
        </Text>
        <input
          type="range"
          min="0"
          max="2"
          step="0.1"
          value={temperature}
          onChange={(e) => onTemperatureChange(parseFloat(e.target.value))}
          style={{ width: '100%' }}
        />
        <Text size="1" color="gray" style={{ display: 'block', marginTop: '4px' }}>
          Creativity level (0 = focused, 2 = creative)
        </Text>
      </Box>
      
      <Box>
        <Flex justify="between" align="center" style={{ marginBottom: '8px' }}>
          <Box>
            <Text size="2" weight="medium">System Message</Text>
            <Text size="1" color="gray" style={{ display: 'block' }}>
              Enable default system prompt for new conversations
            </Text>
          </Box>
          <Switch
            checked={systemMessageEnabled}
            onCheckedChange={onSystemMessageEnabledChange}
          />
        </Flex>
        
        {systemMessageEnabled && (
          <TextArea
            placeholder="Enter default system prompt..."
            value={systemMessagePrompt}
            onChange={(e) => onSystemMessagePromptChange(e.target.value)}
            style={{ minHeight: '80px' }}
          />
        )}
      </Box>
      
      <Box style={{ marginTop: '16px' }}>
        <Flex justify="between" align="center" style={{ marginBottom: '8px' }}>
          <Box>
            <Text size="2" weight="medium">Store Raw Streaming Chunks</Text>
            <Text size="1" color="gray" style={{ display: 'block' }}>
              Store detailed streaming data for debugging (increases storage usage)
            </Text>
          </Box>
          <Switch
            checked={storeRawChunks}
            onCheckedChange={onStoreRawChunksChange}
          />
        </Flex>
      </Box>
    </Box>
  );
};
