import { Box, Flex } from "@radix-ui/themes";
import { ReactNode } from "react";
import type { Message } from "../../store/chatSlice";
import { useViewContext } from "./ViewContext";
import { ExpandableCard } from "./ExpandableCard";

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
      <Flex align="center" gap="1">
        {badges.map((badge, i) => (
          <Box key={i}>{badge}</Box>
        ))}
      </Flex>
    </Flex>
  );

  const content = (
    <Box style={{ 
      fontSize: isCompact ? '13px' : '14px',
      lineHeight: isCompact ? 1.4 : 1.5,
      color: 'var(--gray-12)',
      wordWrap: 'break-word',
      overflowWrap: 'break-word',
      maxWidth: '100%'
    }}>
      {children}
    </Box>
  );

  return (
    <ExpandableCard
      header={header}
      content={content}
      expandedContent={details}
      style={{
        width: message.isUser ? '85%' : 
               (message.kind === 'system' || message.kind === 'tool') ? '50%' : '95%',
        alignSelf: message.isUser ? 'flex-end' : 'flex-start',
        background: ROLE_BACKGROUNDS[role],
        border: `1px solid ${ROLE_COLORS[role]}`,
        borderRadius: '8px',
        padding: isCompact ? '2px 4px' : '4px 8px',
        marginBottom: isCompact ? '4px' : '8px',
        marginLeft: message.isUser ? 'auto' : '0',
        marginRight: message.isUser ? '0' : 'auto',
      }}
    />
  );
};
