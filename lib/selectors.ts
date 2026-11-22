export const X_SELECTORS = {
  primaryColumn: '[data-testid="primaryColumn"]',
  userCell: '[data-testid="UserCell"]',
  followIndicator: '[data-testid="userFollowIndicator"]',
  unfollowButton: '[data-testid$="-unfollow"], [data-testid="unfollow"], button[aria-label^="Following @"]',
  confirmButton: '[data-testid="confirmationSheetConfirm"], [role="alertdialog"] button[data-testid*="confirm" i]',
  followButton: '[data-testid$="-follow"]:not([data-testid$="-unfollow"]), [data-testid="follow"], button[aria-label^="Follow @"]',
  toast: '[data-testid="toast"], [role="alert"][data-testid*="error" i]',
} as const;

function profileButton(root: ParentNode, selector: string, handle: string | undefined, label: 'Follow' | 'Following'): HTMLButtonElement | null {
  const buttons = [...root.querySelectorAll<HTMLButtonElement>(selector)];
  if (!handle) return buttons[0] ?? null;
  const exactLabel = `${label} @${handle}`.toLowerCase();
  return buttons.find(button => button.getAttribute('aria-label')?.trim().toLowerCase() === exactLabel) ?? null;
}

export function findUnfollowButton(root: ParentNode, handle?: string): HTMLButtonElement | null {
  return profileButton(root, X_SELECTORS.unfollowButton, handle, 'Following');
}
export function findConfirmationButton(root: ParentNode): HTMLButtonElement | null {
  return root.querySelector<HTMLButtonElement>(X_SELECTORS.confirmButton);
}
export function findFollowButton(root: ParentNode, handle?: string): HTMLButtonElement | null {
  return profileButton(root, X_SELECTORS.followButton, handle, 'Follow');
}
export function hasMutualIndicator(root: ParentNode): boolean {
  return Boolean(root.querySelector(X_SELECTORS.followIndicator));
}
export function findToastError(root: ParentNode): string | null {
  const element = root.querySelector<HTMLElement>(X_SELECTORS.toast);
  const text = element?.textContent?.trim();
  return element && text ? text : element ? 'X displayed an error notification.' : null;
}
