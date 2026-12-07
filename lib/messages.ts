import type { CapturedAccount, Settings, Verdict } from './types';

export type ExtensionMessage =
  | { type: 'state:get' }
  | { type: 'following:open' }
  | { type: 'scan:start'; tabId?: number }
  | { type: 'scan:stop' }
  | { type: 'scan:complete'; staleScrolls?: number }
  | { type: 'accounts:add'; users: CapturedAccount[] }
  | { type: 'account:triage'; handle: string; verdict?: Verdict; whitelisted?: boolean }
  | { type: 'accounts:bulk-triage'; handles: string[]; verdict: Verdict }
  | { type: 'accounts:verdicts'; verdicts: { handle: string; verdict: Verdict; reason: string }[] }
  | { type: 'onboarding:dismiss' }
  | { type: 'trim:consent' }
  | { type: 'settings:update'; settings: Settings }
  | { type: 'autopilot:queue' }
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
