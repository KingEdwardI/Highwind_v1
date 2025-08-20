import { Flex, Text } from "@radix-ui/themes";
import { format, parseISO } from 'date-fns';

type MessageMetaProps = {
  showTimestamps: boolean;
  isUser: boolean;
  timestamp: string;
  model?: string;
  kind?: 'chat' | 'tool' | 'system';
};

const formatTimestamp = (timestamp: string) => format(parseISO(timestamp), 'p');
const formatModelName = (model: string) => model.charAt(0).toUpperCase() + model.slice(1);

export const MessageMeta = ({ showTimestamps, isUser, timestamp, model, kind }: MessageMetaProps) => {
  if (!showTimestamps) return null;

  const isTool = kind === 'tool' || (model?.startsWith('tool:') ?? false);

  return (
    <Flex 
      align="center" 
      gap="2" 
      style={{ 
        marginBottom: 4,
        opacity: 0.7 
      }}
    >
      {!isUser && model && !isTool && (
        <Text size="1" color="gray">
          {formatModelName(model)}
        </Text>
      )}
      <Text size="1" color="gray">
        {formatTimestamp(timestamp)}
      </Text>
    </Flex>
  );
};


