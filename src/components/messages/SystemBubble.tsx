import { Text, Badge, Code } from '@radix-ui/themes';
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, ChevronRight, Shield } from 'lucide-react';
import { useState, useMemo } from 'react';
import { BaseBubble } from './BaseBubble';
import { DetailsQuickSystemPrompt } from './details/DetailsQuickSystemPrompt';
import { useAppSelector } from '../../store/hooks';
import { getCurrentSystemPrompt, isSystemPromptCustom } from '../../lib/systemPrompt';
import type { MessageRendererProps } from './RendererRegistry';

const getPreview = (content: string): string => {
  const singleLine = content.replace(/\s+/g, ' ').trim();
  return singleLine.length > 80 ? singleLine.slice(0, 80) + '…' : singleLine;
};

export const SystemBubble = ({ message }: MessageRendererProps) => {
  const currentConversationId = useAppSelector(state => state.chat.currentConversationId);
  const state = useAppSelector(state => state);
  
  // Get the current system prompt (custom or generated)
  const currentSystemPrompt = getCurrentSystemPrompt(state, currentConversationId);
  const isCustom = isSystemPromptCustom(state, currentConversationId);
  
  // Use current system prompt instead of message text for display
  const displayText = currentSystemPrompt || message.text;

  const lineCount = useMemo(() => displayText.split(/\r?\n/).length, [displayText]);
  const charCount = displayText.length;
  const preview = useMemo(() => getPreview(displayText), [displayText]);

  // Estimate token count (~4 chars per token)
  const estimatedTokens = Math.ceil(charCount / 4);

  const badges = [
    <Badge key="lines" size="1" variant="soft" color="gray">
      <Text size="1">{lineCount}L</Text>
    </Badge>,
    <Badge key="chars" size="1" variant="soft" color="gray">
      <Text size="1">{charCount}c</Text>
    </Badge>,
    <Badge key="tokens" size="1" variant="soft" color="gray">
      <Text size="1">~{estimatedTokens} tokens</Text>
    </Badge>,
    ...(isCustom ? [
      <Badge key="custom" size="1" variant="soft" color="blue">
        <Text size="1">custom</Text>
      </Badge>
    ] : [])
  ];

  return (
    <BaseBubble
      message={message}
      icon={<Shield size={14} style={{ color: 'var(--blue-9)' }} />}
      title="System prompt"
      badges={badges}
      details={<DetailsQuickSystemPrompt message={message} />}
    >
      {/* Preview content */}
      <Text size="1" color="gray" style={{ 
        fontFamily: 'monospace',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        whiteSpace: 'nowrap',
        display: 'block',
        wordWrap: 'break-word',
        overflowWrap: 'break-word'
      }}>
        {preview}
      </Text>
    </BaseBubble>
  );
};
