import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { App } from '../entrypoints/sidepanel/App';
import { createMemoryDataSource } from '../entrypoints/sidepanel/studio-source';
import { buildDemoState, DEFAULT_STATE } from '../lib/storage';

beforeAll(() => { Element.prototype.scrollIntoView = vi.fn(); });

describe('Bonsai studio', () => {
  it('keeps a real install empty and safe until the first scan', async () => {
    render(<App source={createMemoryDataSource(structuredClone(DEFAULT_STATE), false)} />);
    expect(await screen.findByText('Your following list is still unpruned.')).toBeTruthy();
    expect(screen.queryByText('Demo')).toBeNull();
    expect(screen.getByRole('button', { name: /Start read-only scan/i })).toBeTruthy();
    expect(screen.getAllByText('Dry Run').length).toBeGreaterThan(0);
  });

  it('labels demo data, filters instant buckets, and preserves recognizable profile details', async () => {
    render(<App demo />);
    expect(await screen.findByText('Demo')).toBeTruthy();
    await userEvent.click(await screen.findByRole('tab', { name: /Curate/i }));
    expect(await screen.findByText('Nous Research')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: 'Zero Tweets' }));
    expect(await screen.findByText('Zero')).toBeTruthy();
    expect(screen.queryByText('Nous Research')).toBeNull();
  });

  it('applies triage to the selected account and never queues whitelisted accounts', async () => {
    const source = createMemoryDataSource();
    render(<App source={source} />);
    await userEvent.click(await screen.findByRole('tab', { name: /Curate/i }));
    const card = (await screen.findByText('Nous Research')).closest('article')!;
    await userEvent.click(within(card).getByRole('button', { name: 'Cut @nousresearch' }));
    expect(within(card).getByRole('button', { name: 'Cut @nousresearch' }).getAttribute('aria-pressed')).toBe('true');
    const state = source.getSnapshot();
    expect(state.accounts.find(account => account.handle === 'nousresearch')?.verdict).toBe('cut');
    expect(state.accounts.filter(account => account.verdict === 'cut' && !account.whitelisted).length).toBe(2);
    await userEvent.click(screen.getByRole('button', { name: /Queue 2 approved cuts/i }));
    expect(source.getSnapshot().autopilot.queue).toEqual(['nousresearch', 'aidailyoverload']);
    expect(source.getSnapshot().autopilot.queue).not.toContain('quietcompiler');
  });

  it('imports only known valid AI verdicts and reports unknown handles', async () => {
    const source = createMemoryDataSource();
    render(<App source={source} />);
    await userEvent.click(await screen.findByRole('tab', { name: /Curate/i }));
    await userEvent.click(screen.getByRole('button', { name: /Paste AI JSON/i }));
    const input = screen.getByLabelText('AI verdict JSON');
    fireEvent.change(input, { target: { value: '```json\n[{"handle":"@nousresearch","verdict":"keep","reason":"Original research and open weights."},{"handle":"unknown","verdict":"cut","reason":"x"}]\n```' } });
    await userEvent.click(screen.getByRole('button', { name: /Apply verdicts/i }));
    expect(await screen.findByText(/Applied 1 verdict/i)).toBeTruthy();
    expect(source.getSnapshot().accounts.find(account => account.handle === 'nousresearch')?.aiReason).toBe('Original research and open weights.');
    expect(source.getSnapshot().accounts.some(account => account.handle === 'unknown')).toBe(false);
  });

  it('does not allow Live Mode before a completed Dry Run', async () => {
    render(<App demo />);
    await userEvent.click(await screen.findByRole('tab', { name: /Autopilot/i }));
    await userEvent.click(screen.getByRole('switch', { name: /Live Mode/i }));
    expect(await screen.findByRole('dialog', { name: /Enable Live Mode/i })).toBeTruthy();
    expect(screen.getByText(/Complete one Dry Run first/i)).toBeTruthy();
    expect(screen.getByRole('button', { name: /I understand.*enable Live Mode/i })).toHaveProperty('disabled', true);
  });
});
