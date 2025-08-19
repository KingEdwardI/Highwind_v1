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
