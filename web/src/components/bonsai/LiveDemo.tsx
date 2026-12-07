import { useEffect, useRef, useState } from 'react';
import { Lock, Play, ShieldCheck } from 'lucide-react';
import { playActionClick } from '../../../../lib/sound';
import { LivingDitherField } from './living';
import { BonsaiMark, Verified, XMark } from './marks';

type Verdict = 'keep' | 'cut' | 'unsure' | 'mutual';
type Choice = 'keep' | 'unfollow' | 'protect' | null;
type Account = { name: string; handle: string; bio: string; verified?: boolean; followsYou?: boolean; verdict: Verdict; tag: string; hue: number };

const ACCOUNTS: Account[] = [
  { name: 'Nous Research', handle: 'NousResearch', bio: 'Open-source AI research lab', verified: true, verdict: 'keep', tag: 'Keep · real AI lab', hue: 0 },
  { name: 'Tibo', handle: 'thsottiaux', bio: 'Building core products at OpenAI', verified: true, verdict: 'keep', tag: 'Keep · ships real tools', hue: 200 },
  { name: 'AI Thread Daily', handle: 'ai_thread_daily', bio: '10 AI tools that will replace you, a thread', verdict: 'cut', tag: 'Cut · hype threads', hue: 30 },
  { name: 'crypto gains', handle: 'crypto_f4f_99', bio: 'Follow back fast · 10k following', verdict: 'cut', tag: 'Cut · follow for follow', hue: 50 },
  { name: 'quiet dev', handle: 'quiet_dev', bio: 'compiling...', verdict: 'unsure', tag: 'Unsure · check manually', hue: 260 },
  { name: 'sam', handle: 'close_fren', bio: 'coffee, bikes, bad jokes', followsYou: true, verdict: 'mutual', tag: 'Mutual · always protected', hue: 140 },
];

const PACES = { safe: { label: 'Safe', perDay: 40 }, gentle: { label: 'Extra Gentle', perDay: 25 } } as const;
type Pace = keyof typeof PACES;

const STEPS = ['picking next account', 'waiting like a human', 'opening profile', 'practice unfollow (nothing real)'];

function Avatar({ account }: { account: Account }) {
  return (
    <div className="grid h-10 w-10 shrink-0 place-items-center rounded-full font-mono text-sm font-bold text-background" style={{ background: account.hue === 0 ? '#FAFAFA' : `hsl(${account.hue} 30% 72%)` }} aria-hidden>
      {account.handle.charAt(0).toUpperCase()}
    </div>
  );
}

function tagColor(verdict: Verdict, choice: Choice) {
  const effective = choice === 'keep' || choice === 'protect' ? 'keep' : choice === 'unfollow' ? 'cut' : verdict;
  if (effective === 'keep' || effective === 'mutual') return 'text-keep border-keep/30 bg-keep/10';
  if (effective === 'cut') return 'text-cut border-cut/30 bg-cut/10';
  return 'text-muted-foreground border-border bg-secondary';
}

