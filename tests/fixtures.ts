import type { Account as AccountType, AppState } from '../lib/types';

export const Account: AccountType = {
  id: 'builder', handle: 'builder', displayName: 'Builder', bio: 'Shipping small tools.',
  avatarUrl: '', followersCount: 420, followingCount: 130, statusesCount: 982,
  createdAt: '2021-01-01', isBlueVerified: false, followsYou: false,
  sources: ['graphql'], capturedAt: 1, lastSeenAt: 1, status: 'queued', verdict: 'cut',
  aiReason: 'Not aligned with current feed taste', whitelisted: false,
};

export const DEFAULT_STATE: AppState = {
  version: 1, revision: 0, accounts: [],
  settings: {
    simulationMode: false, trimConsentAccepted: false, preset: 'balanced', hourlyCap: 9,
    dailyTarget: 40, activeStart: '09:00', activeEnd: '23:00',
    ai: { provider: 'openrouter', endpoint: 'https://openrouter.ai/api/v1', model: '', apiKey: '', preset: 'ai-research', interests: ['ai-research'], customRules: '' },
  },
  autopilot: { status: 'idle', queue: [], totalQueued: 0, nextActionAt: null, actionTimestamps: [], actionsToday: 0, dailyDate: '', dailyTarget: 40, consecutiveFailures: 0, lockedUntil: null, lockReason: null, managedTabId: null },
  scan: { status: 'idle', tabId: null, lastRunAt: null, enrichmentActive: false, staleScrolls: 0, error: null, sessionId: null, found: 0, newCount: 0, startedAt: null, stopReason: null },
  history: [], activity: [], cleaningLog: {}, totalTrimmed: 0,
  onboarding: { dismissed: false, visitedFollowing: false, scanned: false, curated: false, practiced: false },
};
