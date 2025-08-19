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
                <code style={{ background: 'var(--gray-3)', padding: '0 4px', borderRadius: 4 }} {...rest}>
                  {children}
                </code>
              );
            }
            return (
              <code className={className} {...rest}>{children}</code>
            );
          },
          a: (props: any) => {
            const { children, ...rest } = props || {};
            return <a {...rest} style={{ color: 'var(--accent-9)' }}>{children}</a>;
          },
          ...components,
        }}
      >
        {markdown}
      </ReactMarkdown>
    </MarkdownErrorBoundary>
  );
};


