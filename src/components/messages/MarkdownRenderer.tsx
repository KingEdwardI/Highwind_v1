import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeSlug from "rehype-slug";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeSanitize from "rehype-sanitize";
import rehypeKatex from "rehype-katex";
import type { Components } from "react-markdown";
import { markdownSanitizeSchema } from "../../lib/sanitize";
import { MarkdownErrorBoundary } from "./MarkdownErrorBoundary";
import { CollapsibleCodeBlock } from "./CollapsibleCodeBlock";
import 'katex/dist/katex.min.css';

type MarkdownRendererProps = {
  markdown: string;
  components?: Components;
  fallbackPlain?: boolean;
};

export const MarkdownRenderer = ({ markdown, components, fallbackPlain = true }: MarkdownRendererProps) => {
  return (
    <MarkdownErrorBoundary fallback={fallbackPlain ? (
      <code style={{ whiteSpace: 'pre-wrap' }}>{markdown}</code>
    ) : null}>
      <div style={{ paddingLeft: '4px', paddingRight: '4px' }}>
        <ReactMarkdown
        remarkPlugins={[remarkGfm, remarkMath]}
        rehypePlugins={[
          rehypeSlug,
          [rehypeAutolinkHeadings, { behavior: "wrap" }],
          rehypeKatex,
          [rehypeSanitize, markdownSanitizeSchema],
        ]}
        components={{
          // Use loose typing to access 'inline' prop provided by react-markdown
          code: (props: any) => {
            const { inline, className, children, ...rest } = props || {};
            
            // Force inline for single-line code without language class
            const isInline = inline || (!className && typeof children === 'string' && !children.includes('\n'));
            
            if (isInline) {
              return (
                <code style={{ 
                  background: 'var(--gray-4)', 
                  padding: '3px 7px', 
                  borderRadius: 5,
                  fontSize: '0.9em',
                  fontFamily: 'inherit',
                  border: '1px solid var(--gray-6)'
                }} {...rest}>
                  {children}
                </code>
              );
            }
            // Block code - use collapsible component with syntax highlighting
            return (
              <CollapsibleCodeBlock className={className} {...rest}>
                {children}
              </CollapsibleCodeBlock>
            );
          },
          a: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <a {...rest} style={{ 
                color: 'var(--accent-9)',
                textDecoration: 'underline',
                textDecorationColor: 'var(--accent-7)'
              }}>
                {children}
              </a>
            );
          },
          ul: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <ul style={{ 
                margin: '8px 0',
                paddingLeft: '32px',
                marginLeft: '0',
                lineHeight: 1.6,
                listStyleType: 'disc',
                listStylePosition: 'outside'
              }} {...rest}>
                {children}
              </ul>
            );
          },
          ol: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <ol style={{ 
                margin: '8px 0',
                paddingLeft: '48px',
                marginLeft: '0',
                lineHeight: 1.6,
                listStyleType: 'decimal',
                listStylePosition: 'outside'
              }} {...rest}>
                {children}
              </ol>
            );
          },
          li: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <li style={{ 
                margin: '4px 0',
                lineHeight: 1.5
              }} {...rest}>
                {children}
              </li>
            );
          },
          p: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <p style={{ 
                margin: '8px 0',
                lineHeight: 1.6
              }} {...rest}>
                {children}
              </p>
            );
          },
          h1: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <h1 style={{ 
                fontSize: '1.5em',
                fontWeight: 600,
                margin: '16px 0 8px 0',
                lineHeight: 1.3
              }} {...rest}>
                {children}
              </h1>
            );
          },
          h2: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <h2 style={{ 
                fontSize: '1.3em',
                fontWeight: 600,
                margin: '14px 0 6px 0',
                lineHeight: 1.3
              }} {...rest}>
                {children}
              </h2>
            );
          },
          h3: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <h3 style={{ 
                fontSize: '1.1em',
                fontWeight: 600,
                margin: '12px 0 4px 0',
                lineHeight: 1.3
              }} {...rest}>
                {children}
              </h3>
            );
          },
          blockquote: (props: any) => {
            const { children, ...rest } = props || {};
            return (
              <blockquote style={{ 
                borderLeft: '3px solid var(--gray-7)',
                paddingLeft: '12px',
                margin: '12px 0',
                fontStyle: 'italic',
                color: 'var(--gray-11)'
              }} {...rest}>
                {children}
              </blockquote>
            );
          },
          hr: (props: any) => {
            const { ...rest } = props || {};
            return (
              <hr style={{
                border: 'none',
                borderTop: '1px solid var(--gray-8)',
                margin: '16px 0',
                opacity: 0.8
              }} {...rest} />
            );
          },
          ...components,
        }}
      >
        {markdown}
      </ReactMarkdown>
      </div>
    </MarkdownErrorBoundary>
  );
};


