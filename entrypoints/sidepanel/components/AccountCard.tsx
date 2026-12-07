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

export function AccountCard({ account, onKeep, onCut, onLock, onRestore }: {
  account: Account;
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
      : account.status === 'done' ? <Badge tone="neutral">Trimmed</Badge>
        : account.status === 'kept' ? <Badge tone="keep">Kept</Badge>
          : null;

  return <article className="trim-card" data-handle={account.handle} aria-label={`${account.displayName}, @${account.handle}`}>
    <div className="trim-card-main">
      <Avatar handle={account.handle} name={account.displayName} src={account.avatarUrl} size={38} />
      <div className="trim-identity">
        <div className="trim-name-row">
          <span className="trim-name">{account.displayName}</span>
          {account.isBlueVerified && <BadgeCheck size={13} className="verified" aria-label="Verified" />}
        </div>
        <span className="trim-handle">@{account.handle}</span>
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
      <button type="button" className="text-button" onClick={onRestore}><Undo2 size={12} />{account.status === 'done' ? 'Undo' : 'Move back to review'}</button>
      {account.status === 'done' && <a className="text-button" href={`https://x.com/${account.handle}`} target="_blank" rel="noreferrer">Open on X <ArrowUpRight size={11} /></a>}
    </div>}
  </article>;
}
