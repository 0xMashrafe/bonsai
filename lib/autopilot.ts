import { findConfirmationButton, findFollowButton, findToastError, findUnfollowButton, hasMutualIndicator } from './selectors';
import type { Account, AppState } from './types';

export type ProfileActionResult = {
  status: 'dry-run' | 'unfollowed' | 'skipped' | 'verification-failed' | 'toast-error';
  detail: string;
};

export interface ProfileActionInput {
  dryRun: boolean;
  wait: (milliseconds: number) => Promise<void>;
  random: () => number;
  root?: ParentNode;
}

export function queueExecutionAllowed(account: Account, state: AppState): boolean {
  const latest = state.accounts.find(item => item.handle === account.handle.toLowerCase());
  return Boolean(latest && latest.verdict === 'cut' && !latest.whitelisted && latest.followsYou === false);
}

const delay = (random: () => number, min: number, max: number) => Math.round(min + random() * (max - min));
function visible(element: Element | null): boolean {
  return Boolean(element && !(element as HTMLElement).hidden);
}

export async function executeProfileAction({ dryRun, wait, random, root = document }: ProfileActionInput): Promise<ProfileActionResult> {
  const initialToast = findToastError(root);
  if (initialToast) return { status: 'toast-error', detail: initialToast };
  if (hasMutualIndicator(root)) return { status: 'skipped', detail: 'Skipped: X shows that this account follows you.' };
  const unfollow = findUnfollowButton(root);
  if (!unfollow) return { status: 'skipped', detail: 'Skipped: the Following control was not found.' };
  if (dryRun) return { status: 'dry-run', detail: 'Dry Run passed all preflight checks. No button was clicked.' };

  unfollow.click();
  await wait(delay(random, 800, 1800));
  const afterClickToast = findToastError(root);
  if (afterClickToast) return { status: 'toast-error', detail: afterClickToast };
  const confirmation = findConfirmationButton(root);
  if (!confirmation) return { status: 'verification-failed', detail: 'The confirmation dialog did not appear.' };
  confirmation.click();
  await wait(delay(random, 2000, 3500));
  const afterConfirmToast = findToastError(root);
  if (afterConfirmToast) return { status: 'toast-error', detail: afterConfirmToast };
  if (!visible(findFollowButton(root))) {
    return { status: 'verification-failed', detail: 'X did not render the Follow control after the confirmation.' };
  }
  return { status: 'unfollowed', detail: 'Unfollow confirmed by the Follow control in the DOM.' };
}
