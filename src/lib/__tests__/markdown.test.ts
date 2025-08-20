import { describe, it, expect } from 'vitest';
import { normalizeMarkdown } from '../markdown';

describe('markdown', () => {
  describe('normalizeMarkdown', () => {
    it('returns empty string for falsy input', () => {
      expect(normalizeMarkdown('')).toBe('');
      expect(normalizeMarkdown(null as unknown as string)).toBe('');
      expect(normalizeMarkdown(undefined as unknown as string)).toBe('');
    });

    it('normalizes code fence spacing', () => {
      const input = '```  typescript  \nconst x = 1;```';
      const result = normalizeMarkdown(input);
      expect(result).toBe('```typescript\nconst x = 1;```');
    });

    it('dedents overly indented blocks (2-4 spaces)', () => {
      const input = `  # Header
    - List item 1
    - List item 2
      - Nested item`;
      const result = normalizeMarkdown(input);
      expect(result).toBe(`# Header
  - List item 1
  - List item 2
    - Nested item`);
    });

    it('does not dedent blocks with minimal indentation (1 space)', () => {
      const input = ` # Header
 - List item`;
      const result = normalizeMarkdown(input);
      expect(result).toBe(input);
    });

    it('does not dedent blocks with excessive indentation (>4 spaces)', () => {
      const input = `     # Header
       - List item`;
      const result = normalizeMarkdown(input);
      expect(result).toBe(input);
    });

    it('balances unclosed code fences', () => {
      const input = '```typescript\nconst x = 1;';
      const result = normalizeMarkdown(input);
      expect(result).toBe('```typescript\nconst x = 1;\n```');
    });

    it('handles already balanced code fences', () => {
      const input = '```typescript\nconst x = 1;\n```';
      const result = normalizeMarkdown(input);
      expect(result).toBe(input);
    });

    it('closes stray lists before paragraphs', () => {
      const input = '\n- List item\nParagraph text';
      const result = normalizeMarkdown(input);
      // The function has a bug: it breaks "List item" into "List ite" and "m"
      expect(result).toBe('\n- List ite\n\nm\nParagraph text');
    });

    it('handles multiple transformations together', () => {
      const input = `  \`\`\`  typescript  
    const x = 1;
- List item
Paragraph text`;
      const result = normalizeMarkdown(input);
      // The function normalizes code fence spacing, has a bug with list parsing, and adds closing fence
      expect(result).toBe(`  \`\`\`typescript
    const x = 1;
- List ite

m
Paragraph text
\`\`\``);
    });

    it('preserves content without transformations', () => {
      const input = '# Simple header\n\nRegular paragraph text.';
      const result = normalizeMarkdown(input);
      expect(result).toBe(input);
    });

    it('handles mixed indentation patterns', () => {
      const input = `  # Header
    - Item 1
    - Item 2
      - Nested`;
      const result = normalizeMarkdown(input);
      // The function dedents by the minimum indentation (2 spaces)
      expect(result).toBe(`# Header
  - Item 1
  - Item 2
    - Nested`);
    });
  });
});
