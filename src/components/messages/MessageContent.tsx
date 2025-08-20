import { Box } from "@radix-ui/themes";
import { parseMessageText, hasThinkBlocks } from "../../lib/messageParser";
import { normalizeMarkdown } from "../../lib/markdown";
import { MarkdownRenderer } from "./MarkdownRenderer";
import { ThinkingBlock } from "./ThinkingBlock";

interface MessageContentProps {
  text: string;
  isUser?: boolean;
}

const MessageContent = ({ text, isUser = false }: MessageContentProps) => {
  // User messages: render as markdown too (simpler, no think blocks)
  if (isUser) {
    return <MarkdownRenderer markdown={normalizeMarkdown(text)} />;
  }

  // Assistant messages: render markdown-capable content with think blocks
  if (!hasThinkBlocks(text)) {
    return (
      <MarkdownRenderer markdown={normalizeMarkdown(text)} />
    );
  }

  const parsedParts = parseMessageText(text);

  return (
    <Box>
      {parsedParts.map((part, index) => {
        if (part.type === 'text') {
          const prevPart = index > 0 ? parsedParts[index - 1] : null;
          const isPrevThinking = prevPart?.type === 'think';

          let content = part.content;
          if (index === 0 || isPrevThinking) {
            content = content.trimStart();
          }

          if (!content) {
            return null;
          }

          return (
            <MarkdownRenderer key={index} markdown={normalizeMarkdown(content)} />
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


