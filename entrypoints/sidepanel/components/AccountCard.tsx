import { ArrowUpRight, BadgeCheck, Check, Lock, Scissors, ShieldCheck, Undo2 } from 'lucide-react';
import { needsYourEye, primarySignal, SIGNAL_LABELS } from '../../../lib/account-signals';
import type { Account } from '../../../lib/types';
import { Avatar, Badge, SegButton, Segmented, formatCompact } from './ui';

function aiLabel(account: Account): string | null {
  if (!account.aiReason) return null;
  if (account.verdict === 'cut') return `AI: Cut · ${account.aiReason}`;
  if (account.verdict === 'keep') return `AI: Keep · ${account.aiReason}`;
  return null;
}

const DAY = 86_400_000;
const startOfDay = (value: number) => {
  const date = new Date(value);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
};

/** A calm, relative note for a finished trim. */
export function trimmedLabel(trimmedAt?: number, now = Date.now()): string {
  if (!trimmedAt) return 'unfollowed earlier';
  const days = Math.round((startOfDay(now) - startOfDay(trimmedAt)) / DAY);
  if (days <= 0) return 'unfollowed earlier today';
  if (days === 1) return 'unfollowed yesterday';
  if (days < 7) return `unfollowed ${days} days ago`;
  return `unfollowed on ${new Date(trimmedAt).toLocaleDateString('en', { month: 'short', day: 'numeric' })}`;
}

export function AccountCard({ account, isNew = false, onKeep, onCut, onLock, onRestore }: {
  account: Account;
  isNew?: boolean;
  onKeep: () => void;
  onCut: () => void;
  onLock: () => void;
  onRestore: () => void;
}) {
  const suggestion = aiLabel(account);
  const needsEye = needsYourEye(account);
  const inReview = account.status === 'to_review';
  const signal = inReview ? primarySignal(account) : null;
  const protectedAccount = account.whitelisted || account.followsYou;
  const tag = account.followsYou
    ? <Badge tone="keep"><Lock size={10} />Follows you · locked</Badge>
    : account.whitelisted ? <Badge tone="keep"><ShieldCheck size={10} />Locked</Badge>
      : null;

  return <article className={`trim-card ${isNew ? 'is-new' : ''}`} data-handle={account.handle} aria-label={`${account.displayName}, @${account.handle}`}>
    <div className="trim-card-main">
      <Avatar handle={account.handle} name={account.displayName} src={account.avatarUrl} size={38} />
      <div className="trim-identity">
        <div className="trim-name-row">
          <span className="trim-name">{account.displayName}</span>
          {account.isBlueVerified && <BadgeCheck size={13} className="verified" aria-label="Verified" />}
          {isNew && <Badge tone="new">new</Badge>}
        </div>
        <span className="trim-handle">@{account.handle}</span>
        {account.status === 'done' && <span className="trim-done-note">{trimmedLabel(account.trimmedAt)}</span>}
        <p className={`trim-bio ${account.bio ? '' : 'is-empty'}`}>{account.bio || 'No bio'}</p>
        <div className="trim-meta">
          <span><strong>{formatCompact(account.followersCount)}</strong> followers</span>
          <i />
          <span><strong>{formatCompact(account.statusesCount)}</strong> posts</span>
        </div>
        <div className="trim-tags">
          {tag}
          {needsEye && inReview && <Badge tone="unsure">Needs your eye</Badge>}
          {signal && <Badge tone="muted">{SIGNAL_LABELS[signal]}</Badge>}
          {suggestion && <Badge tone={account.verdict === 'cut' ? 'cut' : 'keep'}>{suggestion}</Badge>}
        </div>
      </div>
    </div>

    {inReview && <Segmented className="trim-actions" label={`Decide @${account.handle}`}>
      <SegButton active={account.status === 'kept'} tone="keep" onClick={onKeep} label={`Keep @${account.handle}`}><Check size={12} />Keep</SegButton>
      <SegButton active={account.status === 'queued'} tone="cut" onClick={onCut} label={`Cut @${account.handle}`}><Scissors size={12} />Cut</SegButton>
      <SegButton active={protectedAccount} tone="plain" onClick={onLock} label={`Lock @${account.handle}`}><Lock size={12} />Lock</SegButton>
    </Segmented>}

    {!inReview && <div className="trim-secondary">
      {account.status === 'done'
        ? <button type="button" className="trim-undo-link" onClick={onRestore}><Undo2 size={12} />Undo, follow again</button>
        : <button type="button" className="text-button" onClick={onRestore}><Undo2 size={12} />Move back to review</button>}
      {account.status === 'done' && <a className="text-button" href={`https://x.com/${account.handle}`} target="_blank" rel="noreferrer">Open on X <ArrowUpRight size={11} /></a>}
    </div>}
  </article>;
}
