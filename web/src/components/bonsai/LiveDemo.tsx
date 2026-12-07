import { useEffect, useRef, useState } from 'react';
import { playActionClick } from '../../../../lib/sound';
import { LivingDitherField } from './living';
import { BonsaiMark, Verified, XMark } from './marks';

type Verdict = 'keep' | 'cut' | 'mutual';
type Choice = 'keep' | 'cut' | 'lock' | null;
type Account = { name: string; handle: string; bio: string; verified?: boolean; followsYou?: boolean; ai: string; verdict: Verdict; hue: number };

const ACCOUNTS: Account[] = [
  { name: 'Nous Research', handle: 'NousResearch', bio: 'open-source AI research lab', verified: true, ai: 'AI: Keep · real AI lab', verdict: 'keep', hue: 0 },
  { name: 'Tibo', handle: 'thsottiaux', bio: 'building core products', verified: true, ai: 'AI: Keep · ships real tools', verdict: 'keep', hue: 200 },
  { name: 'AI Thread Daily', handle: 'ai_thread_daily', bio: '10 AI tools that will replace you', ai: 'AI: Cut · hype threads', verdict: 'cut', hue: 30 },
  { name: 'sam', handle: 'close_fren', bio: 'coffee, bikes, bad jokes', followsYou: true, ai: 'AI: Keep · follows you back', verdict: 'mutual', hue: 140 },
];

const PACES = { safe: { label: 'Safe', perDay: 40 }, gentle: { label: 'Gentle', perDay: 25 } } as const;
type Pace = keyof typeof PACES;

const TABS = ['Verified Followers', 'Followers', 'Following'] as const;

function Avatar({ account }: { account: Account }) {
  return (
    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full font-mono text-[12px] font-bold text-background" style={{ background: account.hue === 0 ? '#FAFAFA' : `hsl(${account.hue} 30% 72%)` }} aria-hidden>
      {account.handle.charAt(0).toUpperCase()}
    </div>
  );
}

function effective(account: Account, choice: Choice): Verdict {
  if (account.verdict === 'mutual') return 'mutual';
  if (choice === 'lock' || choice === 'keep') return 'keep';
  if (choice === 'cut') return 'cut';
  return account.verdict;
}

function pillTone(kind: Verdict | 'locked') {
  if (kind === 'cut') return 'border-cut/30 bg-cut/10 text-cut';
  if (kind === 'locked') return 'border-border bg-secondary text-muted-foreground';
  return 'border-keep/30 bg-keep/10 text-keep';
}

