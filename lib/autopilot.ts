import { X_SELECTORS, findConfirmationButton, findFollowButton, findToastError, findUnfollowButton, hasMutualIndicator } from './selectors';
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
  handle?: string;
}

export function queueExecutionAllowed(account: Account, state: AppState): boolean {
  const latest = state.accounts.find(item => item.handle === account.handle.toLowerCase());
  return Boolean(latest && latest.status === 'queued' && latest.verdict === 'cut' && !latest.whitelisted && latest.followsYou === false);
}

const delay = (random: () => number, min: number, max: number) => Math.round(min + random() * (max - min));
function isVisible(element: Element | null): boolean {
  if (!element || element.closest('[hidden], [aria-hidden="true"]')) return false;
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (!style) return true;
  return style.display !== 'none' && style.visibility !== 'hidden';
}
function isActionable(element: HTMLButtonElement | null): boolean {
  return Boolean(element && !element.disabled && isVisible(element));
}

export async function executeProfileAction({ dryRun, wait, random, root = document, handle }: ProfileActionInput): Promise<ProfileActionResult> {
  const profileRoot = root.querySelector(X_SELECTORS.primaryColumn) ?? root;
  const initialToast = findToastError(root);
  if (initialToast) return { status: 'toast-error', detail: initialToast };
  if (hasMutualIndicator(profileRoot)) return { status: 'skipped', detail: 'Skipped: this account follows you back.' };
  const unfollow = findUnfollowButton(profileRoot, handle);
  if (!isActionable(unfollow)) return { status: 'skipped', detail: 'Skipped: the Following button for this profile was not visible.' };
  if (dryRun) return { status: 'dry-run', detail: 'Practice run passed all safety checks. No button was clicked.' };

  unfollow!.click();
  await wait(delay(random, 800, 1800));
  const afterClickToast = findToastError(root);
  if (afterClickToast) return { status: 'toast-error', detail: afterClickToast };
  const confirmation = findConfirmationButton(root);
  if (!isActionable(confirmation)) return { status: 'verification-failed', detail: 'The confirmation did not appear.' };
  confirmation!.click();
  await wait(delay(random, 2000, 3500));
  const afterConfirmToast = findToastError(root);
  if (afterConfirmToast) return { status: 'toast-error', detail: afterConfirmToast };
  if (!isVisible(findFollowButton(profileRoot, handle))) {
    return { status: 'verification-failed', detail: 'X did not show the Follow button again after the confirmation.' };
  }
  return { status: 'unfollowed', detail: 'Unfollow confirmed by the Follow button on this profile.' };
}
