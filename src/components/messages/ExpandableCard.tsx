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
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  hideDefaultTrigger?: boolean;
}

export const ExpandableCard = ({ 
  header, 
  content, 
  expandedContent, 
  className, 
  style,
  expanded,
  defaultExpanded,
  onExpandedChange,
  hideDefaultTrigger
}: ExpandableCardProps) => {
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState(!!defaultExpanded);
  const isExpanded = expanded !== undefined ? expanded : uncontrolledExpanded;
  const toggleExpanded = () => {
    const next = !isExpanded;
    if (onExpandedChange) onExpandedChange(next);
    if (expanded === undefined) setUncontrolledExpanded(next);
  };

  return (
    <Box id="ExpandableCard" className={className} style={style}>
      {/* Header row */}
      {header}
      
      {/* Content and expand button row */
      }
      <Flex justify="between" align="start" gap="2" style={{ minHeight: 0 }}>
        {/* Main content area */}
        <Box style={{ 
          flex: 1, 
          minWidth: 0,
          maxWidth: '100%',
          wordWrap: 'break-word',
          overflowWrap: 'break-word',
          wordBreak: 'break-word',
          overflow: 'hidden'
        }}>
          {content}
        </Box>
        
        {/* Fixed expand button */}
        {expandedContent && !hideDefaultTrigger && (
          <Box style={{ 
            flexShrink: 0,
            alignSelf: 'flex-end',
            marginTop: '4px'
          }}>
            <Button
              size="1"
              variant="ghost"
              onClick={toggleExpanded}
              style={{ padding: '4px' }}
            >
              {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </Button>
          </Box>
        )}
      </Flex>
      
      {/* Expanded content */}
      {expandedContent && (
        <Collapsible.Root open={isExpanded}>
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
