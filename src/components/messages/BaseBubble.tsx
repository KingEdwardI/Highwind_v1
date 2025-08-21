import { Box, Flex, Button } from "@radix-ui/themes";
import { ReactNode, useState } from "react";
import type { Message } from "../../store/chatSlice";
import { useViewContext } from "./ViewContext";
import { ExpandableCard } from "./ExpandableCard";
import { ChevronDown, ChevronRight } from "lucide-react";

// Theme color tokens for each message role
const ROLE_COLORS = {
  system: 'var(--blue-9)',
  user: 'var(--green-9)', 
  assistant: 'var(--gray-9)',
  tool: 'var(--orange-9)',
} as const;

const ROLE_BACKGROUNDS = {
  system: 'var(--blue-3)',
  user: 'var(--green-3)',
  assistant: 'var(--gray-3)', 
  tool: 'var(--orange-3)',
} as const;

interface BaseBubbleProps {
  message: Message;
  icon?: ReactNode;
  title?: string;
  badges?: ReactNode[];
  children: ReactNode;
  details?: ReactNode; // DetailsQuick accordion
}

export const BaseBubble = ({ message, icon, title, badges = [], children, details }: BaseBubbleProps) => {
  const { mode } = useViewContext();
  const [expanded, setExpanded] = useState(false);
  
  const role = message.isUser ? 'user' : 
               message.kind === 'system' ? 'system' :
               message.kind === 'tool' ? 'tool' : 'assistant';

  const isCompact = mode === 'compact';

  const header = (
    <Flex align="center" gap="2" style={{ marginBottom: isCompact ? '4px' : '6px' }}>
      {icon}
      {title && (
        <Box style={{ fontSize: isCompact ? '12px' : '13px', fontWeight: 500, color: ROLE_COLORS[role] }}>
          {title}
        </Box>
      )}
      <Box style={{ flex: 1 }} />
      <Flex align="center" gap="1" p="4px">
        {badges.map((badge, i) => (
          <Box key={i}>{badge}</Box>
        ))}
      </Flex>
      {details && (
        <Button
          size="1"
          variant="ghost"
          onClick={() => setExpanded(!expanded)}
          style={{ padding: '4px', margin: '4px' }}
        >
          {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
        </Button>
      )}
    </Flex>
  );

  const content = (
    <Box id="BaseBubble_Content" style={{ 
      fontSize: isCompact ? '13px' : '14px',
      lineHeight: isCompact ? 1.4 : 1.5,
      color: 'var(--gray-12)',
      wordWrap: 'break-word',
      overflowWrap: 'break-word',
      wordBreak: 'break-word',
      hyphens: 'auto',
      maxWidth: '100%',
      minWidth: 0
    }}>
      {children}
    </Box>
  );

  return (
    <ExpandableCard
      header={header}
      content={content}
      expandedContent={details}
      expanded={expanded}
      onExpandedChange={setExpanded}
      hideDefaultTrigger
      style={{
        maxWidth: message.isUser ? '85%' : 
                  (message.kind === 'system' || message.kind === 'tool') ? '70%' : '95%',
        width: 'fit-content',
        minWidth: '200px',
        alignSelf: message.isUser ? 'flex-end' : 'flex-start',
        background: ROLE_BACKGROUNDS[role],
        border: `1px solid ${ROLE_COLORS[role]}`,
        borderRadius: '8px',
        padding: isCompact ? '2px 4px' : '4px 8px',
        marginBottom: isCompact ? '4px' : '8px',
        marginLeft: message.isUser ? 'auto' : '0',
        marginRight: message.isUser ? '0' : 'auto',
        boxSizing: 'border-box'
      }}
    />
  );
};
