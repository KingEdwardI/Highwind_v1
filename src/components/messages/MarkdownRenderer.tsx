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
            if (inline) {
              return (
                <code style={{ 
                  background: 'var(--gray-3)', 
                  padding: '2px 6px', 
                  borderRadius: 4,
                  fontSize: '0.9em',
                  fontFamily: 'inherit'
                }} {...rest}>
                  {children}
                </code>
              );
            }
            return (
              <code 
                className={className} 
                style={{
                  display: 'block',
                  background: 'var(--gray-2)',
                  padding: '12px',
                  borderRadius: 6,
                  border: '1px solid var(--gray-6)',
                  fontSize: '0.9em',
                  lineHeight: 1.4,
                  overflow: 'auto'
                }}
                {...rest}
              >
                {children}
              </code>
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
                paddingLeft: '20px',
                lineHeight: 1.6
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
                paddingLeft: '20px',
                lineHeight: 1.6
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
          ...components,
        }}
      >
        {markdown}
      </ReactMarkdown>
    </MarkdownErrorBoundary>
  );
};


