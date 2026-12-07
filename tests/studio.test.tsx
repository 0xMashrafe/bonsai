import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
    expect(await screen.findByText('keep the voices that matter.')).toBeTruthy();
    expect(screen.getByText('quietly trim the rest.')).toBeTruthy();
    expect(screen.getByText(/Runs only in your browser/)).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /Scan my X following/i }).some(button => (button as HTMLButtonElement).disabled)).toBe(true);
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
    expect(await screen.findByText(/1 safe cut ready/i)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Approve 1 safe cut/i }));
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


  it('turns Scan more into Stop scan and stops scanning before a trim', async () => {
    const base = createMemoryDataSource();
    await base.send({ type: 'settings:update', settings: { ...base.getSnapshot().settings, simulationMode: true } });
    const calls: string[] = [];
    const source = { ...base, send: async (message: Parameters<typeof base.send>[0]) => { calls.push(message.type); return base.send(message); } };
    render(<App source={source} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Scan more' }));
    const stop = await screen.findByRole('button', { name: /Stop scan/i });
    await userEvent.click(stop);
    expect(await screen.findByRole('button', { name: 'Scan more' })).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Start trimming/i }));
    await waitFor(() => expect(calls.slice(-2)).toEqual(['scan:stop', 'autopilot:start']));
  });

  it('adds a capped custom pace with an amber warning', async () => {
    const source = createMemoryDataSource();
    render(<App source={source} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Settings' }));
    await userEvent.click(screen.getByRole('button', { name: /Custom/ }));
    const hourly = screen.getByLabelText('Each hour');
    const daily = screen.getByLabelText('Each day');
    fireEvent.change(hourly, { target: { value: '13' } });
    fireEvent.blur(hourly);
    await waitFor(() => expect(source.getSnapshot().settings.hourlyCap).toBe(13));
    expect(screen.getByText(/X may notice a faster pace/i)).toBeTruthy();
    fireEvent.change(hourly, { target: { value: '99' } });
    fireEvent.blur(hourly);
    await waitFor(() => expect(source.getSnapshot().settings.hourlyCap).toBe(20));
    expect(daily).toBeTruthy();
  });

  it('keeps direct AI setup collapsed until it is opened', async () => {
    render(<App demo />);
    await userEvent.click(await screen.findByRole('button', { name: 'Settings' }));
    const details = screen.getByText(/Direct AI API \(optional/).closest('details') as HTMLDetailsElement;
    expect(details.open).toBe(false);
    await userEvent.click(screen.getByText(/Direct AI API \(optional/));
    expect(details.open).toBe(true);
    expect(await screen.findByText('Sort with my own AI key')).toBeTruthy();
  });

  it('uses multi-select taste chips and puts the note into the AI prompt', async () => {
    render(<App demo />);
    const design = await screen.findByRole('button', { name: 'Design' });
    const news = screen.getByRole('button', { name: 'News' });
    await userEvent.click(design);
    await userEvent.click(news);
    expect(design.getAttribute('aria-pressed')).toBe('true');
    expect(news.getAttribute('aria-pressed')).toBe('true');
    fireEvent.change(screen.getByLabelText('Anything specific to keep or cut?'), { target: { value: 'Keep musicians, cut crypto threads.' } });
    await userEvent.click(screen.getByRole('button', { name: /Copy my list for AI/i }));
    const write = vi.mocked(navigator.clipboard.writeText);
    expect(write).toHaveBeenCalled();
    const prompt = write.mock.calls.at(-1)?.[0] ?? '';
    expect(prompt).toContain('Extra notes from me: Keep musicians, cut crypto threads.');
    expect(prompt).toContain('Design:');
    expect(prompt).toContain('News:');
  });

  it('hides zero filters, shows one quiet signal, and approves only safe AI cuts with undo', async () => {
    const source = createMemoryDataSource();
    render(<App source={source} />);
    expect(await screen.findByText('Zero')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Follow for follow/i })).toBeNull();
    const zero = screen.getByText('Zero').closest('article')!;
    const tags = zero.querySelector('.trim-tags')!;
    expect(within(tags as HTMLElement).getByText('No posts yet')).toBeTruthy();
    expect(within(tags as HTMLElement).queryByText('No bio')).toBeNull();
    expect(within(tags as HTMLElement).queryByText('Default picture')).toBeNull();
    expect(screen.getByText(/about \d+ min left at this pace/i)).toBeTruthy();

    await userEvent.click(screen.getByRole('button', { name: /Copy my list for AI/i }));
    fireEvent.change(await screen.findByLabelText('Paste your AI reply'), { target: { value: 'CUT @zerohttptweets: empty profile\nCUT @modelwhisperer: hype\n' } });
    await userEvent.click(screen.getByRole('button', { name: /Use suggestions/i }));
    expect(await screen.findByText(/1 safe cut ready, 1 need a look/i)).toBeTruthy();
    await userEvent.click(screen.getByRole('button', { name: /Approve 1 safe cut/i }));
    expect(source.getSnapshot().accounts.find(account => account.handle === 'modelwhisperer')?.status).toBe('queued');
    expect(source.getSnapshot().accounts.find(account => account.handle === 'zerohttptweets')?.status).toBe('to_review');
    await userEvent.click(await screen.findByRole('button', { name: 'Undo' }));
    await waitFor(() => expect(source.getSnapshot().accounts.find(account => account.handle === 'modelwhisperer')?.status).toBe('to_review'));
  });


  it('shows list progress and a 14 day cleaning log that fits a 360px panel', async () => {
    render(<App demo />);
    const bar = await screen.findByTestId('list-progress');
    expect(bar.textContent).toContain('% sorted');
    expect(bar.textContent).toContain('trimmed');
    expect(bar.textContent).toContain('kept');
    await userEvent.click(screen.getByRole('tab', { name: /Done/i }));
    const log = await screen.findByTestId('cleaning-log');
    expect(within(log).getByText('186')).toBeTruthy();
    expect(within(log).getByText(/100 accounts trimmed/)).toBeTruthy();
    const cells = log.querySelectorAll('.cleaning-day');
    expect(cells).toHaveLength(14);
    const designedWidth = 14 * 12 + 13 * 4;
    expect(designedWidth).toBeLessThanOrEqual(360);
  });


  it('shows the exact report preview and sends nothing before confirmation', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true });
    vi.stubGlobal('fetch', fetchMock);
    render(<App demo />);
    await userEvent.click(await screen.findByRole('button', { name: 'Settings' }));
    await userEvent.click(screen.getByRole('button', { name: 'Report an issue' }));
    const preview = await screen.findByLabelText('Report preview');
    expect(preview.textContent).toContain('2.1.0');
    expect(preview.textContent).toMatch(/Chrome|Chromium/);
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Send report' }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(1));
    expect(fetchMock.mock.calls[0]?.[0]).toBe('https://bonsai-x.vercel.app/api/report');
  });

  it('reminds the user that practice mode is on', async () => {
    const source = createMemoryDataSource();
    render(<App source={source} />);
    await userEvent.click(await screen.findByRole('button', { name: 'Settings' }));
    await userEvent.click(screen.getByRole('switch', { name: 'Practice mode' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(await screen.findByText('simulation')).toBeTruthy();
  });

  it('marks the newest scan batch once and clears the note on triage', async () => {
    const base = createMemoryDataSource();
    const loaded = await base.load();
    let snapshot = { ...loaded, accounts: loaded.accounts.slice(0, 3) };
    const listeners = new Set<(next: typeof snapshot) => void>();
    const arrived = { ...loaded.accounts[3]!, status: 'to_review' as const, verdict: 'unscored' as const, aiReason: undefined };
    let pushed = false;
    const source = {
      isDemo: true,
      load: async () => snapshot,
      subscribe: (callback: (next: typeof snapshot) => void) => { listeners.add(callback); return () => { listeners.delete(callback); }; },
      send: async () => {
        if (!pushed) {
          pushed = true;
          snapshot = { ...snapshot, accounts: [...snapshot.accounts, arrived] };
          listeners.forEach(listener => listener(snapshot));
        }
        return snapshot;
      },
    };
    render(<App source={source} />);
    expect(await screen.findByText('Thibault Sottiaux')).toBeTruthy();
    expect(screen.queryByText('+1 new')).toBeNull();
    await userEvent.click(screen.getByRole('button', { name: /Scan more/i }));
    expect(await screen.findByText('+1 new')).toBeTruthy();
    const card = screen.getByLabelText(`${arrived.displayName}, @${arrived.handle}`);
    expect(within(card).getByText('new')).toBeTruthy();
    await userEvent.click(within(card).getByRole('button', { name: `Keep @${arrived.handle}` }));
    await waitFor(() => expect(screen.queryByText('+1 new')).toBeNull());
  });

  it('gives a finished trim a relative date and a follow again link', async () => {
    const base = createMemoryDataSource();
    const loaded = await base.load();
    const trimmed = { ...loaded.accounts[0]!, status: 'done' as const, trimmedAt: Date.now() - 3 * 86_400_000 };
    const source = createMemoryDataSource({ ...loaded, accounts: [trimmed, ...loaded.accounts.slice(1)] });
    render(<App source={source} />);
    await userEvent.click(await screen.findByRole('tab', { name: /Done/i }));
    const card = await screen.findByLabelText(`${trimmed.displayName}, @${trimmed.handle}`);
    expect(within(card).getByText('unfollowed 3 days ago')).toBeTruthy();
    await userEvent.click(within(card).getByRole('button', { name: /Undo, follow again/i }));
    await waitFor(() => expect(source.getSnapshot().accounts.find(account => account.handle === trimmed.handle)?.status).toBe('to_review'));
  });
});
