import type { Schema } from 'hast-util-sanitize';
import { defaultSchema } from 'hast-util-sanitize';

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


