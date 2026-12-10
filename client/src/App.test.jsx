import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App.jsx';

describe('App', () => {
  it('renders the official Lostory brand mark', () => {
    render(<App />);
    expect(screen.getByAltText(/Lostory/i)).toBeInTheDocument();
  });
});
