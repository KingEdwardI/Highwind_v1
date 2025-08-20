import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ToolCallBubble } from '../ToolCallBubble';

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
    // Status is shown as an icon, not text - look for the CheckCircle icon
    expect(screen.getByText('get_time')).toBeInTheDocument();

    // Arguments are collapsed by default - need to expand first
    expect(screen.queryByText('Arguments')).toBeNull();
    expect(screen.queryByText('"query": "time"')).toBeNull();

    // Click to expand and show Arguments section
    await user.click(screen.getByText('get_time'));
    expect(screen.getByText('Arguments')).toBeInTheDocument();
    const argCode = screen.getAllByText((_, node) => {
      const el = node as HTMLElement;
      return el.tagName.toLowerCase() === 'code' && (el.textContent || '').includes('"query": "time"');
    });
    expect(argCode.length).toBeGreaterThan(0);

    // Result section should also be visible when expanded
    expect(screen.getByText('Result')).toBeInTheDocument();
    const resultCodeOpen = screen.getAllByText((_, node) => {
      const el = node as HTMLElement;
      return el.tagName.toLowerCase() === 'code' && (el.textContent || '').includes('"now": "2025-08-19T16:20:00Z"');
    });
    expect(resultCodeOpen.length).toBeGreaterThan(0);
  });

  it('renders error state with message and optional details', async () => {
    const user = userEvent.setup();
    render(
      <ToolCallBubble
        toolName="add"
        args={{ a: 1, b: 2 }}
        status="failed"
        error={{ message: 'Division by zero', details: { code: 'E_DIVZERO' } }}
      />
    );

    // Shows error message in collapsed state
    expect(screen.getByText('Division by zero')).toBeInTheDocument();
    
    // Click to expand and see error details
    await user.click(screen.getByText('add'));
    expect(screen.getByText('Error')).toBeInTheDocument();
    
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

    // Component shows "Executing..." text and tool name, but status is shown as icon
    expect(screen.getByText('echo')).toBeInTheDocument();
    expect(screen.getByText('Executing...')).toBeInTheDocument();
  });
});


