import { beforeEach, describe, expect, it, vi } from 'vitest';

const store: Record<string, unknown> = {};

beforeEach(() => {
  for (const key of Object.keys(store)) delete store[key];
  vi.stubGlobal('chrome', {
    storage: {
      local: {
        get: async (key: string) => ({ [key]: store[key] }),
        set: async (value: Record<string, unknown>) => { Object.assign(store, value); },
      },
    },
  });
});

describe('sound preference', () => {
  it('persists the mute switch and never throws when audio is unavailable', async () => {
    vi.resetModules();
    const sound = await import('../lib/sound');
    expect(await sound.loadSoundPreference()).toBe(false);
    await sound.setSoundMuted(true);
    expect(store['bonsai-sound-muted']).toBe(true);
    expect(sound.isSoundMuted()).toBe(true);
    await sound.setSoundMuted(false);
    expect(store['bonsai-sound-muted']).toBe(false);
    expect(() => sound.playActionClick()).not.toThrow();
  });
});
