const STORAGE_KEY = 'bonsai-sound-muted';
let audio: AudioContext | null = null;
let muted = false;

function storage(): chrome.storage.StorageArea | null {
  try { return globalThis.chrome?.storage?.local ?? null; } catch { return null; }
}

export async function loadSoundPreference(): Promise<boolean> {
  try {
    const area = storage();
    if (area) {
      const result = await area.get(STORAGE_KEY);
      muted = result[STORAGE_KEY] === true;
    } else if (typeof window !== 'undefined' && window.localStorage) {
      muted = window.localStorage.getItem(STORAGE_KEY) === 'true';
    }
  } catch { /* Sound is optional. */ }
  return muted;
}

export function isSoundMuted(): boolean {
  return muted;
}

export async function setSoundMuted(next: boolean): Promise<void> {
  muted = next;
  try {
    const area = storage();
    if (area) await area.set({ [STORAGE_KEY]: next });
    else if (typeof window !== 'undefined' && window.localStorage) window.localStorage.setItem(STORAGE_KEY, String(next));
  } catch { /* Sound is optional. */ }
}

/** A soft tick for presses. Starts audio only on a real user gesture and never throws. */
export function playActionClick(): void {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return;
    audio ??= new AudioCtor();
    if (audio.state === 'suspended') void audio.resume().catch(() => undefined);
    const now = audio.currentTime;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = 'triangle';
    oscillator.frequency.setValueAtTime(1400, now);
    oscillator.frequency.exponentialRampToValueAtTime(620, now + 0.05);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.05, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.08);
  } catch { /* Sound is optional. */ }
}
