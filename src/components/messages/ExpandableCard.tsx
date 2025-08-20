import { Box, Button, Flex } from "@radix-ui/themes";
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, ChevronRight } from "lucide-react";
import { useState, ReactNode } from "react";

interface ExpandableCardProps {
  header: ReactNode;
  content: ReactNode;
  expandedContent?: ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const ExpandableCard = ({ 
  header, 
  content, 
  expandedContent, 
  className, 
  style 
}: ExpandableCardProps) => {
  const [expanded, setExpanded] = useState(false);

  return (
    <Box className={className} style={style}>
      {/* Header row */}
      {header}
      
      {/* Content and expand button row */}
      <Flex justify="between" align="start" gap="2" style={{ minHeight: 0 }}>
        {/* Main content area */}
        <Box style={{ 
          flex: 1, 
          minWidth: 0,
          wordWrap: 'break-word',
          overflowWrap: 'break-word'
        }}>
          {content}
        </Box>
        
        {/* Fixed expand button */}
        {expandedContent && (
          <Box style={{ 
            flexShrink: 0,
            alignSelf: 'flex-end',
            marginTop: '4px'
          }}>
            <Button
              size="1"
              variant="ghost"
              onClick={() => setExpanded(!expanded)}
              style={{ padding: '4px' }}
            >
              {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </Button>
          </Box>
        )}
      </Flex>
      
      {/* Expanded content */}
      {expandedContent && (
        <Collapsible.Root open={expanded}>
          <Collapsible.Content>
            <Box style={{ 
              marginTop: '8px',
              paddingTop: '8px',
              borderTop: '1px solid var(--gray-4)'
            }}>
              {expandedContent}
            </Box>
          </Collapsible.Content>
        </Collapsible.Root>
      )}
    </Box>
  );
};
