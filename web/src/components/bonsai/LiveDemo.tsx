import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { playActionClick } from '../../../../lib/sound';
import { LivingDitherField } from './living';
import { BonsaiMark, Verified } from './marks';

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
    <div
      className="grid h-[40px] w-[40px] shrink-0 place-items-center rounded-full text-[15px] font-bold text-[#0B0B0D] lg:h-[46px] lg:w-[46px] lg:text-[17px]"
      style={{ background: account.hue === 0 ? '#E7E9EA' : `hsl(${account.hue} 30% 72%)` }}
      aria-hidden
    >
      {account.name.charAt(0).toUpperCase()}
    </div>
  );
}

function effective(account: Account, choice: Choice): Verdict {
  if (account.verdict === 'mutual') return 'mutual';
  if (choice === 'lock' || choice === 'keep') return 'keep';
  if (choice === 'cut') return 'cut';
  return account.verdict;
}

function pillTone(kind: Verdict) {
  if (kind === 'cut') return 'border-rose-400/20 bg-rose-500/[0.10] text-rose-300';
  if (kind === 'mutual') return 'border-white/[0.08] bg-white/[0.05] text-zinc-400';
  return 'border-emerald-400/20 bg-emerald-500/[0.10] text-emerald-300';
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
  const mutuals = ACCOUNTS.filter(account => account.verdict === 'mutual').length;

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
    <div className="relative mx-auto mt-16 max-w-4xl sm:mt-24 lg:max-w-6xl" data-testid="hero-demo">
      <div className="pointer-events-none absolute -inset-x-16 -inset-y-10 sm:-inset-x-24 sm:-inset-y-12 lg:-inset-x-12 lg:-inset-y-12 xl:-inset-x-20 2xl:-inset-x-24" data-testid="demo-dither" aria-hidden>
        <LivingDitherField shape="halo" pixel={4} intensity={1.2} className="opacity-75" />
      </div>
      <div className="relative flex flex-col overflow-hidden rounded-2xl border border-white/[0.08] bg-black shadow-[0_40px_120px_-30px_rgba(74,222,128,0.25)] lg:h-[640px]">
        <div className="flex flex-none items-center justify-between border-b border-white/[0.08] px-4 py-2">
          <div className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-white/[0.10]" /><span className="h-2.5 w-2.5 rounded-full bg-white/[0.10]" /><span className="h-2.5 w-2.5 rounded-full bg-white/[0.10]" />
          </div>
          <div className="rounded-md bg-white/[0.05] px-3 py-0.5 font-mono text-[11px] text-zinc-400 lg:text-[12px]">x.com/you/following</div>
          <span className="font-mono text-[10px] text-emerald-300/80 lg:text-[11px]">click around</span>
        </div>

        <div className="grid min-h-0 flex-1 lg:grid-rows-1 lg:grid-cols-[minmax(0,1fr)_380px]">
          <div className="flex min-h-0 min-w-0 flex-col lg:border-r lg:border-white/[0.08]">
            <div className="x-ui flex flex-none items-center gap-3 px-4 pb-1 pt-2">
              <ArrowLeft className="h-[18px] w-[18px] shrink-0 text-[#E7E9EA] lg:h-5 lg:w-5" aria-hidden />
              <div className="min-w-0">
                <div className="truncate text-[15px] font-bold leading-tight text-[#E7E9EA] lg:text-[17px]">You</div>
                <div className="truncate text-[12.5px] leading-tight text-[#71767B] lg:text-[14px]">@you</div>
              </div>
            </div>
            <div className="x-ui grid flex-none grid-cols-3 border-b border-white/[0.08] text-[13px] lg:text-[14.5px]">{TABS.map(tab => {
                const active = tab === 'Following';
                return (
                  <div key={tab} className={`relative py-2 text-center lg:py-2.5 ${active ? 'font-bold text-[#E7E9EA]' : 'text-[#71767B]'}`}>
                    {tab}
                    {active && <span aria-hidden className="absolute bottom-0 left-1/2 h-[3.5px] w-20 -translate-x-1/2 rounded-full bg-[#1D9BF0]" />}
                    {active && <span className="sr-only"> (current tab)</span>}
                  </div>
                );
              })}
            </div>
            <ul className="min-h-0 flex-1 overflow-y-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden" data-testid="demo-list">
              {ACCOUNTS.map(account => {
                const choice = choices[account.handle] ?? null;
                const state = effective(account, choice);
                const gone = done.includes(account.handle);
                const active = running === account.handle;
                const mutual = account.verdict === 'mutual';
                return (
                  <li key={account.handle} data-testid={`row-${account.handle}`} className={`relative border-b border-white/[0.08] px-4 py-[4px] transition-[opacity] duration-500 last:border-b-0 lg:px-6 lg:py-[9px] ${gone ? 'opacity-30' : ''} ${active ? 'bg-rose-500/[0.04]' : ''}`}>
                    {active && <span aria-hidden className="absolute inset-y-0 left-0 w-0.5 bg-rose-400/60" />}
                    <div className="x-ui flex items-start gap-3">
                      <Avatar account={account} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <span className="truncate text-[14.5px] font-bold leading-[1.15] text-[#E7E9EA] lg:text-[16.5px]">{account.name}</span>
                              {account.verified && <Verified className="h-[15px] w-[15px] shrink-0 lg:h-[17px] lg:w-[17px]" />}
                            </div>
                            <div className="mt-px flex items-center gap-1.5">
                              <span className="truncate text-[13px] leading-[1.15] text-[#71767B] lg:text-[14.5px]">@{account.handle}</span>
                              {account.followsYou && <span className="shrink-0 rounded-full bg-white/[0.06] px-1.5 py-px text-[10.5px] leading-tight text-zinc-400 lg:px-2 lg:text-[11.5px]">Follows you</span>}
                            </div>
                          </div>
                          <span
                            data-testid={`follow-${account.handle}`}
                            className={`inline-flex h-[32px] shrink-0 items-center justify-center rounded-full border px-4 text-[13px] font-bold leading-none lg:h-[36px] lg:px-[18px] lg:text-[14.5px] ${gone ? 'border-white/[0.10] bg-white/[0.06] text-[#71767B]' : 'border-[#536471] bg-transparent text-[#EFF3F4]'}`}
                          >
                            <span className="leading-none">{gone ? 'Follow' : 'Following'}</span>
                          </span>
                        </div>
                        <p className="mt-0.5 text-[13.5px] leading-[1.35] text-[#D9D9D9] lg:mt-1 lg:text-[15px]">{account.bio}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center rounded-full border px-[7px] py-[1px] text-[10.5px] leading-[1.35] lg:px-2.5 lg:py-[3px] lg:text-[12px] ${gone ? 'border-white/[0.08] bg-white/[0.05] text-zinc-400' : pillTone(mutual ? 'mutual' : choice === 'lock' ? 'mutual' : state)}`}>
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
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <aside className="relative flex min-h-0 flex-col gap-2.5 overflow-hidden bg-obsidian p-3.5 lg:w-[380px] lg:gap-3 lg:p-4" aria-label="Bonsai panel">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-11 opacity-20" aria-hidden><LivingDitherField shape="mist" pixel={3} intensity={0.8} /></div>
            <div className="relative flex flex-none items-center gap-2">
              <BonsaiMark className="h-4 w-4" /><span className="text-[13px] font-semibold tight lg:text-[14px]">bonsai</span>
              <span className="ml-auto rounded-full border border-emerald-400/20 bg-emerald-500/[0.10] px-2 py-0.5 font-mono text-[9px] text-emerald-300">practice</span>
            </div>
            <div className="relative flex flex-none items-center gap-2 font-mono text-[10px] text-zinc-400 lg:text-[11px]">
              <span className="text-emerald-300">{kept} kept</span>
              <span aria-hidden className="text-white/20">·</span>
              <span className="text-rose-300">{queue.length} to trim</span>
              <span aria-hidden className="text-white/20">·</span>
              <span>{done.length} done</span>
            </div>
            <div className="relative flex-none">
              <div className="mb-1 flex items-center justify-between font-mono text-[9px] text-zinc-400 lg:text-[10px]">
                <span>{progress}% sorted</span>
                <span>{ACCOUNTS.length} scanned</span>
              </div>
              <div className="h-[3px] overflow-hidden rounded-full bg-white/[0.08]" role="progressbar" aria-label="Profiles sorted" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress}>
                <span className="block h-full rounded-full bg-emerald-400 transition-[width] duration-500" style={{ width: `${progress}%` }} />
              </div>
            </div>

            <div className="relative flex min-h-0 flex-1 flex-col rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5" data-testid="queue-card">
              <div className="flex flex-none items-center justify-between gap-2">
                <span className="text-[10px] font-semibold uppercase tracking-[0.09em] text-zinc-400 lg:text-[11px]">Next to trim</span>
                <span className="shrink-0 rounded-full border border-white/[0.07] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] leading-tight text-zinc-400">
                  {running ? 'running' : `${queue.length} queued`}
                </span>
              </div>
              <div className="mt-2.5 min-w-0">
                <div className={`truncate text-[13.5px] font-semibold lg:text-[15px] ${target ? 'text-[#E7E9EA]' : 'text-emerald-300'}`}>
                  {target ? `@${target.handle}` : 'Queue empty'}
                </div>
                <div className="mt-1 truncate text-[11.5px] leading-snug text-zinc-400 lg:text-[12.5px]">
                  {target ? target.ai : 'nothing marked cut right now'}
                </div>
                <div className="mt-1 truncate font-mono text-[10px] leading-snug text-zinc-400 lg:text-[11px]">random break · daytime hours only</div>
              </div>
              <div className="mt-auto space-y-1.5 border-t border-white/[0.06] pt-2.5">
                <div className="flex items-center justify-between gap-2 text-[10.5px] leading-tight lg:text-[11.5px]">
                  <span className="truncate text-zinc-400">Mutuals locked</span>
                  <span className="shrink-0 font-mono text-[10px] text-zinc-300 lg:text-[11px]">{mutuals} protected</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-[10.5px] leading-tight lg:text-[11.5px]">
                  <span className="truncate text-zinc-400">Undo history</span>
                  <span className="shrink-0 font-mono text-[10px] text-zinc-300 lg:text-[11px]">every trim reversible</span>
                </div>
              </div>
            </div>

            <div className="relative flex flex-none flex-col gap-2 rounded-xl border border-white/[0.07] bg-white/[0.04] p-2.5" data-testid="panel-dock">
              <div className="demo-pace" role="group" aria-label="Trimming pace">
                {(Object.keys(PACES) as Pace[]).map(id => (
                  <button key={id} type="button" onClick={() => { playActionClick(); setPace(id); }} aria-pressed={pace === id} className={`demo-pace-btn ${pace === id ? 'is-on' : ''}`}>
                    {PACES[id].label} · {PACES[id].perDay}/day
                  </button>
                ))}
              </div>
              <button type="button" onClick={trim} disabled={Boolean(running)} className="inline-flex items-center justify-center rounded-full bg-emerald-400 px-3 py-2 text-[12px] font-semibold leading-none text-[#050507] transition-[opacity,transform] duration-200 hover:brightness-105 active:scale-[0.99] disabled:opacity-60 lg:py-2.5 lg:text-[13px]">
                {queue.length || running ? 'Start trimming' : 'Reset demo'}
              </button>
              <p className="flex items-start gap-1 font-mono text-[9.5px] leading-snug text-zinc-400 lg:text-[10.5px]">
                <span aria-hidden className="text-emerald-400/70">▪</span> mutuals stay locked. practice runs never touch your real account.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
