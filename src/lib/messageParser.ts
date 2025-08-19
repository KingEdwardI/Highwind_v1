export interface ParsedMessagePart {
  type: 'text' | 'think';
  content: string;
  isIncomplete?: boolean; // for unclosed thinking blocks
}

/**
 * Parses message text to extract <think> blocks and regular text
 * Automatically handles incomplete thinking blocks by adding temporary closing tags
 * @param text - The raw message text
 * @returns Array of parsed parts with type and content
 */
export const parseMessageText = (text: string): ParsedMessagePart[] => {
  if (!text) return [];

  const completeThinkRegex = /<think>([\s\S]*?)<\/think>/g;
  const parts: ParsedMessagePart[] = [];
  let lastIndex = 0;
  let match;

  // First, find all complete thinking blocks
  while ((match = completeThinkRegex.exec(text)) !== null) {
    // Add text before the think block
    if (match.index > lastIndex) {
      const beforeText = text.slice(lastIndex, match.index);
      if (beforeText.trim()) {
        parts.push({
          type: 'text',
          content: beforeText
        });
      }
    }

    // Add the complete think block content
    parts.push({
      type: 'think',
      content: match[1].trim(),
      isIncomplete: false
    });

    lastIndex = match.index + match[0].length;
  }

  // Check for unclosed thinking block after the last complete one
  const remainingText = text.slice(lastIndex);
  const unclosedThinkMatch = remainingText.match(/<think>([\s\S]*)$/);
  
  if (unclosedThinkMatch) {
    // Add any text before the unclosed think block
    const beforeUnclosed = remainingText.slice(0, unclosedThinkMatch.index);
    if (beforeUnclosed.trim()) {
      parts.push({
        type: 'text',
        content: beforeUnclosed
      });
    }

    // Add the incomplete thinking block
    parts.push({
      type: 'think',
      content: unclosedThinkMatch[1],
      isIncomplete: true
    });
  } else if (remainingText.trim()) {
    // Add remaining text that doesn't contain unclosed think tags
    parts.push({
      type: 'text',
      content: remainingText
    });
  }

  // If no think blocks found, return the whole text as a single part
  return parts.length === 0 ? [{ type: 'text', content: text }] : parts;
};

/**
 * Checks if message text contains any think blocks (complete or incomplete)
 */
export const hasThinkBlocks = (text: string): boolean => {
  return /<think>/.test(text);
};
