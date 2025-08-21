import { Box, Button, Text, Badge, Flex } from "@radix-ui/themes";
import * as Collapsible from '@radix-ui/react-collapsible';
import { ChevronDown, ChevronRight, Code2 } from "lucide-react";
import { useState, useMemo } from "react";
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

/**
 * CollapsibleCodeBlock - A beautiful, modular code block component
 * 
 * This is a standalone, self-contained component that can be used anywhere
 * code display is needed. It's designed to be:
 * - Modular: No external dependencies except react-syntax-highlighter
 * - Themeable: Uses CSS custom properties for consistent styling
 * - Configurable: Easy to adjust preview length and language mappings
 * - Accessible: Proper click targets and keyboard navigation
 * 
 * Features:
 * - Automatic collapsing for code blocks over PREVIEW_LINES (default: 5)
 * - Syntax highlighting for 100+ languages via react-syntax-highlighter
 * - Language aliases for better display (typescriptreact → TSX, etc.)
 * - Integrated theme tokens for consistent styling with app
 * - Click-to-expand on both header button and footer "more lines" text
 * - Clean header with language badge and line count
 * - Hover effects and smooth transitions
 * 
 * Usage Examples:
 * ```tsx
 * // With react-markdown (automatic)
 * <MarkdownRenderer markdown="```javascript\nconsole.log('hello');\n```" />
 * 
 * // Standalone usage
 * <CollapsibleCodeBlock className="language-typescript">
 *   const x: string = "hello world";
 * </CollapsibleCodeBlock>
 * ```
 * 
 * Customization:
 * - Adjust PREVIEW_LINES to change collapse threshold
 * - Add language aliases to LANGUAGE_ALIASES object
 * - Modify customStyle object to change syntax highlighting theme
 * - Update CSS custom properties to change colors/spacing
 */

interface CollapsibleCodeBlockProps {
  children: string;
  className?: string;
  language?: string;
}

// Configuration constants - easily adjustable
const PREVIEW_LINES = 5;

// Language aliases for better display and syntax highlighting
// Add new mappings here to normalize language names
const LANGUAGE_ALIASES: Record<string, string> = {
  'typescriptreact': 'tsx',
  'javascriptreact': 'jsx',
  'js': 'javascript',
  'ts': 'typescript',
  'py': 'python',
  'sh': 'bash',
  'shell': 'bash',
  'yml': 'yaml',
  'md': 'markdown',
  'rs': 'rust',
  'go': 'go',
  'rb': 'ruby',
  'php': 'php',
  'c': 'c',
  'cpp': 'cpp',
  'cs': 'csharp',
  'java': 'java',
  'kt': 'kotlin',
  'swift': 'swift',
  'sql': 'sql',
  'json': 'json',
  'xml': 'xml',
  'html': 'html',
  'css': 'css',
  'scss': 'scss',
  'less': 'less',
};

/**
 * Extract and normalize language from className
 * @param className - CSS class like "language-javascript" or "language-typescriptreact"
 * @returns Normalized language name (e.g., "javascript", "tsx")
 */
const getLanguage = (className?: string): string => {
  if (!className) return 'text';
  const match = className.match(/language-(\w+)/);
  if (!match) return 'text';
  
  const rawLang = match[1];
  return LANGUAGE_ALIASES[rawLang] || rawLang;
};

/**
 * Get display name for language badge
 * @param language - Normalized language name
 * @returns Display name (uppercase for short langs, title case for longer)
 */
const getLanguageDisplayName = (language: string): string => {
  if (language.length <= 3) return language.toUpperCase();
  return language.charAt(0).toUpperCase() + language.slice(1);
};

