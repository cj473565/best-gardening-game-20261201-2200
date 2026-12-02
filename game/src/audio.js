// All sound is synthesized with WebAudio: no audio files, no network.
// Each effect is a short oscillator blip or a filtered noise burst, so the
// game stays silent until the first click (browsers require a gesture).

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.12, when = 0, slideTo = null) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol = 0.08, freq = 1200, when = 0) {
    const ac = ensure();
    if (!ac || muted) return;
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = freq;
    const gain = ac.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  return {
    /** Call on the first user gesture so later sounds are allowed. */
    unlock() {
      ensure();
    },
    get muted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    plant() {
      tone(220, 0.12, 'triangle', 0.12, 0, 140);
      noise(0.08, 0.05, 700);
    },
    water() {
      noise(0.28, 0.09, 2400);
      tone(520, 0.18, 'sine', 0.05, 0.02, 260);
    },
    harvest() {
      tone(523, 0.12, 'triangle', 0.12);
      tone(659, 0.12, 'triangle', 0.12, 0.09);
      tone(784, 0.2, 'triangle', 0.12, 0.18);
    },
    coin() {
      tone(988, 0.1, 'sine', 0.1);
      tone(1319, 0.16, 'sine', 0.1, 0.07);
    },
    weed() {
      tone(180, 0.1, 'square', 0.06, 0, 320);
      noise(0.06, 0.05, 900);
    },
    pest() {
      tone(140, 0.16, 'sawtooth', 0.05, 0, 420);
    },
    error() {
      tone(160, 0.14, 'square', 0.07, 0, 110);
    },
    dayEnd() {
      tone(392, 0.14, 'triangle', 0.1);
      tone(523, 0.14, 'triangle', 0.1, 0.12);
      tone(659, 0.24, 'triangle', 0.1, 0.24);
    },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.13));
    },
  };
}
