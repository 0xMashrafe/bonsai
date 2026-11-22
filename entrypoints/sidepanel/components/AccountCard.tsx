import { BadgeCheck, Check, Scissors, Shield, ShieldCheck } from 'lucide-react';
import type { Account } from '../../../lib/types';
import { Avatar, Badge, formatCompact } from '../components/ui';

export function AccountCard({ account, selected, onSelect, onVerdict, onWhitelist }: { account: Account; selected: boolean; onSelect: () => void; onVerdict: (verdict: Account['verdict']) => void; onWhitelist: () => void }) {
  return <article className={`account-card ${selected ? 'is-selected' : ''}`} onClick={onSelect} data-handle={account.handle} aria-label={`${account.displayName}, @${account.handle}`}>
    <div className="account-main">
      <Avatar handle={account.handle} name={account.displayName} src={account.avatarUrl} />
      <div className="account-identity"><div className="account-name-row"><a href={`https://x.com/${account.handle}`} target="_blank" rel="noreferrer" onClick={event => event.stopPropagation()}>{account.displayName}</a>{account.isBlueVerified && <BadgeCheck size={14} className="verified" aria-label="Verified" />}{account.whitelisted && <span title="Protected from Autopilot"><ShieldCheck size={14} className="protected" /></span>}</div><span className="account-handle">@{account.handle}</span></div>
      <Badge tone={account.verdict === 'unscored' ? 'neutral' : account.verdict}>{account.whitelisted ? 'Protected' : account.verdict}</Badge>
    </div>
    {account.bio ? <p className="account-bio">{account.bio}</p> : <p className="account-bio is-empty">No bio</p>}
    <div className="account-meta"><span><strong>{formatCompact(account.followersCount)}</strong> followers</span><i /><span><strong>{formatCompact(account.statusesCount)}</strong> posts</span>{account.sources.includes('graphql') && <span className="enriched">Enriched</span>}</div>
    {account.aiReason && <p className="account-reason">{account.aiReason}</p>}
    <div className="account-actions" onClick={event => event.stopPropagation()}>
      <div className="verdict-actions">
        <button className={account.verdict === 'keep' ? 'selected keep' : ''} aria-label={`Keep @${account.handle}`} aria-pressed={account.verdict === 'keep'} onClick={() => onVerdict(account.verdict === 'keep' ? 'unscored' : 'keep')}><Check size={13} />Keep</button>
        <button className={account.verdict === 'cut' ? 'selected cut' : ''} aria-label={`Cut @${account.handle}`} aria-pressed={account.verdict === 'cut'} onClick={() => onVerdict(account.verdict === 'cut' ? 'unscored' : 'cut')}><Scissors size={13} />Cut</button>
      </div>
      <button className={`whitelist-button ${account.whitelisted ? 'selected' : ''}`} aria-label={`${account.whitelisted ? 'Remove protection for' : 'Whitelist'} @${account.handle}`} aria-pressed={account.whitelisted} title={account.whitelisted ? 'Remove whitelist protection (3)' : 'Whitelist account (3)'} onClick={onWhitelist}><Shield size={13} />{account.whitelisted ? 'Protected' : 'Protect'}</button>
    </div>
  </article>;
}
