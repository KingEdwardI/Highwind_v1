import { Component, type ReactNode } from 'react';

type MarkdownErrorBoundaryProps = { children: ReactNode; fallback?: ReactNode };
type MarkdownErrorBoundaryState = { hasError: boolean };

export class MarkdownErrorBoundary extends Component<MarkdownErrorBoundaryProps, MarkdownErrorBoundaryState> {
  state: MarkdownErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  override componentDidCatch(error: unknown) {
    // eslint-disable-next-line no-console
    console.error('Markdown render error:', error);
  }

  override render() {
    if (this.state.hasError) {
      return this.props.fallback ?? null;
    }
    return this.props.children;
  }
}