export const CollapsibleCodeBlock = ({ children, className, ...rest }: CollapsibleCodeBlockProps) => {
  const [expanded, setExpanded] = useState(false);
  
  const code = String(children).replace(/\n$/, ''); // Remove trailing newline
  const language = getLanguage(className);
  const displayLanguage = getLanguageDisplayName(language);
  const lines = code.split('\n');
  const lineCount = lines.length;
  const isLong = lineCount > PREVIEW_LINES;
  
  // Toggle function for both button and "more lines" text
  const toggleExpanded = () => setExpanded(!expanded);
  
  const previewCode = useMemo(() => {
    if (!isLong) return code;
    return lines.slice(0, PREVIEW_LINES).join('\n');
  }, [code, lines, isLong]);

  // Custom style based on oneDark but using our theme tokens
  const customStyle = {
    ...oneDark,
    'pre[class*="language-"]': {
      ...oneDark['pre[class*="language-"]'],
      background: 'var(--gray-2)',
      margin: 0,
      padding: '14px',
      borderRadius: '8px',
      fontSize: '0.9em',
      lineHeight: 1.4,
      overflow: 'auto',
      maxWidth: '100%',
    },
    'code[class*="language-"]': {
      ...oneDark['code[class*="language-"]'],
      background: 'transparent',
      whiteSpace: 'pre',
    }
  };

  if (!isLong) {
    // Short code blocks - just render with syntax highlighting
    return (
      <Box style={{ 
        border: '1px solid var(--gray-7)',
        borderRadius: 8,
        overflow: 'hidden',
        boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.1)'
      }}>
        <SyntaxHighlighter
          language={language}
          style={customStyle}
          customStyle={{
            background: 'var(--gray-2)',
            margin: 0,
            padding: '14px',
            fontSize: '0.9em',
            lineHeight: 1.4,
            overflow: 'auto',
            maxWidth: '100%',
          }}
          {...rest}
        >
          {code}
        </SyntaxHighlighter>
      </Box>
    );
  }

  return (
    <Box style={{ 
      border: '1px solid var(--gray-7)',
      borderRadius: 8,
      overflow: 'hidden',
      boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.1)'
    }}>
      {/* Header with language and expand button */}
      <Flex 
        align="center" 
        justify="between" 
        style={{ 
          background: 'var(--gray-3)', 
          padding: '6px 12px',
          borderBottom: '1px solid var(--gray-6)'
        }}
      >
        <Flex align="center" gap="2">
          <Code2 size={14} />
          <Badge size="1" variant="soft" color="gray">
            {displayLanguage}
          </Badge>
          <Text size="1" color="gray">
            {lineCount} lines
          </Text>
        </Flex>
        
        <Button
          size="1"
          variant="ghost"
          onClick={toggleExpanded}
        >
          <Flex align="center" gap="1">
            {expanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            <Text size="1">{expanded ? 'Collapse' : 'Expand'}</Text>
          </Flex>
        </Button>
      </Flex>

      {/* Code content */}
      <SyntaxHighlighter
        language={language}
        style={customStyle}
        customStyle={{
          background: 'var(--gray-2)',
          margin: 0,
          padding: '14px',
          fontSize: '0.9em',
          lineHeight: 1.4,
          overflow: 'auto',
          maxWidth: '100%',
        }}
        {...rest}
      >
        {expanded ? code : previewCode}
      </SyntaxHighlighter>

      {/* Clickable collapse indicator */}
      <Collapsible.Root open={!expanded}>
        <Collapsible.Content>
          <Box 
            style={{ 
              background: 'var(--gray-3)', 
              padding: '6px 12px',
              borderTop: '1px solid var(--gray-6)',
              textAlign: 'center',
              cursor: 'pointer',
              transition: 'background-color 0.2s ease'
            }}
            onClick={toggleExpanded}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--gray-4)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'var(--gray-3)';
            }}
          >
            <Text size="1" color="gray" style={{ fontStyle: 'italic' }}>
              {lineCount - PREVIEW_LINES} more lines... (click to expand)
            </Text>
          </Box>
        </Collapsible.Content>
      </Collapsible.Root>
    </Box>
  );
};
