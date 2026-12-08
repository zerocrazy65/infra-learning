import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PlaybookRoutes } from '../../App';

vi.mock('mermaid', () => ({
  default: {
    initialize: vi.fn(),
    render: vi.fn().mockResolvedValue({ svg: '<svg data-testid="mermaid-mock"></svg>' }),
  },
}));

describe('Playbook routing and core views', () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
  });

  it('renders HomePage with all 7 module headings on /', () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <PlaybookRoutes />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1 })).toBeTruthy();
    expect(screen.getAllByText('Roadmap & Architecture').length).toBeGreaterThan(0);
    expect(screen.getAllByText('CI/CD & Interview Prep').length).toBeGreaterThan(0);
  });

  it('renders ChapterPage with diagram and interactive checklist for chapter 00-01', async () => {
    render(
      <MemoryRouter initialEntries={['/chapter/00-roadmap/01-system-architecture']}>
        <PlaybookRoutes />
      </MemoryRouter>
    );

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /System Architecture & Free-Tier Blueprint/i,
      })
    ).toBeTruthy();
    expect(screen.getByTestId('diagram-system-topology')).toBeTruthy();
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThanOrEqual(3);
    await waitFor(() => {
      expect(document.querySelector('[data-testid="mermaid-mock"]')).toBeTruthy();
    });
  });

  it('renders a clean Not Found view with a home link for invalid chapter routes', () => {
    render(
      <MemoryRouter initialEntries={['/chapter/unknown/does-not-exist']}>
        <PlaybookRoutes />
      </MemoryRouter>
    );

    expect(screen.getByText(/Chapter not found/i)).toBeTruthy();
    expect(screen.getByRole('link', { name: /Back to Roadmap/i })).toBeTruthy();
  });

  it('renders GlossaryPage with tools, ports, env vars, and commands on /glossary', () => {
    render(
      <MemoryRouter initialEntries={['/glossary']}>
        <PlaybookRoutes />
      </MemoryRouter>
    );

    expect(screen.getByRole('heading', { level: 1, name: /Glossary/i })).toBeTruthy();
    expect(screen.getByText(/DATABASE_URL & DIRECT_URL/i)).toBeTruthy();
  });
});
