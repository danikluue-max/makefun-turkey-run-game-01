// Rufus Runs — sound, all WebAudio, no files: chirps, dings, a bell and a fanfare.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        context = Ctor ? new Ctor() : null;
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume().catch(() => {});
    return context;
  }

  function tone(freq, seconds, type, volume, when = 0) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const start = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(volume || 0.12, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    unlock() { ensure(); },
    jump() { tone(420, 0.14, 'square', 0.07); tone(660, 0.12, 'square', 0.05, 0.05); },
    slide() { tone(300, 0.12, 'sawtooth', 0.05); },
    dash() { tone(220, 0.18, 'sawtooth', 0.08); tone(440, 0.16, 'sawtooth', 0.06, 0.06); },
    pickup() { tone(880, 0.1, 'sine', 0.1); tone(1318, 0.12, 'sine', 0.08, 0.06); },
    golden() { tone(1046, 0.1, 'sine', 0.1); tone(1318, 0.1, 'sine', 0.1, 0.07); tone(1568, 0.16, 'sine', 0.1, 0.14); },
    hit() { tone(140, 0.25, 'sawtooth', 0.14); tone(90, 0.3, 'square', 0.1, 0.08); },
    bell() { tone(1174, 0.4, 'sine', 0.12); tone(880, 0.5, 'sine', 0.1, 0.25); },
    escape() {
      [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.13));
    },
    caught() {
      [392, 330, 262, 196].forEach((f, i) => tone(f, 0.28, 'triangle', 0.11, i * 0.16));
    },
    click() { tone(700, 0.06, 'sine', 0.08); },
  };
}
