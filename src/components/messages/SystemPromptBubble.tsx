import { Box, Card, Flex, Text, Badge, Code } from '@radix-ui/themes';
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, ChevronRight, Shield } from 'lucide-react';
import { useState, useMemo } from 'react';

type SystemPromptBubbleProps = {
  content: string;
};

const getPreview = (content: string): string => {
  const singleLine = content.replace(/\s+/g, ' ').trim();
  return singleLine.length > 80 ? singleLine.slice(0, 80) + '…' : singleLine;
};

export const SystemPromptBubble = ({ content }: SystemPromptBubbleProps) => {
  const [expanded, setExpanded] = useState(false);

  const lineCount = useMemo(() => content.split(/\r?\n/).length, [content]);
  const charCount = content.length;
  const preview = useMemo(() => getPreview(content), [content]);

  return (
    <Box className="system-prompt-bubble">
      <Card style={{ padding: '8px 12px' }}>
        <Flex 
          align="center" 
          gap="2" 
          onClick={() => setExpanded(!expanded)}
          style={{ cursor: 'pointer' }}
        >
          <Box style={{ display: 'inline-flex', alignItems: 'center' }}>
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </Box>

          <Shield size={14} style={{ color: 'var(--gray-10)' }} />

          <Text size="1" weight="medium" style={{ fontFamily: 'monospace' }}>
            System prompt
          </Text>

          <Box style={{ flex: 1 }} />

          {!expanded && (
            <Text size="1" color="gray" style={{ 
              fontFamily: 'monospace',
              maxWidth: '360px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap'
            }}>
              {preview}
            </Text>
          )}

          <Flex align="center" gap="1">
            <Badge size="1" variant="soft" color="gray">
              <Text size="1">{lineCount}L</Text>
            </Badge>
            <Badge size="1" variant="soft" color="gray">
              <Text size="1">{charCount}c</Text>
            </Badge>
          </Flex>
        </Flex>

        <Collapsible.Root open={expanded}>
          <Collapsible.Content>
            <Box style={{ marginTop: '8px', paddingLeft: '20px' }}>
              <Text size="1" color="gray" weight="medium">Instructions</Text>
              <Code
                size="1"
                style={{
                  display: 'block',
                  marginTop: '4px',
                  padding: '6px',
                  borderRadius: '4px',
                  background: 'var(--gray-2)',
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-word',
                  fontSize: '11px',
                  lineHeight: 1.4
                }}
              >
                {content}
              </Code>
            </Box>
          </Collapsible.Content>
        </Collapsible.Root>
      </Card>
    </Box>
  );
};


