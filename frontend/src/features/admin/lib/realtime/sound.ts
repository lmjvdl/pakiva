/** Short, distinct Web Audio tones for admin live events, so each event type is recognisable by ear
 * without shipping audio files. Every event key in `apps.common.realtime.EVENT_DEFS` maps to one. */
export type SoundName =
  "order" | "ticket" | "review" | "question" | "comment" | "feedback" | "stock";

const PATTERNS: Record<SoundName, { freqs: number[]; durationMs: number }> = {
  order: { freqs: [880, 1320], durationMs: 110 },
  ticket: { freqs: [660, 660], durationMs: 90 },
  review: { freqs: [740, 988], durationMs: 100 },
  question: { freqs: [523, 659, 784], durationMs: 90 },
  comment: { freqs: [587, 784], durationMs: 100 },
  feedback: { freqs: [440, 554, 659], durationMs: 100 },
  stock: { freqs: [392, 330], durationMs: 130 },
};

let sharedContext: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  sharedContext ??= new Ctor();
  return sharedContext;
}

/** Play the tone pattern for one event type. Fails silently if audio is unavailable or blocked. */
export function playEventSound(name: SoundName): void {
  const context = getContext();
  const pattern = PATTERNS[name];
  if (!context || !pattern) return;
  try {
    let start = context.currentTime;
    for (const frequency of pattern.freqs) {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        start + pattern.durationMs / 1000,
      );
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + pattern.durationMs / 1000 + 0.02);
      start += pattern.durationMs / 1000;
    }
  } catch {
    // Audio is a nicety; a failure here must never break the notification itself.
  }
}
