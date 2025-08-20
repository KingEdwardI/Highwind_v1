import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CommandMenu, useCommandItems } from '../CommandMenu';

// Mock the tools registry
vi.mock('../tools/registry', () => ({
  listToolDefs: vi.fn(),
}));

import { listToolDefs } from '../tools/registry';

const mockListToolDefs = vi.mocked(listToolDefs);

describe('CommandMenu', () => {
  const mockTools = [
    {
      name: 'echo',
      title: 'Echo',
      category: 'utility',
      description: 'Echo a message',
      keywords: ['repeat', 'say'],
      requiresArgs: true,
    },
    {
      name: 'get_time',
      title: 'Get Time',
      category: 'system',
      description: 'Get current time',
      keywords: ['time', 'clock', 'now'],
      requiresArgs: false,
    },
    {
      name: 'add',
      title: 'Add Numbers',
      category: 'math',
      description: 'Add two numbers',
      keywords: ['sum', 'plus'],
      requiresArgs: true,
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    mockListToolDefs.mockReturnValue(mockTools);
  });

  describe('useCommandItems', () => {
    it('returns all tools when query is empty', () => {
      const { result } = renderHook(() => useCommandItems(''));
      expect(result.current).toHaveLength(3);
      expect(result.current[0].name).toBe('echo');
      expect(result.current[1].name).toBe('get_time');
      expect(result.current[2].name).toBe('add');
    });

    it('filters tools by name', () => {
      const { result } = renderHook(() => useCommandItems(':echo'));
      expect(result.current).toHaveLength(1);
      expect(result.current[0].name).toBe('echo');
    });

    it('filters tools by title', () => {
      const { result } = renderHook(() => useCommandItems(':time'));
      expect(result.current).toHaveLength(1);
      expect(result.current[0].name).toBe('get_time');
    });

    it('filters tools by keywords', () => {
      const { result } = renderHook(() => useCommandItems(':repeat'));
      expect(result.current).toHaveLength(1);
      expect(result.current[0].name).toBe('echo');
    });

    it('filters tools by category', () => {
      const { result } = renderHook(() => useCommandItems(':math'));
      expect(result.current).toHaveLength(1);
      expect(result.current[0].name).toBe('add');
    });

    it('sorts results by relevance score', () => {
      const { result } = renderHook(() => useCommandItems(':e'));
      // 'echo' should come first as it starts with 'e'
      expect(result.current[0].name).toBe('echo');
    });

    it('limits results to 8 items', () => {
      const manyTools = Array.from({ length: 10 }, (_, i) => ({
        name: `tool${i}`,
        title: `Tool ${i}`,
        category: 'test',
        description: `Test tool ${i}`,
        keywords: [],
        requiresArgs: false,
      }));
      mockListToolDefs.mockReturnValue(manyTools);

      const { result } = renderHook(() => useCommandItems(''));
      expect(result.current).toHaveLength(8);
    });

    it('handles case-insensitive search', () => {
      const { result } = renderHook(() => useCommandItems(':ECHO'));
      expect(result.current).toHaveLength(1);
      expect(result.current[0].name).toBe('echo');
    });

    it('handles partial matches', () => {
      const { result } = renderHook(() => useCommandItems(':ec'));
      expect(result.current).toHaveLength(1);
      expect(result.current[0].name).toBe('echo');
    });
  });

  describe('CommandMenu component', () => {
    it('renders nothing when not visible', () => {
      render(
        <CommandMenu
          query=""
          visible={false}
          index={0}
          onIndex={vi.fn()}
          onPick={vi.fn()}
        />
      );
      
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('renders nothing when query does not start with colon', () => {
      render(
        <CommandMenu
          query="echo"
          visible={true}
          index={0}
          onIndex={vi.fn()}
          onPick={vi.fn()}
        />
      );
      
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('renders nothing when no items match', () => {
      render(
        <CommandMenu
          query=":nonexistent"
          visible={true}
          index={0}
          onIndex={vi.fn()}
          onPick={vi.fn()}
        />
      );
      
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });

    it('renders command menu with items when visible and has matches', () => {
      render(
        <CommandMenu
          query=":echo"
          visible={true}
          index={0}
          onIndex={vi.fn()}
          onPick={vi.fn()}
        />
      );
      
      expect(screen.getByRole('listbox')).toBeInTheDocument();
      expect(screen.getByText('echo')).toBeInTheDocument();
      expect(screen.getByText('Echo a message')).toBeInTheDocument();
    });

    it('highlights selected item', () => {
      render(
        <CommandMenu
          query=":echo"
          visible={true}
          index={0}
          onIndex={vi.fn()}
          onPick={vi.fn()}
        />
      );
      
      const selectedItem = screen.getByRole('option', { selected: true });
      expect(selectedItem).toHaveClass('is-active');
    });

    it('calls onIndex when hovering over items', () => {
      const onIndex = vi.fn();
      render(
        <CommandMenu
          query=":echo"
          visible={true}
          index={0}
          onIndex={onIndex}
          onPick={vi.fn()}
        />
      );
      
      const item = screen.getByText('echo');
      fireEvent.mouseEnter(item);
      
      expect(onIndex).toHaveBeenCalledWith(0);
    });

    it('calls onPick when clicking on items', () => {
      const onPick = vi.fn();
      render(
        <CommandMenu
          query=":echo"
          visible={true}
          index={0}
          onIndex={vi.fn()}
          onPick={onPick}
        />
      );
      
      const item = screen.getByText('echo');
      fireEvent.mouseDown(item);
      
      expect(onPick).toHaveBeenCalledWith({
        name: 'echo',
        title: 'Echo',
        category: 'utility',
        hint: 'Echo a message',
        keywords: ['repeat', 'say'],
        requiresArgs: true,
      });
    });

    it('prevents default behavior on mouse down', () => {
      const onPick = vi.fn();
      render(
        <CommandMenu
          query=":echo"
          visible={true}
          index={0}
          onIndex={vi.fn()}
          onPick={onPick}
        />
      );
      
      const item = screen.getByText('echo');
      const event = fireEvent.mouseDown(item);
      
      // The event should be prevented
      expect(event.defaultPrevented).toBe(true);
    });
  });
});

// Helper function to render hooks
function renderHook(hook: () => any) {
  const TestComponent = () => {
    const result = hook();
    return <div data-testid="result">{JSON.stringify(result)}</div>;
  };
  
  const { getByTestId } = render(<TestComponent />);
  const resultElement = getByTestId('result');
  const result = JSON.parse(resultElement.textContent || '[]');
  
  return { result };
}