export function LiveDemo() {
  const [choices, setChoices] = useState<Record<string, Choice>>(() => Object.fromEntries(ACCOUNTS.map(account => [account.handle, account.verdict === 'keep' ? 'keep' : account.verdict === 'cut' ? 'cut' : null])));
  const [pace, setPace] = useState<Pace>('safe');
  const [running, setRunning] = useState<string | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const isCut = (account: Account) => effective(account, choices[account.handle] ?? null) === 'cut' && !done.includes(account.handle);
  const queue = ACCOUNTS.filter(isCut);
  const kept = ACCOUNTS.filter(account => !isCut(account) && !done.includes(account.handle)).length;
  const target = ACCOUNTS.find(account => account.handle === queue[0]?.handle);
  const progress = Math.round((kept + done.length) / ACCOUNTS.length * 100);

  const choose = (handle: string, choice: Choice) => {
    playActionClick();
    setChoices(previous => ({ ...previous, [handle]: previous[handle] === choice ? null : choice }));
  };

  const trim = () => {
    playActionClick();
    if (running) return;
    if (!target) { setDone([]); return; }
    setRunning(target.handle);
    timers.current.push(window.setTimeout(() => {
      setDone(previous => [...previous, target.handle]);
      setRunning(null);
    }, pace === 'safe' ? 1400 : 1900));
  };

  return (
    <div className="relative mx-auto mt-16 max-w-4xl sm:mt-24 lg:max-w-[1120px]" data-testid="hero-demo">
      <div className="pointer-events-none absolute -inset-x-16 -inset-y-10 sm:-inset-x-24 sm:-inset-y-12" data-testid="demo-dither" aria-hidden>
        <LivingDitherField shape="halo" pixel={4} intensity={1.2} className="opacity-75" />
      </div>
      <div className="relative flex flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-[0_40px_120px_-30px_rgba(74,222,128,0.25)] lg:h-[520px]">
        <div className="flex flex-none items-center justify-between border-b border-border px-4 py-2">
          <div className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-muted" /><span className="h-2.5 w-2.5 rounded-full bg-muted" /><span className="h-2.5 w-2.5 rounded-full bg-muted" />
          </div>
          <div className="rounded-md bg-secondary px-3 py-0.5 font-mono text-[11px] text-muted-foreground">x.com/you/following</div>
          <span className="font-mono text-[10px] text-keep">click around</span>
        </div>

        <div className="grid min-h-0 flex-1 lg:grid-rows-1 lg:grid-cols-[minmax(0,1fr)_350px]">
          <div className="flex min-h-0 min-w-0 flex-col lg:border-r lg:border-border">
            <div className="flex flex-none items-center gap-2.5 px-4 pt-3">
              <XMark className="h-4 w-4" />
              <div className="min-w-0">
                <div className="text-[13px] font-bold leading-tight">You</div>
                <div className="font-mono text-[10px] text-muted-foreground">@you</div>
              </div>
            </div>
            <div className="mt-2 grid flex-none grid-cols-3 border-b border-border text-center text-[12px]">
              {TABS.map(tab => (
                <div key={tab} className="relative py-2 text-muted-foreground">
                  {tab}
                  {tab === 'Following' && <span className="absolute inset-x-0 bottom-0 mx-auto h-[3px] w-16 rounded-full bg-x-blue" />}
                  {tab === 'Following' && <span className="sr-only"> (current tab)</span>}
                </div>
              ))}
            </div>
            <ul className="min-h-0 flex-1 overflow-hidden">
              {ACCOUNTS.map(account => {
                const choice = choices[account.handle] ?? null;
                const state = effective(account, choice);
                const gone = done.includes(account.handle);
                const active = running === account.handle;
                const mutual = account.verdict === 'mutual';
                return (
                  <li key={account.handle} data-testid={`row-${account.handle}`} className={`relative border-b border-border px-4 py-2 transition-[opacity,transform] duration-500 ${gone ? 'opacity-30' : ''} ${active ? 'bg-cut/5' : ''}`}>
                    {active && <span className="absolute inset-y-0 left-0 w-0.5 bg-cut" />}
                    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                      <Avatar account={account} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 text-[13px] font-bold leading-tight">
                          <span className="truncate">{account.name}</span>
                          {account.verified && <Verified className="h-3.5 w-3.5 shrink-0" />}
                          {account.followsYou && <span className="shrink-0 rounded bg-secondary px-1 font-mono text-[9px] font-normal text-muted-foreground">follows you</span>}
                        </div>
                        <div className="flex min-w-0 items-baseline gap-1.5 text-[11px] text-muted-foreground">
                          <span className="shrink-0 font-mono text-[10px]">@{account.handle}</span>
                          <span aria-hidden className="text-white/20">·</span>
                          <span className="truncate">{account.bio}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5">
                          <span className={`inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-[10px] ${gone ? 'border-border bg-secondary text-muted-foreground' : pillTone(mutual ? 'locked' : choice === 'lock' ? 'locked' : state)}`}>
                            {gone ? 'practice unfollowed' : mutual ? 'mutual · always locked' : choice === 'lock' ? 'locked by you' : account.ai}
                          </span>
                          {!mutual && !gone && (
                            <div className="demo-seg" role="group" aria-label={`Decide @${account.handle}`}>
                              {(['keep', 'cut', 'lock'] as const).map(key => (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => choose(account.handle, key)}
                                  aria-pressed={choice === key}
                                  className={`demo-seg-btn ${choice === key ? (key === 'cut' ? 'is-cut' : 'is-keep') : ''}`}
                                >
                                  {key === 'keep' ? 'Keep' : key === 'cut' ? 'Cut' : 'Lock'}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className={`h-7 shrink-0 rounded-full border px-3 font-mono text-[10px] font-bold leading-[26px] ${gone ? 'border-transparent bg-foreground text-background' : 'border-white/25'}`}>{gone ? 'follow' : 'following'}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <aside className="relative flex min-h-0 flex-col gap-3 overflow-hidden bg-obsidian p-3.5 lg:w-[350px]" aria-label="Bonsai panel">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-11 opacity-20" aria-hidden><LivingDitherField shape="mist" pixel={3} intensity={0.8} /></div>
            <div className="relative flex flex-none items-center gap-2">
              <BonsaiMark className="h-4 w-4" /><span className="text-[13px] font-semibold tight">bonsai</span>
              <span className="ml-auto rounded-full border border-keep/30 bg-keep/10 px-2 py-0.5 font-mono text-[9px] text-keep">practice</span>
            </div>
            <div className="relative flex flex-none items-center gap-2 font-mono text-[10px] text-muted-foreground">
              <span className="text-keep">{kept} kept</span>
              <span aria-hidden className="text-white/20">·</span>
              <span className="text-cut">{queue.length} to trim</span>
              <span aria-hidden className="text-white/20">·</span>
              <span>{done.length} done</span>
            </div>
            <div className="relative flex-none">
              <div className="mb-1 flex items-center justify-between font-mono text-[9px] text-muted-foreground">
                <span>{progress}% sorted</span>
                <span>{ACCOUNTS.length} scanned</span>
              </div>
              <div className="h-[3px] overflow-hidden rounded-full bg-white/10" role="progressbar" aria-label="Profiles sorted" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                <span className="block h-full rounded-full bg-keep transition-[width] duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>
            <div className="relative flex min-h-[34px] flex-none items-center rounded-lg border border-border bg-background px-2.5 py-1.5 font-mono text-[10px] leading-relaxed">
              {running
                ? <span className="text-foreground">@{running} <span className="text-muted-foreground">· practice only</span></span>
                : target
                  ? <span className="text-muted-foreground">next up: <span className="text-foreground">@{target.handle}</span></span>
                  : <span className="text-keep">all clear. your feed is calm.</span>}
            </div>
            <div className="demo-pace relative mt-auto flex-none" role="group" aria-label="Trimming pace">
              {(Object.keys(PACES) as Pace[]).map(id => (
                <button key={id} type="button" onClick={() => { playActionClick(); setPace(id); }} aria-pressed={pace === id} className={`demo-pace-btn ${pace === id ? 'is-on' : ''}`}>
                  {PACES[id].label} · {PACES[id].perDay}/day
                </button>
              ))}
            </div>
            <button type="button" onClick={trim} disabled={Boolean(running)} className="relative inline-flex flex-none items-center justify-center rounded-full bg-keep px-3 py-2 text-[12px] font-semibold text-background transition-[opacity,transform] duration-200 hover:brightness-105 active:scale-[0.99] disabled:opacity-60">
              {queue.length || running ? 'Start trimming' : 'Reset demo'}
            </button>
            <p className="relative flex-none font-mono text-[9.5px] leading-snug text-muted-foreground">
              <span aria-hidden className="text-keep">▪</span> mutuals stay locked. practice runs never touch your real account.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}
