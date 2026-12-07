export type DataSource = 'graphql' | 'dom';
export type Verdict = 'unscored' | 'keep' | 'cut' | 'unsure';
export type AccountStatus = 'to_review' | 'queued' | 'done' | 'kept' | 'mutual';
export type TastePreset = 'ai-research' | 'builders' | 'custom';
export type TasteInterest = 'builders' | 'ai-research' | 'design' | 'founders' | 'friends' | 'news';
export type SafetyPreset = 'ultra-safe' | 'balanced' | 'custom';
export type AIProvider = 'openrouter' | 'openai' | 'gemini' | 'ollama';

export interface CapturedAccount {
  handle: string;
  displayName: string;
  bio: string;
  avatarUrl: string;
  followersCount: number;
  followingCount: number;
  statusesCount: number;
  createdAt: string;
  isBlueVerified: boolean;
  followsYou: boolean;
  source: DataSource;
  restId?: string;
}

export interface Account extends Omit<CapturedAccount, 'source'> {
  id: string;
  handle: string;
  sources: DataSource[];
  capturedAt: number;
  lastSeenAt: number;
  status: AccountStatus;
  verdict: Verdict;
  aiReason?: string;
  whitelisted: boolean;
  trimmedAt?: number;
}

export interface AIVerdict {
  handle: string;
  verdict: Exclude<Verdict, 'unscored'>;
  reason: string;
}

export interface VerdictImport {
  verdicts: AIVerdict[];
  errors: string[];
  unknownHandles: string[];
  duplicates: number;
}

export interface AISettings {
  provider: AIProvider;
  endpoint: string;
  model: string;
  apiKey: string;
  preset: TastePreset;
  interests: TasteInterest[];
  customRules: string;
}

export interface Settings {
  simulationMode: boolean;
  trimConsentAccepted: boolean;
  preset: SafetyPreset;
  hourlyCap: number;
  dailyTarget: number;
  activeStart: string;
  activeEnd: string;
  ai: AISettings;
}

export interface ActivityEntry {
  id: string;
  timestamp: number;
  message: string;
  tone: 'neutral' | 'success' | 'warning' | 'danger';
}

export type AutopilotStatus = 'idle' | 'running' | 'paused' | 'locked';

export interface AutopilotState {
  status: AutopilotStatus;
  queue: string[];
  totalQueued: number;
  nextActionAt: number | null;
  actionTimestamps: number[];
  actionsToday: number;
  dailyDate: string;
  dailyTarget: number;
  consecutiveFailures: number;
  lockedUntil: number | null;
  lockReason: string | null;
  managedTabId: number | null;
}

export interface HistoryEntry {
  id: string;
  handle: string;
  displayName: string;
  avatarUrl: string;
  bio: string;
  followersCount: number;
  aiReason?: string;
  action: 'unfollowed' | 'dry-run' | 'skipped';
  timestamp: number;
  dryRun: boolean;
  detail?: string;
  undoneAt?: number;
}

export interface OnboardingState {
  dismissed: boolean;
  visitedFollowing: boolean;
  scanned: boolean;
  curated: boolean;
  practiced: boolean;
}

export type ScanStopReason = 'manual' | 'limit' | 'idle' | 'navigation' | 'trim' | 'complete' | 'closed' | null;

export interface ScanState {
  status: 'idle' | 'scanning' | 'complete' | 'error';
  tabId: number | null;
  lastRunAt: number | null;
  enrichmentActive: boolean;
  staleScrolls: number;
  error: string | null;
  sessionId: string | null;
  found: number;
  newCount: number;
  startedAt: number | null;
  stopReason: ScanStopReason;
}

export interface AppState {
  version: 1;
  revision: number;
  accounts: Account[];
  settings: Settings;
  autopilot: AutopilotState;
  scan: ScanState;
  history: HistoryEntry[];
  activity: ActivityEntry[];
  cleaningLog: Record<string, number>;
  totalTrimmed: number;
  onboarding: OnboardingState;
}

export interface BonsaiBackup {
  app: 'bonsai';
  version: 1;
  exportedAt: string;
  state: AppState;
}

export type ExtensionTab = 'review' | 'queue' | 'done';
