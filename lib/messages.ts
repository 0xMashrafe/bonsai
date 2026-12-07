import type { CapturedAccount, Settings, Verdict } from './types';

export type ExtensionMessage =
  | { type: 'state:get' }
  | { type: 'following:open' }
  | { type: 'scan:start'; tabId?: number; sessionId?: string; knownHandles?: string[] }
  | { type: 'scan:stop' }
  | { type: 'scan:progress'; sessionId: string; found: number; newCount: number }
  | { type: 'scan:complete'; sessionId: string; found: number; newCount: number; staleScrolls?: number; reason?: 'idle' | 'limit' }
  | { type: 'scan:interrupted'; sessionId: string; reason: 'navigation' | 'closed' | 'left-following' }
  | { type: 'accounts:add'; users: CapturedAccount[] }
  | { type: 'account:triage'; handle: string; verdict?: Verdict; whitelisted?: boolean }
  | { type: 'account:undo-trim'; handle: string }
  | { type: 'accounts:bulk-triage'; handles: string[]; verdict: Verdict }
  | { type: 'accounts:verdicts'; verdicts: { handle: string; verdict: Verdict; reason: string }[] }
  | { type: 'onboarding:dismiss' }
  | { type: 'trim:consent' }
  | { type: 'settings:update'; settings: Settings }
  | { type: 'autopilot:queue'; handles?: string[] }
  | { type: 'accounts:unqueue'; handles: string[] }
  | { type: 'autopilot:start' }
  | { type: 'autopilot:pause' }
  | { type: 'autopilot:override' }
  | { type: 'autopilot:execute'; dryRun: boolean; handle: string }
  | { type: 'backup:replace'; serialized: string };

export interface ExtensionResponse<T = unknown> {
  ok: boolean;
  error?: string;
  value?: T;
}
