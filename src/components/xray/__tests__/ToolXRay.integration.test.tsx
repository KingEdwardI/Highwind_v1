import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Theme } from '@radix-ui/themes';

import { ToolXRay } from '../ToolXRay';
import type { Message } from '../../store/chatSlice';

// Mock the tool registry
vi.mock('../../tools/registry', () => ({
  getTool: vi.fn((name: string) => {
    const tools = {
      'get_time': {
        name: 'get_time',
        title: 'Get Time',
        description: 'Get the current time in various formats',
        category: 'system',
        scopes: ['read']
      },
      'add': {
        name: 'add',
        title: 'Add Numbers',
        description: 'Add two numbers together',
        category: 'math',
        scopes: ['compute']
      }
    };
    return tools[name as keyof typeof tools];
  })
}));

const renderWithTheme = (component: React.ReactElement) => {
  return render(
    <Theme>
      {component}
    </Theme>
  );
};

describe('ToolXRay Integration Tests', () => {
  describe('Tool execution details display', () => {
    it('shows comprehensive tool execution information', async () => {
      const user = userEvent.setup();
      
      const toolMessage: Message = {
        id: 'tool-1',
        text: '✅ **Get Time** (system) — 123ms\n```json\n{\n  "iso": "2025-01-01T12:00:00Z",\n  "formatted": "January 1, 2025 at 12:00 PM"\n}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        responseTime: 123,
        toolCalls: [{
          name: 'get_time',
          args: { locale: 'en-US', format: 'full' },
          raw: 'Tool execution: get_time (123ms)',
          format: 'orchestrated'
        }],
        raw: [{
          name: 'get_time',
          args: { locale: 'en-US', format: 'full' },
          permission: 'allow',
          dryRun: false
        }]
      };

      renderWithTheme(<ToolXRay message={toolMessage} />);

      // Check header information
      expect(screen.getByText('get_time')).toBeInTheDocument();
      expect(screen.getByText('123ms')).toBeInTheDocument();
      
      // Check orange badge styling
      const statusBadge = screen.getByText('success');
      expect(statusBadge.closest('[data-accent-color="orange"]')).toBeInTheDocument();

      // Expand to see detailed information
      await user.click(screen.getByRole('button'));

      // Should show tool registry information
      expect(screen.getByText('Get Time')).toBeInTheDocument();
      expect(screen.getByText('Get the current time in various formats')).toBeInTheDocument();
      expect(screen.getByText('system')).toBeInTheDocument();

      // Should show execution details
      expect(screen.getByText('Duration:')).toBeInTheDocument();
      expect(screen.getByText('123ms')).toBeInTheDocument();
      expect(screen.getByText('Permission:')).toBeInTheDocument();
      expect(screen.getByText('allow')).toBeInTheDocument();

      // Should show arguments
      expect(screen.getByText('Arguments')).toBeInTheDocument();
      expect(screen.getByText('"locale": "en-US"', { exact: false })).toBeInTheDocument();
      expect(screen.getByText('"format": "full"', { exact: false })).toBeInTheDocument();

      // Should show result
      expect(screen.getByText('Result')).toBeInTheDocument();
      expect(screen.getByText('"iso": "2025-01-01T12:00:00Z"', { exact: false })).toBeInTheDocument();
    });

    it('displays error information for failed tool executions', async () => {
      const user = userEvent.setup();
      
      const toolMessage: Message = {
        id: 'tool-error-1',
        text: '❌ **Add Numbers Error** (math) — 45ms\nDivision by zero',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'failed',
        model: 'Tool',
        kind: 'tool',
        responseTime: 45,
        errorDetails: { 
          code: 'E_DIVZERO', 
          message: 'Cannot divide by zero',
          stack: 'Error: Division by zero\n  at add(...)'
        },
        toolCalls: [{
          name: 'add',
          args: { a: 5, b: 0 },
          raw: 'Tool execution failed: add',
          format: 'orchestrated'
        }]
      };

      renderWithTheme(<ToolXRay message={toolMessage} />);

      // Check error status
      expect(screen.getByText('add')).toBeInTheDocument();
      expect(screen.getByText('failed')).toBeInTheDocument();

      // Expand to see error details
      await user.click(screen.getByRole('button'));

      // Should show error information
      expect(screen.getByText('Error')).toBeInTheDocument();
      expect(screen.getByText('Division by zero')).toBeInTheDocument();
      
      // Should show error details
      expect(screen.getByText('"code": "E_DIVZERO"', { exact: false })).toBeInTheDocument();
    });

    it('handles dry run executions', async () => {
      const user = userEvent.setup();
      
      const toolMessage: Message = {
        id: 'tool-dryrun-1',
        text: '✅ **Get Time** (system) — 50ms\n```json\n{"simulated": true}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        responseTime: 50,
        toolCalls: [{
          name: 'get_time',
          args: { locale: 'en-US' },
          raw: 'Tool execution: get_time (dry run)',
          format: 'orchestrated'
        }],
        raw: [{
          name: 'get_time',
          args: { locale: 'en-US' },
          permission: 'allow',
          dryRun: true
        }]
      };

      renderWithTheme(<ToolXRay message={toolMessage} />);

      // Should show DRY RUN badge
      expect(screen.getByText('DRY RUN')).toBeInTheDocument();

      // Expand to see details
      await user.click(screen.getByRole('button'));

      // Should show dry run mode
      expect(screen.getByText('Mode:')).toBeInTheDocument();
      expect(screen.getAllByText('DRY RUN')).toHaveLength(2); // Header and details
    });
  });

  describe('OpenAI function calls integration', () => {
    it('displays OpenAI native function calls when available', async () => {
      const user = userEvent.setup();
      
      const toolMessage: Message = {
        id: 'tool-openai-1',
        text: '✅ **Get Time** (system) — 200ms\n```json\n{"time": "12:00"}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        responseTime: 200,
        toolCalls: [{
          name: 'get_time',
          args: { locale: 'en-US' },
          raw: 'Tool execution: get_time',
          format: 'orchestrated'
        }],
        raw: [{
          provider: 'openai',
          functionCalls: [
            {
              id: 'call_123',
              name: 'get_time',
              arguments: '{"locale": "en-US"}'
            }
          ]
        }]
      };

      renderWithTheme(<ToolXRay message={toolMessage} />);

      // Expand to see OpenAI function calls
      await user.click(screen.getByRole('button'));

      // Should show OpenAI function calls section
      expect(screen.getByText('OpenAI Function Calls')).toBeInTheDocument();
      expect(screen.getByText('Call #1')).toBeInTheDocument();
      expect(screen.getByText('ID:')).toBeInTheDocument();
      expect(screen.getByText('call_123')).toBeInTheDocument();
      expect(screen.getByText('Function:')).toBeInTheDocument();
      expect(screen.getByText('get_time')).toBeInTheDocument();
    });
  });

  describe('Badge color consistency', () => {
    it('uses orange theme for all badges', async () => {
      const user = userEvent.setup();
      
      const toolMessage: Message = {
        id: 'tool-1',
        text: '✅ **Get Time** (system) — 123ms\n```json\n{"time": "now"}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        responseTime: 123,
        toolCalls: [{
          name: 'get_time',
          args: { locale: 'en-US' },
          raw: 'Tool execution: get_time',
          format: 'orchestrated'
        }],
        raw: [{
          name: 'get_time',
          permission: 'allow',
          dryRun: false
        }]
      };

      renderWithTheme(<ToolXRay message={toolMessage} />);

      // Check header badge
      const statusBadge = screen.getByText('success');
      expect(statusBadge.closest('[data-accent-color="orange"]')).toBeInTheDocument();

      // Expand to check detail badges
      await user.click(screen.getByRole('button'));

      // Category badge should be orange
      const categoryBadge = screen.getByText('system');
      expect(categoryBadge.closest('[data-accent-color="orange"]')).toBeInTheDocument();

      // Status badge in details should be orange
      const detailStatusBadge = screen.getAllByText('success')[1]; // Second occurrence in details
      expect(detailStatusBadge.closest('[data-accent-color="orange"]')).toBeInTheDocument();

      // Permission badge should be orange
      const permissionBadge = screen.getByText('allow');
      expect(permissionBadge.closest('[data-accent-color="orange"]')).toBeInTheDocument();
    });
  });

  describe('Legacy format support', () => {
    it('handles legacy tool messages without toolCalls metadata', async () => {
      const user = userEvent.setup();
      
      const legacyToolMessage: Message = {
        id: 'tool-legacy-1',
        text: 'Tool get_time → {"timestamp": "2025-01-01T12:00:00Z"}',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        raw: [{
          name: 'get_time',
          args: { format: 'iso' },
          summary: { totalDurationMs: 150 }
        }]
      };

      renderWithTheme(<ToolXRay message={legacyToolMessage} />);

      // Should parse tool name from text
      expect(screen.getByText('get_time')).toBeInTheDocument();
      expect(screen.getByText('150ms')).toBeInTheDocument();

      // Expand to see details
      await user.click(screen.getByRole('button'));

      // Should show arguments from raw data
      expect(screen.getByText('Arguments')).toBeInTheDocument();
      expect(screen.getByText('"format": "iso"', { exact: false })).toBeInTheDocument();
    });
  });

  describe('Tool registry integration', () => {
    it('shows unknown tools gracefully', async () => {
      const user = userEvent.setup();
      
      const unknownToolMessage: Message = {
        id: 'tool-unknown-1',
        text: '✅ **Unknown Tool** (unknown) — 100ms\n```json\n{"result": "ok"}\n```',
        isUser: false,
        timestamp: '2025-01-01T12:00:00Z',
        status: 'sent',
        model: 'Tool',
        kind: 'tool',
        toolCalls: [{
          name: 'unknown_tool',
          args: {},
          raw: 'Tool execution: unknown_tool',
          format: 'orchestrated'
        }]
      };

      renderWithTheme(<ToolXRay message={unknownToolMessage} />);

      expect(screen.getByText('unknown_tool')).toBeInTheDocument();

      // Expand - should handle missing tool registry entry gracefully
      await user.click(screen.getByRole('button'));
      
      // Should still show execution details even without registry info
      expect(screen.getByText('Tool Execution Details')).toBeInTheDocument();
      expect(screen.getByText('Name:')).toBeInTheDocument();
      expect(screen.getByText('unknown_tool')).toBeInTheDocument();
    });
  });
});
