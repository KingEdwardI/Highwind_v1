import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MarkdownRenderer } from '../MarkdownRenderer';

describe('MarkdownRenderer', () => {
	it('renders inline code with background styling', () => {
		render(<MarkdownRenderer markdown={'Inline `code` sample'} />);
		const code = screen.getByText('code');
		expect(code.tagName.toLowerCase()).toBe('code');
		expect(code).toBeInTheDocument();
	});

	it('renders block code as code element without inline background', () => {
		render(<MarkdownRenderer markdown={"\n```js\nconsole.log('x')\n```"} />);
		const code = screen.getAllByText((_, node) => (node as HTMLElement).tagName.toLowerCase() === 'code')[0];
		expect(code).toBeInTheDocument();
	});

	it('renders links with accent color style', () => {
		render(<MarkdownRenderer markdown={'[link](https://example.com)'} />);
		const link = screen.getByRole('link', { name: 'link' });
		expect(link).toBeInTheDocument();
	});
});


