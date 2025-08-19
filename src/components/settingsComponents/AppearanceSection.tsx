// Appearance settings section component

import { Box, Text, Switch, Flex } from '@radix-ui/themes';

interface AppearanceSectionProps {
  autoScroll: boolean;
  showTimestamps: boolean;
  onAutoScrollChange: (value: boolean) => void;
  onShowTimestampsChange: (value: boolean) => void;
}

export const AppearanceSection = ({ 
  autoScroll, 
  showTimestamps, 
  onAutoScrollChange, 
  onShowTimestampsChange 
}: AppearanceSectionProps) => {
  return (
    <Box>
      <Text size="4" weight="bold" style={{ marginBottom: '12px', display: 'block' }}>
        Appearance
      </Text>
      
      <Flex justify="between" align="center" style={{ marginBottom: '12px' }}>
        <Box>
          <Text size="2" weight="medium">Auto-scroll</Text>
          <Text size="1" color="gray" style={{ display: 'block' }}>
            Automatically scroll to new messages
          </Text>
        </Box>
        <Switch
          checked={autoScroll}
          onCheckedChange={onAutoScrollChange}
        />
      </Flex>
      
      <Flex justify="between" align="center">
        <Box>
          <Text size="2" weight="medium">Show timestamps</Text>
          <Text size="1" color="gray" style={{ display: 'block' }}>
            Display message timestamps
          </Text>
        </Box>
        <Switch
          checked={showTimestamps}
          onCheckedChange={onShowTimestampsChange}
        />
      </Flex>
    </Box>
  );
};
