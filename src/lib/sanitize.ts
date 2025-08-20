import type { Schema } from 'hast-util-sanitize';
import { defaultSchema } from 'hast-util-sanitize';

/**
 * Markdown Sanitization Schema
 * 
 * This schema is CRITICAL for security and functionality. Here's why:
 * 
 * 1. SECURITY: Without sanitization, malicious markdown could inject arbitrary HTML/JS,
 *    leading to XSS attacks. The default rehype-sanitize schema is too restrictive.
 * 
 * 2. FUNCTIONALITY: Our markdown features (code highlighting, math rendering, syntax highlighting)
 *    generate legitimate HTML that would be stripped by the default schema, breaking the app.
 * 
 * 3. BALANCE: This schema allows only the specific HTML elements and attributes our features need,
 *    while still protecting against malicious content.
 * 
 * The schema works in conjunction with rehype-sanitize in MarkdownRenderer.tsx:
 * - rehype-sanitize applies the sanitization rules
 * - This schema defines what's allowed to pass through
 * - Without it, features like code highlighting and math rendering would break
 * 
 * DO NOT REMOVE this sanitization - it's a security requirement, not optional.
 */

// Extend the default sanitize schema to support rehype-pretty-code and KaTeX output
export const markdownSanitizeSchema: Schema = {
  ...defaultSchema,
  tagNames: [
    ...(defaultSchema.tagNames || []),
    'span',
    'div',
    'pre',
    'code',
    'kbd',
    's',
    'sup',
    'sub'
  ],
  attributes: {
    ...(defaultSchema.attributes || {}),
    '*': [
      ...((defaultSchema.attributes && (defaultSchema.attributes as any)['*']) || []),
      'className',
      'style',
      ['data-theme'],
      ['data-language'],
      ['data-line'],
      ['data-highlighted'],
      ['data-rehype-pretty-code-figure']
    ],
    a: [
      ...((defaultSchema.attributes && (defaultSchema.attributes as any)['a']) || []),
      'rel',
      ['target']
    ],
    code: [
      ...((defaultSchema.attributes && (defaultSchema.attributes as any)['code']) || []),
      'className',
      ['data-language']
    ],
    pre: [
      ...((defaultSchema.attributes && (defaultSchema.attributes as any)['pre']) || []),
      'className'
    ],
    span: [
      ...((defaultSchema.attributes && (defaultSchema.attributes as any)['span']) || []),
      'className',
      'style',
      ['data-line'],
      ['data-highlighted']
    ]
  }
};


