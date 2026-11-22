import type { Dispatch, SetStateAction } from 'react';
import type { ExtensionMessage } from '../../lib/messages';
import type { AppState, ExtensionTab } from '../../lib/types';

export interface ViewProps {
  state: AppState;
  send: (message: ExtensionMessage) => Promise<AppState | undefined>;
  setTab: Dispatch<SetStateAction<ExtensionTab>>;
  notify: (message: string, tone?: 'success' | 'warning' | 'neutral') => void;
  busy: boolean;
  isDemo: boolean;
  embedded?: boolean;
}
