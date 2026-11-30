import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppShell } from '../components/layout/AppShell';
import { InMemoryHealthRepository } from '../repositories/inMemoryHealthRepository';
import { HealthProvider } from './HealthContext';
import { THEME_STORAGE_KEY, useTheme } from './useTheme';

describe('useTheme', () => {
  const originalMatchMedia = window.matchMedia;

  afterEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    document.querySelector('meta[name="theme-color"]')?.remove();
    window.matchMedia = originalMatchMedia;
    vi.restoreAllMocks();
  });

  it('defaults to light when localStorage is empty and matchMedia is unavailable', () => {
    window.matchMedia = undefined as unknown as typeof window.matchMedia;

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('light');
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('restores dark theme from localStorage and updates documentElement and theme-color meta', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', '#faf9f6');
    document.head.appendChild(meta);

    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(meta.getAttribute('content')).toBe('#0f1714');
  });

  it('respects prefers-color-scheme: dark when no stored preference exists', () => {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query === '(prefers-color-scheme: dark)',
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));

    const { result } = renderHook(() => useTheme());

    expect(result.current.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('handles localStorage getItem and setItem errors gracefully without crashing', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('Storage unavailable');
    });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });

    const { result } = renderHook(() => useTheme());
    expect(result.current.theme).toBe('light');

    act(() => {
      result.current.toggleTheme();
    });

    expect(result.current.theme).toBe('dark');
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('renders a single theme toggle in AppShell and persists toggles', () => {
    render(
      <HealthProvider repository={new InMemoryHealthRepository()}>
        <AppShell activeTab="dashboard" onTabChange={vi.fn()}>
          <div>Content</div>
        </AppShell>
      </HealthProvider>,
    );

    const toggleButtons = screen.getAllByRole('button', { name: 'Switch to dark mode' });
    expect(toggleButtons).toHaveLength(1);
    expect(toggleButtons[0]).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(toggleButtons[0]);

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');

    const lightToggle = screen.getByRole('button', { name: 'Switch to light mode' });
    expect(lightToggle).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(lightToggle);

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
  });
});
