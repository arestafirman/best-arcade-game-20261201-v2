// Sound, synthesised live with WebAudio oscillators — no audio files, no network.
// The context is created on the first user gesture; every call is guarded, so a
// browser without audio (or a screenshot run) simply stays silent.

export function createAudio() {
  let ctx = null;
  let master = null;

  function ensure() {
    try {
      if (!ctx) {
        const AC = window.AudioContext ?? window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.16;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    } catch {
      return false;
    }
  }

  /** One oscillator note: frequency, seconds, wave shape, and an optional slide. */
  function note(freq, dur, type = 'sine', slideTo = 0, delay = 0) {
    if (!ensure()) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo > 0) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(1, t0 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.05);
    } catch {
      // Audio is decoration: never let it break the game.
    }
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() {
      ensure();
    },
    /** Bowl leaves the chef's hand: a quick rising whoosh. */
    throw() {
      note(300, 0.16, 'triangle', 720);
    },
    /** A bowl lands on the right order: a bright two-note ding. */
    serve() {
      note(660, 0.12, 'sine');
      note(990, 0.18, 'sine', 0, 0.09);
    },
    /** Wrong ramen or a broken bowl: a low buzz. */
    wrong() {
      note(160, 0.28, 'sawtooth', 90);
    },
    /** A bowl breaks on the floor: a short noise-like thud. */
    break() {
      note(120, 0.2, 'square', 60);
    },
    /** Combo milestone: a rising arpeggio. */
    combo(mult) {
      const base = 520 + mult * 60;
      note(base, 0.1, 'triangle');
      note(base * 1.25, 0.1, 'triangle', 0, 0.08);
      note(base * 1.5, 0.16, 'triangle', 0, 0.16);
    },
    /** Power-up collected: a sparkle. */
    power() {
      note(880, 0.1, 'sine', 1320);
      note(1320, 0.14, 'sine', 0, 0.07);
    },
    /** Night cleared: a short fanfare. */
    night() {
      const seq = [523, 659, 784, 1047];
      seq.forEach((f, i) => note(f, 0.16, 'triangle', 0, i * 0.11));
    },
    /** Game over: three descending notes. */
    over() {
      const seq = [392, 330, 262];
      seq.forEach((f, i) => note(f, 0.3, 'sine', 0, i * 0.2));
    },
    /** Victory: the full seven-night fanfare. */
    victory() {
      const seq = [523, 659, 784, 1047, 784, 1047, 1319];
      seq.forEach((f, i) => note(f, 0.18, 'triangle', 0, i * 0.12));
    },
  };
}
