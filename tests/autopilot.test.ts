import { beforeEach, describe, expect, it, vi } from 'vitest';
import { executeProfileAction, queueExecutionAllowed } from '../lib/autopilot';
import { Account, DEFAULT_STATE } from './fixtures';

describe('autopilot preflight and DOM actions', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div data-testid="primaryColumn"><button data-testid="123-unfollow" aria-label="Following @builder">Following</button><div data-testid="confirmationSheet" hidden><button data-testid="confirmationSheetConfirm">Unfollow</button></div><div hidden data-testid="123-follow" aria-label="Follow @builder">Follow</div></div><button data-testid="999-unfollow" aria-label="Following @other">Following</button>';
  });

  it('rejects stale queue entries for newly protected accounts before any DOM click', () => {
    const account = { ...Account, status: 'queued' as const, verdict: 'cut' as const };
    expect(queueExecutionAllowed(account, { ...DEFAULT_STATE, accounts: [account] })).toBe(true);
    expect(queueExecutionAllowed(account, { ...DEFAULT_STATE, accounts: [{ ...account, whitelisted: true }] })).toBe(false);
    expect(queueExecutionAllowed(account, { ...DEFAULT_STATE, accounts: [{ ...account, followsYou: true }] })).toBe(false);
    expect(queueExecutionAllowed(account, { ...DEFAULT_STATE, accounts: [{ ...account, status: 'to_review' as const }] })).toBe(false);
  });

  it('does not click anything in Dry Run and requires the unfollow control', async () => {
    const wait = vi.fn().mockResolvedValue(undefined);
    const click = vi.spyOn(HTMLButtonElement.prototype, 'click');
    const result = await executeProfileAction({ dryRun: true, wait, random: () => 0 });
    expect(result.status).toBe('dry-run');
    expect(click).not.toHaveBeenCalled();

    document.querySelector('[data-testid$="-unfollow"]')?.remove();
    expect((await executeProfileAction({ dryRun: false, wait, random: () => 0 })).status).toBe('skipped');
    expect(click).not.toHaveBeenCalled();
  });

  it('skips when a mutual indicator is present', async () => {
    document.querySelector('[data-testid="primaryColumn"]')!.insertAdjacentHTML('beforeend', '<span data-testid="userFollowIndicator">Follows you</span>');
    const click = vi.spyOn(HTMLButtonElement.prototype, 'click');
    expect((await executeProfileAction({ dryRun: false, wait: vi.fn(), random: () => 0 })).status).toBe('skipped');
    expect(click).not.toHaveBeenCalled();
  });

  it('clicks unfollow + confirmation and verifies the follow control appears', async () => {
    const wait = vi.fn().mockResolvedValue(undefined);
    document.querySelector('[data-testid$="-unfollow"]')?.addEventListener('click', () => {
      const sheet = document.querySelector<HTMLElement>('[data-testid="confirmationSheet"]');
      if (sheet) sheet.hidden = false;
    });
    document.querySelector('[data-testid="confirmationSheetConfirm"]')?.addEventListener('click', () => {
      document.querySelector('[data-testid="confirmationSheetConfirm"]')?.remove();
      const follow = document.querySelector<HTMLElement>('[data-testid$="-follow"]');
      if (follow) follow.hidden = false;
      document.querySelector('[data-testid$="-unfollow"]')?.remove();
    });
    const result = await executeProfileAction({ dryRun: false, wait, random: () => 0 });
    expect(result.status).toBe('unfollowed');
    expect(document.querySelector('[data-testid="123-unfollow"]')).toBeNull();
  });

  it('fails verification and trips immediately on error toasts', async () => {
    const wait = vi.fn().mockResolvedValue(undefined);
    const failed = await executeProfileAction({ dryRun: false, wait, random: () => 0 });
    expect(failed.status).toBe('verification-failed');
    document.body.innerHTML = '<button data-testid="123-unfollow">Following</button><div data-testid="toast">Something went wrong. Rate limit exceeded.</div>';
    const toasted = await executeProfileAction({ dryRun: false, wait, random: () => 0 });
    expect(toasted).toMatchObject({ status: 'toast-error' });
  });

  it('targets only the requested handle inside the primary profile column', async () => {
    const wait = vi.fn().mockResolvedValue(undefined);
    expect((await executeProfileAction({ handle: 'other', dryRun: true, wait, random: () => 0 })).status).toBe('skipped');
    expect((await executeProfileAction({ handle: 'builder', dryRun: true, wait, random: () => 0 })).status).toBe('dry-run');
  });

  it('fails closed on hidden action and confirmation controls', async () => {
    const wait = vi.fn().mockResolvedValue(undefined);
    const unfollow = document.querySelector<HTMLButtonElement>('[data-testid$="-unfollow"]')!;
    unfollow.hidden = true;
    expect((await executeProfileAction({ dryRun: true, wait, random: () => 0 })).status).toBe('skipped');
    unfollow.hidden = false;
    const click = vi.spyOn(HTMLButtonElement.prototype, 'click');
    const result = await executeProfileAction({ dryRun: false, wait, random: () => 0 });
    expect(result.status).toBe('verification-failed');
    expect(click).toHaveBeenCalledTimes(1);
  });
});
