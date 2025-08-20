import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { applyCSSProperties, setCSSProperty, setCSSProperties } from '../theme-utils';

describe('theme-utils', () => {
  let mockElement: HTMLElement;

  beforeEach(() => {
    // Create a mock DOM element for testing
    mockElement = document.createElement('div');
    document.body.appendChild(mockElement);
  });

  afterEach(() => {
    // Clean up
    if (mockElement.parentNode) {
      mockElement.parentNode.removeChild(mockElement);
    }
  });

  describe('setCSSProperty', () => {
    it('sets a single CSS custom property', () => {
      setCSSProperty(mockElement, 'primary-color', '#ff0000');
      
      expect(mockElement.style.getPropertyValue('--primary-color')).toBe('#ff0000');
    });

    it('overwrites existing CSS custom property', () => {
      setCSSProperty(mockElement, 'primary-color', '#ff0000');
      setCSSProperty(mockElement, 'primary-color', '#00ff00');
      
      expect(mockElement.style.getPropertyValue('--primary-color')).toBe('#00ff00');
    });

    it('handles empty string values', () => {
      setCSSProperty(mockElement, 'empty-value', '');
      
      expect(mockElement.style.getPropertyValue('--empty-value')).toBe('');
    });

    it('handles special characters in property names', () => {
      setCSSProperty(mockElement, 'special-chars_123', '#123456');
      
      expect(mockElement.style.getPropertyValue('--special-chars_123')).toBe('#123456');
    });
  });

  describe('setCSSProperties', () => {
    it('sets multiple CSS properties from flat object', () => {
      const properties = {
        'primary-color': '#ff0000',
        'secondary-color': '#00ff00',
        'background-color': '#ffffff',
      };

      setCSSProperties(mockElement, properties);

      expect(mockElement.style.getPropertyValue('--primary-color')).toBe('#ff0000');
      expect(mockElement.style.getPropertyValue('--secondary-color')).toBe('#00ff00');
      expect(mockElement.style.getPropertyValue('--background-color')).toBe('#ffffff');
    });

    it('handles empty properties object', () => {
      setCSSProperties(mockElement, {});

      // Should not throw error and should not add any properties
      expect(mockElement.style.cssText).toBe('');
    });

    it('overwrites existing properties', () => {
      setCSSProperty(mockElement, 'existing-color', '#000000');
      
      const properties = {
        'existing-color': '#ffffff',
        'new-color': '#123456',
      };

      setCSSProperties(mockElement, properties);

      expect(mockElement.style.getPropertyValue('--existing-color')).toBe('#ffffff');
      expect(mockElement.style.getPropertyValue('--new-color')).toBe('#123456');
    });
  });

  describe('applyCSSProperties', () => {
    it('applies flat color object as CSS properties', () => {
      const colors = {
        primaryBg: '#123456',
        textColor: '#ffffff',
        borderColor: '#000000',
      };

      applyCSSProperties(mockElement, colors);

      expect(mockElement.style.getPropertyValue('--primaryBg')).toBe('#123456');
      expect(mockElement.style.getPropertyValue('--textColor')).toBe('#ffffff');
      expect(mockElement.style.getPropertyValue('--borderColor')).toBe('#000000');
    });

    it('applies nested color object with hyphen separation', () => {
      const colors = {
        background: {
          primary: '#123456',
          secondary: '#789abc',
        },
        text: {
          primary: '#ffffff',
          secondary: '#cccccc',
        },
      };

      applyCSSProperties(mockElement, colors);

      expect(mockElement.style.getPropertyValue('--background-primary')).toBe('#123456');
      expect(mockElement.style.getPropertyValue('--background-secondary')).toBe('#789abc');
      expect(mockElement.style.getPropertyValue('--text-primary')).toBe('#ffffff');
      expect(mockElement.style.getPropertyValue('--text-secondary')).toBe('#cccccc');
    });

    it('handles mixed flat and nested structures', () => {
      const colors = {
        primaryColor: '#ff0000', // flat
        background: {             // nested
          primary: '#123456',
          secondary: '#789abc',
        },
        borderColor: '#000000',   // flat
      };

      applyCSSProperties(mockElement, colors);

      expect(mockElement.style.getPropertyValue('--primaryColor')).toBe('#ff0000');
      expect(mockElement.style.getPropertyValue('--background-primary')).toBe('#123456');
      expect(mockElement.style.getPropertyValue('--background-secondary')).toBe('#789abc');
      expect(mockElement.style.getPropertyValue('--borderColor')).toBe('#000000');
    });

    it('ignores non-string values in flat structure', () => {
      const colors = {
        primaryColor: '#ff0000',
        invalidValue: 123,
        anotherInvalid: null,
        validColor: '#00ff00',
      };

      applyCSSProperties(mockElement, colors);

      expect(mockElement.style.getPropertyValue('--primaryColor')).toBe('#ff0000');
      expect(mockElement.style.getPropertyValue('--validColor')).toBe('#00ff00');
      expect(mockElement.style.getPropertyValue('--invalidValue')).toBe('');
      expect(mockElement.style.getPropertyValue('--anotherInvalid')).toBe('');
    });

    it('sets non-string values in nested structure (current behavior)', () => {
      const colors = {
        background: {
          primary: '#123456',
          invalid: 456,
          secondary: '#789abc',
          anotherInvalid: undefined,
        },
      };

      applyCSSProperties(mockElement, colors);

      expect(mockElement.style.getPropertyValue('--background-primary')).toBe('#123456');
      expect(mockElement.style.getPropertyValue('--background-secondary')).toBe('#789abc');
      // Current behavior: non-string values are converted to strings
      expect(mockElement.style.getPropertyValue('--background-invalid')).toBe('456');
      expect(mockElement.style.getPropertyValue('--background-anotherInvalid')).toBe('undefined');
    });

    it('handles only one level of nesting (current behavior)', () => {
      const colors = {
        theme: {
          light: '#ffffff',
          dark: '#000000',
        },
      };

      applyCSSProperties(mockElement, colors);

      // Current behavior: only one level of nesting is supported
      expect(mockElement.style.getPropertyValue('--theme-light')).toBe('#ffffff');
      expect(mockElement.style.getPropertyValue('--theme-dark')).toBe('#000000');
    });

    it('handles empty nested objects', () => {
      const colors = {
        background: {},
        text: {
          primary: '#000000',
        },
      };

      applyCSSProperties(mockElement, colors);

      expect(mockElement.style.getPropertyValue('--text-primary')).toBe('#000000');
      // Empty nested object should not create any properties
      expect(mockElement.style.getPropertyValue('--background')).toBe('');
    });

    it('handles empty root object', () => {
      const colors = {};

      applyCSSProperties(mockElement, colors);

      // Should not throw error and should not add any properties
      expect(mockElement.style.cssText).toBe('');
    });

    it('handles null and undefined values gracefully', () => {
      const colors = {
        primaryColor: '#ff0000',
        nullValue: null,
        undefinedValue: undefined,
        validColor: '#00ff00',
      };

      applyCSSProperties(mockElement, colors);

      expect(mockElement.style.getPropertyValue('--primaryColor')).toBe('#ff0000');
      expect(mockElement.style.getPropertyValue('--validColor')).toBe('#00ff00');
      expect(mockElement.style.getPropertyValue('--nullValue')).toBe('');
      expect(mockElement.style.getPropertyValue('--undefinedValue')).toBe('');
    });
  });

  describe('integration', () => {
    it('works with all functions together', () => {
      // Set initial properties
      setCSSProperty(mockElement, 'initial-color', '#000000');

      // Set multiple properties
      setCSSProperties(mockElement, {
        'multiple-1': '#111111',
        'multiple-2': '#222222',
      });

      // Apply complex color object
      const colors = {
        primary: '#ff0000',
        background: {
          light: '#ffffff',
          dark: '#000000',
        },
      };

      applyCSSProperties(mockElement, colors);

      // Verify all properties are set correctly
      expect(mockElement.style.getPropertyValue('--initial-color')).toBe('#000000');
      expect(mockElement.style.getPropertyValue('--multiple-1')).toBe('#111111');
      expect(mockElement.style.getPropertyValue('--multiple-2')).toBe('#222222');
      expect(mockElement.style.getPropertyValue('--primary')).toBe('#ff0000');
      expect(mockElement.style.getPropertyValue('--background-light')).toBe('#ffffff');
      expect(mockElement.style.getPropertyValue('--background-dark')).toBe('#000000');
    });
  });
});
