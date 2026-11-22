export const X_SELECTORS = {
  userCell: '[data-testid="UserCell"]',
  followIndicator: '[data-testid="userFollowIndicator"]',
  unfollowButton: '[data-testid$="-unfollow"], [data-testid="unfollow"], button[aria-label^="Following @"]',
  confirmButton: '[data-testid="confirmationSheetConfirm"], [role="alertdialog"] button[data-testid*="confirm" i]',
  followButton: '[data-testid$="-follow"]:not([data-testid$="-unfollow"]), [data-testid="follow"], button[aria-label^="Follow @"]',
  toast: '[data-testid="toast"], [role="alert"][data-testid*="error" i]',
} as const;

export function findUnfollowButton(root: ParentNode): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>(X_SELECTORS.unfollowButton);
}
export function findConfirmationButton(root: ParentNode): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>(X_SELECTORS.confirmButton);
}
export function findFollowButton(root: ParentNode): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>(X_SELECTORS.followButton);
}
export function hasMutualIndicator(root: ParentNode): boolean {
  return Boolean(root.querySelector(X_SELECTORS.followIndicator));
}
export function findToastError(root: ParentNode): string | null {
  const element = root.querySelector<HTMLElement>(X_SELECTORS.toast);
  const text = element?.textContent?.trim();
  return element && text ? text : element ? 'X displayed an error notification.' : null;
}
