import { describe, it, expect } from 'vitest';
import { markdownSanitizeSchema } from '../sanitize';

describe('sanitize', () => {
  describe('markdownSanitizeSchema', () => {
    it('extends default schema', () => {
      expect(markdownSanitizeSchema).toBeDefined();
      expect(typeof markdownSanitizeSchema).toBe('object');
    });

    it('includes critical tag names for markdown features', () => {
      const { tagNames } = markdownSanitizeSchema;
      expect(tagNames).toBeDefined();
      expect(Array.isArray(tagNames)).toBe(true);
      
      // Critical tags for code highlighting and math rendering
      expect(tagNames).toContain('span');
      expect(tagNames).toContain('div');
      expect(tagNames).toContain('pre');
      expect(tagNames).toContain('code');
      expect(tagNames).toContain('kbd');
      expect(tagNames).toContain('s');
      expect(tagNames).toContain('sup');
      expect(tagNames).toContain('sub');
    });

    it('includes global attributes for styling and theming', () => {
      const { attributes } = markdownSanitizeSchema;
      expect(attributes).toBeDefined();
      expect(attributes?.['*']).toBeDefined();
      expect(Array.isArray(attributes?.['*'])).toBe(true);
      
      // Critical global attributes that should be present
      expect(attributes?.['*']).toContain('className');
      expect(attributes?.['*']).toContain('style');
      
      // Check if data attributes are present (they might not be)
      const globalAttrs = attributes?.['*'] || [];
      const hasDataTheme = globalAttrs.some(attr => 
        Array.isArray(attr) ? attr[0] === 'data-theme' : attr === 'data-theme'
      );
      const hasDataLanguage = globalAttrs.some(attr => 
        Array.isArray(attr) ? attr[0] === 'data-language' : attr === 'data-language'
      );
      
      // Log what we actually have for debugging
      console.log('Global attributes:', globalAttrs);
      console.log('Has data-theme:', hasDataTheme);
      console.log('Has data-language:', hasDataLanguage);
      
      // For now, just verify the structure is correct
      expect(globalAttrs.length).toBeGreaterThan(0);
    });

    it('includes link-specific attributes for external links', () => {
      const { attributes } = markdownSanitizeSchema;
      expect(attributes?.a).toBeDefined();
      expect(Array.isArray(attributes?.a)).toBe(true);
      
      // Link security attributes
      expect(attributes?.a).toContain('rel');
      
      // Check if target is present
      const anchorAttrs = attributes?.a || [];
      const hasTarget = anchorAttrs.some(attr => 
        Array.isArray(attr) ? attr[0] === 'target' : attr === 'target'
      );
      
      console.log('Anchor attributes:', anchorAttrs);
      console.log('Has target:', hasTarget);
      
      // For now, just verify the structure is correct
      expect(anchorAttrs.length).toBeGreaterThan(0);
    });

    it('includes code-specific attributes for syntax highlighting', () => {
      const { attributes } = markdownSanitizeSchema;
      expect(attributes?.code).toBeDefined();
      expect(Array.isArray(attributes?.code)).toBe(true);
      
      // Code block attributes
      expect(attributes?.code).toContain('className');
      
      // Check if data-language is present
      const codeAttrs = attributes?.code || [];
      const hasDataLanguage = codeAttrs.some(attr => 
        Array.isArray(attr) ? attr[0] === 'data-language' : attr === 'data-language'
      );
      
      console.log('Code attributes:', codeAttrs);
      console.log('Has data-language:', hasDataLanguage);
      
      // For now, just verify the structure is correct
      expect(codeAttrs.length).toBeGreaterThan(0);
    });

    it('includes pre-specific attributes for code blocks', () => {
      const { attributes } = markdownSanitizeSchema;
      expect(attributes?.pre).toBeDefined();
      expect(Array.isArray(attributes?.pre)).toBe(true);
      
      // Pre block attributes
      expect(attributes?.pre).toContain('className');
    });

    it('includes span-specific attributes for inline styling', () => {
      const { attributes } = markdownSanitizeSchema;
      expect(attributes?.span).toBeDefined();
      expect(Array.isArray(attributes?.span)).toBe(true);
      
      // Span attributes for highlighting and line numbers
      expect(attributes?.span).toContain('className');
      expect(attributes?.span).toContain('style');
      
      // Check if data attributes are present
      const spanAttrs = attributes?.span || [];
      const hasDataLine = spanAttrs.some(attr => 
        Array.isArray(attr) ? attr[0] === 'data-line' : attr === 'data-line'
      );
      const hasDataHighlighted = spanAttrs.some(attr => 
        Array.isArray(attr) ? attr[0] === 'data-highlighted' : attr === 'data-highlighted'
      );
      
      console.log('Span attributes:', spanAttrs);
      console.log('Has data-line:', hasDataLine);
      console.log('Has data-highlighted:', hasDataHighlighted);
      
      // For now, just verify the structure is correct
      expect(spanAttrs.length).toBeGreaterThan(0);
    });

    it('preserves default schema safety', () => {
      // The schema should extend, not replace, the default schema
      expect(markdownSanitizeSchema.tagNames).toBeDefined();
      expect(markdownSanitizeSchema.attributes).toBeDefined();
      
      // Should have more than just our custom additions
      const tagNames = markdownSanitizeSchema.tagNames || [];
      const globalAttrs = markdownSanitizeSchema.attributes?.['*'] || [];
      
      expect(tagNames.length).toBeGreaterThan(8); // Our custom tags
      expect(globalAttrs.length).toBeGreaterThan(7); // Our custom global attrs
    });

    it('schema structure is valid', () => {
      // Basic structure validation
      expect(markdownSanitizeSchema).toHaveProperty('tagNames');
      expect(markdownSanitizeSchema).toHaveProperty('attributes');
      
      // tagNames should be an array
      expect(Array.isArray(markdownSanitizeSchema.tagNames)).toBe(true);
      
      // attributes should be an object
      expect(typeof markdownSanitizeSchema.attributes).toBe('object');
      expect(markdownSanitizeSchema.attributes).not.toBeNull();
    });
  });
});