export function LiveDemo() {
  const [choices, setChoices] = useState<Record<string, Choice>>(() => Object.fromEntries(ACCOUNTS.map(account => [account.handle, account.verdict === 'keep' ? 'keep' : account.verdict === 'cut' ? 'unfollow' : null])));
  const [pace, setPace] = useState<Pace>('safe');
  const [run, setRun] = useState<{ handle: string; step: number } | null>(null);
  const [done, setDone] = useState<string[]>([]);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const isCut = (account: Account) => account.verdict !== 'mutual' && (choices[account.handle] === 'unfollow' || (choices[account.handle] == null && account.verdict === 'cut'));
  const queue = ACCOUNTS.filter(account => isCut(account) && !done.includes(account.handle));
  const kept = ACCOUNTS.filter(account => !isCut(account)).length;

  const choose = (handle: string, choice: Choice) => {
    playActionClick();
    setChoices(previous => ({ ...previous, [handle]: previous[handle] === choice ? null : choice }));
  };

  const practice = () => {
    playActionClick();
    if (run) return;
    const next = queue[0];
    if (!next) { setDone([]); return; }
    const gap = pace === 'safe' ? 900 : 1300;
    STEPS.forEach((_, index) => timers.current.push(window.setTimeout(() => setRun({ handle: next.handle, step: index }), index * gap)));
    timers.current.push(window.setTimeout(() => { setDone(previous => [...previous, next.handle]); setRun(null); }, STEPS.length * gap));
  };

  const perHour = pace === 'safe' ? '8 to 10' : '5 to 6';

  return (
    <div className="relative mx-auto mt-16 max-w-6xl">
      <div className="pointer-events-none absolute -inset-10 sm:-inset-x-28 sm:-inset-y-24">
        <LivingDitherField shape="halo" pixel={4} intensity={1.35} className="opacity-85" />
      </div>
      <div className="relative overflow-hidden rounded-2xl border border-border bg-background shadow-[0_40px_120px_-30px_rgba(74,222,128,0.25)]">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <div className="flex gap-1.5" aria-hidden>
            <span className="h-2.5 w-2.5 rounded-full bg-muted" /><span className="h-2.5 w-2.5 rounded-full bg-muted" /><span className="h-2.5 w-2.5 rounded-full bg-muted" />
          </div>
          <div className="rounded-md bg-secondary px-3 py-1 font-mono text-xs text-muted-foreground">x.com/you/following</div>
          <span className="font-mono text-[11px] text-keep">a live demo. click around.</span>
        </div>

        <div className="grid lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 border-border lg:border-r">
            <div className="flex items-center gap-3 px-4 pt-3">
              <XMark className="h-5 w-5" />
              <div className="min-w-0">
                <div className="text-base font-bold leading-tight">You</div>
                <div className="font-mono text-xs text-muted-foreground">@you</div>
              </div>
            </div>
            <div className="mt-2 grid grid-cols-3 border-b border-border text-center text-sm">
              <div className="py-3 text-muted-foreground">Verified Followers</div>
              <div className="py-3 text-muted-foreground">Followers</div>
              <div className="relative py-3 font-bold">Following<span className="absolute bottom-0 left-1/2 h-1 w-16 -translate-x-1/2 rounded-full bg-x-blue" /></div>
            </div>
            <ul>
              {ACCOUNTS.map(account => {
                const gone = done.includes(account.handle);
                const active = run?.handle === account.handle;
                const choice = choices[account.handle] ?? null;
                return (
                  <li key={account.handle} data-testid={`row-${account.handle}`} className={`relative border-b border-border px-4 py-3 transition-all duration-500 ${gone ? 'opacity-35' : ''} ${active ? 'bg-cut/5' : 'hover:bg-white/[0.03]'}`}>
                    {active && <span className="absolute inset-y-0 left-0 w-0.5 bg-cut" />}
                    <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] gap-3">
                      <Avatar account={account} />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1 truncate font-bold">{account.name}{account.verified && <Verified />}</div>
                        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
                          <span className="truncate">@{account.handle}</span>
                          {account.followsYou && <span className="shrink-0 rounded bg-secondary px-1 text-[11px]">Follows you</span>}
                        </div>
                        <p className="mt-1 text-sm">{account.bio}</p>
                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] ${tagColor(account.verdict, choice)}`}>
                            {account.verdict === 'mutual' ? <Lock className="h-3 w-3" /> : <BonsaiMark className="h-3 w-3" />}
                            {gone ? 'practice unfollowed' : account.tag}
                          </span>
                          {account.verdict !== 'mutual' && !gone && (
                            <div className="demo-seg" role="group" aria-label={`Decide @${account.handle}`}>
                              {(['keep', 'unfollow', 'protect'] as const).map(key => (
                                <button
                                  key={key}
                                  type="button"
                                  onClick={() => choose(account.handle, key)}
                                  aria-pressed={choice === key}
                                  className={`demo-seg-btn ${choice === key ? key === 'unfollow' ? 'is-cut' : 'is-keep' : ''}`}
                                >
                                  {key === 'unfollow' ? 'Unfollow' : key === 'protect' ? 'Protect' : 'Keep'}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                      <span className={`h-8 shrink-0 rounded-full border px-4 text-sm font-bold leading-8 ${gone ? 'border-transparent bg-foreground text-background' : 'border-white/25'}`}>{gone ? 'Follow' : 'Following'}</span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <aside className="flex flex-col gap-4 bg-obsidian p-4" aria-label="Bonsai panel">
            <div className="flex items-center gap-2"><BonsaiMark className="h-5 w-5" /><span className="font-semibold">bonsai</span><span className="ml-auto rounded-full border border-keep/30 px-2 py-0.5 font-mono text-[10px] text-keep">practice mode</span></div>
            <div className="grid grid-cols-3 gap-2 text-center">
              {([['kept', kept, 'text-keep'], ['to trim', queue.length, 'text-cut'], ['done', done.length, 'text-foreground']] as const).map(([label, value, color]) => (
                <div key={label} className="rounded-lg border border-border bg-background py-2">
                  <div className={`font-mono text-xl ${color}`}>{value}</div>
                  <div className="text-[11px] text-muted-foreground">{label}</div>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-2 text-xs text-muted-foreground">pace</div>
              <div className="demo-pace" role="group" aria-label="Trimming pace">
                {(Object.keys(PACES) as Pace[]).map(id => (
                  <button key={id} type="button" onClick={() => { playActionClick(); setPace(id); }} aria-pressed={pace === id} className={`demo-pace-btn ${pace === id ? 'is-on' : ''}`}>
                    {PACES[id].label}: ~{PACES[id].perDay}/day
                  </button>
                ))}
              </div>
              <p className="mt-2 text-xs text-muted-foreground">about {perHour} an hour, with random breaks.</p>
            </div>
            <div className="flex-1 rounded-lg border border-border bg-background p-3 font-mono text-[11px]">
              {run ? (
                <ol className="space-y-1">
                  <li className="text-foreground">@{run.handle}</li>
                  {STEPS.map((step, index) => (
                    <li key={step} className={index < run.step ? 'text-keep' : index === run.step ? 'text-foreground' : 'text-muted-foreground/50'}>
                      {index < run.step ? '■' : index === run.step ? '▸' : '□'} {step}
                    </li>
                  ))}
                </ol>
              ) : <span className="text-muted-foreground">{queue.length ? `next up: @${queue[0]?.handle}` : 'all clear. your feed is calm.'}</span>}
            </div>
            <div className="rounded-lg border border-border bg-background p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">guardrails</div>
              <ul className="mt-2 space-y-1.5 text-[11px] text-muted-foreground">
                <li className="flex items-center gap-2"><Lock className="h-3 w-3 text-keep" />mutuals stay locked</li>
                <li className="flex items-center gap-2"><ShieldCheck className="h-3 w-3 text-keep" />random breaks between actions</li>
                <li className="flex items-center gap-2"><Lock className="h-3 w-3 text-keep" />24 hour pause if X slows down</li>
              </ul>
            </div>
            <button type="button" onClick={practice} disabled={Boolean(run)} className="inline-flex items-center justify-center gap-2 rounded-full bg-keep px-4 py-2.5 text-sm font-semibold text-background transition-opacity disabled:opacity-60">
              <Play className="h-4 w-4" />
              {queue.length || run ? 'Test Practice Run' : 'Reset demo'}
            </button>
            <p className="mt-auto flex items-start gap-2 text-xs text-muted-foreground"><ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-keep" />people who follow you back are locked safe. practice runs never touch your real account.</p>
          </aside>
        </div>
      </div>
    </div>
  );
}
