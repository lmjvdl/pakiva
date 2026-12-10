import { afterEach, describe, expect, it, vi } from "vitest";

import { playEventSound } from "./sound";

function stubAudioContext() {
  const oscillators: { type: string; frequency: { value: number }; connect: ReturnType<typeof vi.fn>; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = [];
  class FakeOscillator {
    type = "";
    frequency = { value: 0 };
    connect = vi.fn(() => ({ connect: vi.fn() }));
    start = vi.fn();
    stop = vi.fn();
    constructor() {
      oscillators.push(this as never);
    }
  }
  class FakeGain {
    gain = { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() };
    connect = vi.fn(() => this);
  }
  class FakeAudioContext {
    currentTime = 0;
    destination = {};
    createOscillator() {
      return new FakeOscillator();
    }
    createGain() {
      return new FakeGain();
    }
  }
  (window as unknown as { AudioContext: typeof FakeAudioContext }).AudioContext = FakeAudioContext;
  return oscillators;
}

describe("playEventSound", () => {
  afterEach(() => {
    delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    vi.restoreAllMocks();
  });

  it("starts one oscillator per tone in the pattern", () => {
    const oscillators = stubAudioContext();
    playEventSound("question");
    expect(oscillators).toHaveLength(3);
    expect(oscillators.every((o) => o.start.mock.calls.length === 1)).toBe(true);
  });

  it("never throws when the Web Audio API is unavailable", () => {
    delete (window as unknown as { AudioContext?: unknown }).AudioContext;
    expect(() => playEventSound("order")).not.toThrow();
  });
});
