import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScrambleText } from '../web/src/components/bonsai/ScrambleText';

describe('ScrambleText', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: () => ({ matches: false, media: '', addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }),
    });
  });
  afterEach(() => vi.useRealTimers());

  it('keeps a fixed slot and resolves back to the exact label', () => {
    render(<ScrambleText text="get bonsai free" />);
    const slot = document.querySelector<HTMLElement>('.scramble-text')!;
    expect(slot.style.width).toBe('15ch');
    expect(slot.textContent).toContain('get bonsai free');
    fireEvent.pointerEnter(slot);
    act(() => { vi.advanceTimersByTime(320); });
    expect(slot.textContent).toContain('get bonsai free');
  });

  it('does not animate under reduced motion', () => {
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: () => ({ matches: true, media: '', addListener: () => {}, removeListener: () => {}, addEventListener: () => {}, removeEventListener: () => {}, dispatchEvent: () => false }),
    });
    render(<ScrambleText text="studio" />);
    const slot = document.querySelector<HTMLElement>('.scramble-text')!;
    fireEvent.pointerEnter(slot);
    act(() => { vi.advanceTimersByTime(40); });
    expect(slot.textContent).toBe('studiostudio');
  });
});
