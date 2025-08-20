import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ErrorBoundary } from '../ErrorBoundary';

const Boom = () => {
	throw new Error('Kaboom');
};

describe('ErrorBoundary', () => {
	it('renders fallback UI on error', () => {
		render(
			<ErrorBoundary>
				<Boom />
			</ErrorBoundary>
		);

		expect(screen.getByText('Something went wrong')).toBeInTheDocument();
		expect(screen.getByText('Kaboom')).toBeInTheDocument();
	});
});


