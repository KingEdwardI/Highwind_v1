import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToolCallBubble } from '@/components/messages/ToolCallBubble';

describe('ToolCallBubble (integration-ish)', () => {
  it('shows tool name, duration, status and toggles Arguments/Result sections', async () => {
    const user = userEvent.setup();
    const args = { query: 'time', locale: 'en-US' };
    const result = { now: '2025-08-19T16:20:00Z' };

    render(
      <ToolCallBubble
        toolName="get_time"
        args={args}
        result={result}
        status="success"
        duration={123}
        category="system"
      />
    );

    // Header info
    expect(screen.getByText('get_time')).toBeInTheDocument();
    expect(screen.getByText('123ms')).toBeInTheDocument();
    expect(screen.getByText('success')).toBeInTheDocument();

    // Arguments are collapsed by default
    expect(screen.getByText('Arguments')).toBeInTheDocument();
    expect(screen.queryByText('"query": "time"')).toBeNull();

    // Toggle arguments open and assert JSON content appears
    await user.click(screen.getByText('Arguments'));
    const argCode = screen.getAllByText((_, node) => {
      const el = node as HTMLElement;
      return el.tagName.toLowerCase() === 'code' && (el.textContent || '').includes('"query": "time"');
    });
    expect(argCode.length).toBeGreaterThan(0);

    // Result is open by default and shows JSON
    expect(screen.getByText('Result')).toBeInTheDocument();
    const resultCodeOpen = screen.getAllByText((_, node) => {
      const el = node as HTMLElement;
      return el.tagName.toLowerCase() === 'code' && (el.textContent || '').includes('"now": "2025-08-19T16:20:00Z"');
    });
    expect(resultCodeOpen.length).toBeGreaterThan(0);

    // Toggle result closed and ensure content hides
    await user.click(screen.getByText('Result'));
    const resultCodeClosed = screen.queryAllByText((_, node) => {
      const el = node as HTMLElement;
      return el.tagName.toLowerCase() === 'code' && (el.textContent || '').includes('"now": "2025-08-19T16:20:00Z"');
    });
    expect(resultCodeClosed.length).toBe(0);
  });

  it('renders error state with message and optional details', () => {
    render(
      <ToolCallBubble
        toolName="add"
        args={{ a: 1, b: 2 }}
        status="failed"
        error={{ message: 'Division by zero', details: { code: 'E_DIVZERO' } }}
      />
    );

    // Shows Error tab and message
    expect(screen.getByText('Error')).toBeInTheDocument();
    expect(screen.getByText('Division by zero')).toBeInTheDocument();
    // Details JSON rendered
    const errorCode = screen.getAllByText((_, node) => {
      const el = node as HTMLElement;
      return el.tagName.toLowerCase() === 'code' && (el.textContent || '').includes('"code": "E_DIVZERO"');
    });
    expect(errorCode.length).toBeGreaterThan(0);
  });

  it('shows running placeholder when no result/error yet', () => {
    render(
      <ToolCallBubble
        toolName="echo"
        args="hello"
        status="running"
      />
    );

    expect(screen.getByText('running')).toBeInTheDocument();
    expect(screen.getByText('Executing...')).toBeInTheDocument();
  });
});


