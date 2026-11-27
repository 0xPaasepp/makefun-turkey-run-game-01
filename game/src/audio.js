// Synthesised sound, no audio files: a tiny WebAudio helper. Created lazily on the first
// user gesture (browsers block audio before one); muted with M.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, gain, when = 0, slideTo = 0) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime + when;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  return {
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    gobble() {
      // Three descending gobble blips.
      tone(520, 0.09, 'square', 0.12, 0, 340);
      tone(480, 0.09, 'square', 0.12, 0.11, 300);
      tone(430, 0.14, 'square', 0.12, 0.22, 260);
    },
    jump() {
      tone(300, 0.16, 'sine', 0.1, 0, 620);
    },
    corn() {
      tone(880, 0.08, 'sine', 0.12);
      tone(1318, 0.12, 'sine', 0.1, 0.07);
    },
    feather() {
      tone(660, 0.1, 'triangle', 0.12);
      tone(990, 0.1, 'triangle', 0.12, 0.09);
      tone(1320, 0.18, 'triangle', 0.12, 0.18);
    },
    hit() {
      tone(160, 0.25, 'sawtooth', 0.16, 0, 60);
      tone(90, 0.3, 'square', 0.12, 0.02, 50);
    },
    escape() {
      const notes = [523, 659, 784, 1047, 1319];
      notes.forEach((n, i) => tone(n, 0.22, 'triangle', 0.13, i * 0.12));
    },
    caught() {
      const notes = [392, 330, 262, 196];
      notes.forEach((n, i) => tone(n, 0.3, 'sawtooth', 0.09, i * 0.16));
    },
  };
}
