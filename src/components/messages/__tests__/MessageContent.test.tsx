import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MessageContent } from '../MessageContent';

describe('MessageContent', () => {
  it('renders plain text for user messages', () => {
    render(<MessageContent text="Hello" isUser />);
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });

  it('renders markdown for assistant messages without think blocks', () => {
    render(<MessageContent text={'**bold** and `code`'} />);
    expect(screen.getByText('bold')).toBeInTheDocument();
  });
});


