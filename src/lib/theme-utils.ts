// Theme utility functions for CSS custom property management
// Eliminates duplication between theme.ts and theme-quarantined.ts

import { pipe, forEach, is } from 'ramda';
import type { colors } from '../colors';

/**
 * Applies color object as CSS custom properties to a DOM element
 * Handles both flat and nested color structures
 * 
 * Examples:
 * - { primaryBg: '#123' } → --primaryBg: #123
 * - { background: { primary: '#123' } } → --background-primary: #123
 */
export const applyCSSProperties = (root: HTMLElement, colorObj: typeof colors): void => {
  pipe(
    Object.entries,             // Convert object to [key, value] pairs
    forEach(([key, value]: [string, unknown]) => {
      if (is(String, value)) {
        // Simple string color: set directly as CSS property
        root.style.setProperty(`--${key}`, value as string);
      } else if (is(Object, value)) {
        // Nested object: flatten with hyphen separator
        // e.g., background.primary → --background-primary
        pipe(
          Object.entries,
          forEach(([subKey, subValue]: [string, unknown]) => {
            root.style.setProperty(`--${key}-${subKey}`, subValue as string);
          })
        )(value as Record<string, unknown>);
      }
    })
  )(colorObj);
};

/**
 * Helper to set a single CSS custom property
 * Useful for one-off property assignments
 */
export const setCSSProperty = (root: HTMLElement, property: string, value: string): void => {
  root.style.setProperty(`--${property}`, value);
};

/**
 * Helper to set multiple CSS properties from a flat object
 * For simple key-value mappings without nested structures
 */
export const setCSSProperties = (root: HTMLElement, properties: Record<string, string>): void => {
  pipe(
    Object.entries,
    forEach(([property, value]: [string, string]) => {
      root.style.setProperty(`--${property}`, value);
    })
  )(properties);
};

// Styles: bubble styles extraction to unify usage across components
export type BubbleVariant = 'user' | 'assistant' | 'tool' | 'error' | 'system';

export const createBubbleStyles = (variant: BubbleVariant): Record<string, string | number> => {
  const base: Record<string, string | number> = {
    maxWidth: '85%',
    padding: '16px 20px 16px 24px',
    borderRadius: '12px',
    lineHeight: 1.5,
    fontSize: '14px',
  };

  switch (variant) {
    case 'user':
      return {
        ...base,
        backgroundColor: 'var(--accent-9)',
        color: 'var(--accent-contrast)'
      };
    case 'error':
      return {
        ...base,
        backgroundColor: 'color-mix(in oklab, var(--red-4) 70%, transparent)',
        color: 'var(--gray-12)',
        border: '1px solid var(--red-7)'
      };
    case 'tool':
      return {
        ...base,
        backgroundColor: 'var(--blue-4)',
        color: 'var(--gray-12)',
        border: '1px solid var(--blue-7)'
      };
    case 'system':
      return {
        ...base,
        backgroundColor: 'var(--gray-3)',
        color: 'var(--gray-12)',
        border: '1px solid var(--gray-6)'
      };
    case 'assistant':
    default:
      return {
        ...base,
        backgroundColor: 'var(--gray-4)',
        color: 'var(--gray-12)'
      };
  }
};
