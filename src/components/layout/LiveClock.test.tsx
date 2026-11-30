import { act, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { LiveClock } from './LiveClock';

describe('LiveClock', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders formatted local time, location label, and timezone badge for a pinned time', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T07:45:00.000Z'));

    render(<LiveClock timeZone="Asia/Manila" locale="en-US" />);

    const container = screen.getByLabelText('Current local time');
    expect(container).toBeInTheDocument();

    const timeElement = screen.getByText('3:45 PM').closest('time');
    expect(timeElement).not.toBeNull();
    expect(timeElement).toHaveAttribute('dateTime', '2026-11-30T07:45:00.000Z');
    expect(screen.getByText('Manila')).toBeInTheDocument();
  });

  it('updates the displayed time when the clock advances', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T07:45:00.000Z'));

    render(<LiveClock timeZone="Asia/Manila" locale="en-US" />);
    expect(screen.getByText('3:45 PM')).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(60_000);
    });

    const updatedTimeElement = screen.getByText('3:46 PM').closest('time');
    expect(updatedTimeElement).not.toBeNull();
    expect(updatedTimeElement).toHaveAttribute('dateTime', '2026-11-30T07:46:00.000Z');
  });

  it('omits the timezone abbreviation badge when it duplicates the location label', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T07:45:00.000Z'));

    render(<LiveClock timeZone="UTC" locale="en-US" />);

    expect(screen.getAllByText('UTC')).toHaveLength(1);
  });

  it('clears the interval timer on unmount', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-30T07:45:00.000Z'));
    const clearIntervalSpy = vi.spyOn(window, 'clearInterval');

    const { unmount } = render(<LiveClock timeZone="Asia/Manila" locale="en-US" />);
    expect(vi.getTimerCount()).toBe(1);

    unmount();

    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(0);
  });
});

