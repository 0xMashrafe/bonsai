import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { App } from '../entrypoints/sidepanel/App';
import { createMemoryDataSource } from '../entrypoints/sidepanel/studio-source';
import { DEFAULT_STATE } from '../lib/storage';

beforeAll(() => {
  Element.prototype.scrollIntoView = vi.fn();
  Object.assign(navigator, { clipboard: { writeText: vi.fn().mockResolvedValue(undefined) } });
});

describe('Bonsai studio', () => {
  it('keeps a real install empty until the first scan and does not invent consent', async () => {
    render(<App source={createMemoryDataSource(structuredClone(DEFAULT_STATE), false)} />);
    expect(await screen.findByText('Your following list is still unpruned.')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /Scan my following/i }).some(button => (button as HTMLButtonElement).disabled)).toBe(true);
    expect(screen.getByRole('tab', { name: /Review/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Queue/i })).toBeTruthy();
    expect(screen.getByRole('tab', { name: /Done/i })).toBeTruthy();
  });

  it('offers the 3-tab inbox with review filters and a two-step AI card', async () => {
    render(<App demo />);
    expect(await screen.findByText('Nous Research')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'To review 5' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Kept 0' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Locked 2' })).toBeTruthy();
    expect(screen.getByText('Sort 5 accounts with your AI')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Copy my list for AI/i }));
    expect(await screen.findByLabelText('Paste your AI reply')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Paste your AI reply'), { target: { value: 'CUT @nousresearch: hype threads\nKEEP @modelwhisperer: worth another look' } });
    await userEvent.click(screen.getByRole('button', { name: /Use suggestions/i }));
    expect(await screen.findByText('1 AI suggestion ready')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Approve 1 cut/i }));
    expect((await screen.findByRole('tab', { name: /Queue/i })).getAttribute('aria-selected')).toBe('true');
  });

  it('moves accounts through Keep, Cut and Lock with accessible labels', async () => {
    const source = createMemoryDataSource();
    render(<App source={source} />);
    const card = (await screen.findByText('Nous Research')).closest('article')!;
    await userEvent.click(within(card).getByRole('button', { name: 'Keep @nousresearch' }));
    expect(source.getSnapshot().accounts.find(account => account.handle === 'nousresearch')?.status).toBe('kept');

    const second = (await screen.findByText('Thibault Sottiaux')).closest('article')!;
    await userEvent.click(within(second).getByRole('button', { name: 'Cut @thsottiaux' }));
    expect(source.getSnapshot().accounts.find(account => account.handle === 'thsottiaux')).toMatchObject({ status: 'queued', verdict: 'cut' });

    await userEvent.click(screen.getByRole('tab', { name: /Queue/i }));
    expect(await screen.findByText('Thibault Sottiaux')).toBeTruthy();
    expect(source.getSnapshot().autopilot.queue).toContain('thsottiaux');
  });

  it('gates the first real trim behind the three-note consent sheet', async () => {
    const source = createMemoryDataSource();
    render(<App source={source} />);
    expect(await screen.findByText('1 account ready to trim')).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Start trimming/i }));
    const dialog = await screen.findByRole('dialog', { name: /Trimming starts slowly/i });
    expect(within(dialog).getByText('Human pace')).toBeTruthy();
    expect(within(dialog).getByText('Built in safety pause')).toBeTruthy();
    expect(within(dialog).getByText('Always reversible')).toBeTruthy();
    expect(source.getSnapshot().settings.trimConsentAccepted).toBe(false);
    await userEvent.click(within(dialog).getByRole('button', { name: /Got it, start trimming/i }));
    expect(source.getSnapshot().settings.trimConsentAccepted).toBe(true);
    expect(await screen.findByText(/Trimming @/i)).toBeTruthy();
  });

  it('lets a practice run start without the real-trim sheet', async () => {
    const source = createMemoryDataSource();
    render(<App source={source} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Settings' }));
    await userEvent.click(await screen.findByRole('switch', { name: 'Practice mode' }));
    expect(source.getSnapshot().settings.simulationMode).toBe(true);
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    await userEvent.click(screen.getByRole('button', { name: /Start trimming/i }));
    expect(screen.queryByRole('dialog', { name: /Trimming starts slowly/i })).toBeNull();
    expect(await screen.findByText(/Trimming @/i)).toBeTruthy();
  });

  it('shows the license and local-only promise in Settings', async () => {
    render(<App demo />);
    await userEvent.click(await screen.findByRole('button', { name: 'Settings' }));
    expect(await screen.findByText(/FSL-1.1-MIT/)).toBeTruthy();
    expect(screen.getByText(/There is no Bonsai server and no analytics/)).toBeTruthy();
  });
});
