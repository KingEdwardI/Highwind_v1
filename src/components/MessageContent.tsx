import { Text, Box, Flex, Spinner, Button } from "@radix-ui/themes";
import { Brain, ChevronUp } from "lucide-react";
import { parseMessageText, hasThinkBlocks } from "../lib/messageParser";
import { useRef, type CSSProperties } from "react";

interface MessageContentProps {
  text: string;
  isUser?: boolean;
}

interface ThinkingBlockProps {
  content: string;
  isIncomplete?: boolean;
  style?: CSSProperties;
}

const ThinkingBlock = ({ content, isIncomplete = false, style }: ThinkingBlockProps) => {
  const detailsRef = useRef<HTMLDetailsElement>(null);

  const handleMinimize = () => {
    if (detailsRef.current) {
      detailsRef.current.open = false;
    }
  };

  return (
    <details ref={detailsRef} style={style}>
      <summary 
        style={{ 
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '4px 0',
          listStyleType: 'none',
          outline: 'none'
        }}
      >
        <Brain size={14} color="var(--gray-9)" />
        <Text size="1" color="gray" style={{ fontStyle: 'italic' }}>
          {isIncomplete ? 'Assistant is thinking' : 'Assistant\'s reasoning'}
        </Text>
        {isIncomplete && (
          <Spinner size="1" style={{ marginLeft: 2 }} />
        )}
      </summary>
      <Box 
        style={{ 
          marginTop: 8,
          padding: '12px',
          backgroundColor: 'color-mix(in oklab, var(--gray-3) 60%, transparent)',
          border: '1px solid var(--gray-6)',
          borderRadius: 8,
          borderLeft: `3px solid var(${isIncomplete ? '--accent-9' : '--gray-8'})`
        }}
      >
        <Flex direction="column" gap="2">
          <Text 
            size="2" 
            color="gray" 
            style={{ 
              whiteSpace: 'pre-wrap',
              fontFamily: 'var(--font-family)',
              lineHeight: 1.5
            }}
          >
            {content}
          </Text>
          {isIncomplete && (
            <Text size="1" color="gray" style={{ opacity: 0.7, fontStyle: 'italic' }}>
              Thinking in progress...
            </Text>
          )}
          <Flex justify="end" style={{ marginTop: 8 }}>
            <Button size="1" variant="ghost" onClick={handleMinimize}>
              <Flex align="center" gap="1">
                <ChevronUp size={12} />
                <span style={{ fontSize: 12 }}>Minimize</span>
              </Flex>
            </Button>
          </Flex>
        </Flex>
      </Box>
    </details>
  );
};

const MessageContent = ({ text, isUser = false }: MessageContentProps) => {
  // For user messages, always render as plain text
  if (isUser || !hasThinkBlocks(text)) {
    return <Text size="2">{text}</Text>;
  }

  const parsedParts = parseMessageText(text);

  return (
    <Box>
      {parsedParts.map((part, index) => {
        if (part.type === 'text') {
          // Check if previous part was a thinking block
          const prevPart = index > 0 ? parsedParts[index - 1] : null;
          const isPrevThinking = prevPart?.type === 'think';
          
          // Trim leading whitespace for first part or parts that follow thinking blocks
          let content = part.content;
          if (index === 0 || isPrevThinking) {
            content = content.trimStart();
          }
          
          // Skip rendering if content is empty after trimming
          if (!content) {
            return null;
          }
          
          return (
            <Text key={index} size="2" style={{ whiteSpace: 'pre-wrap' }}>
              {content}
            </Text>
          );
        }

        if (part.type === 'think') {
          const isIncomplete = part.isIncomplete;
          
          return (
            <ThinkingBlock 
              key={index}
              content={part.content}
              isIncomplete={isIncomplete}
              style={{
                marginTop: parsedParts.length > 1 ? 12 : 0,
                marginBottom: index < parsedParts.length - 1 ? 12 : 0
              }}
            />
          );
        }

        return null;
      })}
    </Box>
  );
};

export { MessageContent };
