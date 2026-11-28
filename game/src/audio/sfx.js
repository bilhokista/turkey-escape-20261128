// Every sound effect, synthesised live with WebAudio (no sound files): Tom's gobble and flaps,
// footsteps, the farmer's alert sting, the knife's scrape and whoosh, the oven's roar, rolling
// thunks, hen squawks, a slide-whistle faceplant, and the sad trombone or victory fanfare at the end.

export function createSfx() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let muted = false;

  /** Start (or resume) audio: browsers allow it only after a key press or click. */
  function unlock() {
    if (!ctx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.55;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp);
      comp.connect(ctx.destination);
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noiseBuffer.getChannelData(0);
      let seed = 1;
      for (let i = 0; i < data.length; i += 1) {
        seed = (seed * 16807) % 2147483647;
        data[i] = (seed / 2147483647) * 2 - 1;
      }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, ctx.currentTime, 0.05);
  }

  function ready() {
    return ctx && ctx.state === 'running' && !muted;
  }

  /** A shaped oscillator note. */
  function tone(type, freq, start, duration, volume, endFreq = null, destination = master) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.02, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    osc.connect(gain);
    gain.connect(destination);
    osc.start(start);
    osc.stop(start + duration + 0.05);
    return osc;
  }

  /** A burst of filtered noise. */
  function noise(start, duration, volume, filterType, freq, endFreq = null, q = 1) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, start);
    if (endFreq) filter.frequency.exponentialRampToValueAtTime(endFreq, start + duration);
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.03, duration / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(start, Math.random() * 0.5);
    src.stop(start + duration + 0.05);
  }

  const now = () => ctx.currentTime + 0.005;

  const sounds = {
    /** Tom's gobble: a warbling, wobbling nasal burst. */
    gobble(pitch = 1) {
      const t = now();
      for (let i = 0; i < 5; i += 1) {
        const f = (520 + (i % 2) * 140) * pitch;
        tone('sawtooth', f, t + i * 0.055, 0.07, 0.12, f * 0.7);
      }
    },
    step(dashing) {
      noise(now(), 0.05, dashing ? 0.12 : 0.07, 'bandpass', dashing ? 900 : 600, null, 2);
    },
    splash() {
      noise(now(), 0.12, 0.15, 'lowpass', 700, 200, 1);
    },
    jump() {
      tone('square', 300, now(), 0.14, 0.08, 620);
      noise(now(), 0.12, 0.08, 'highpass', 2000, 4000);
    },
    flap() {
      noise(now(), 0.08, 0.06, 'bandpass', 1400, 700, 1.5);
    },
    land() {
      tone('sine', 140, now(), 0.12, 0.2, 60);
    },
    corn(multiplier = 1) {
      const t = now();
      const base = 660 * (1 + (multiplier - 1) * 0.12);
      tone('triangle', base, t, 0.09, 0.15);
      tone('triangle', base * 1.5, t + 0.06, 0.12, 0.13);
    },
    trick() {
      const t = now();
      [784, 988, 1175, 1568].forEach((f, i) => tone('square', f, t + i * 0.05, 0.1, 0.06));
    },
    /** The alert sting when the farmer spots Tom: brass stab plus a timpani hit. */
    spotted() {
      const t = now();
      for (const f of [233, 277, 349]) tone('sawtooth', f, t, 0.5, 0.11, f * 0.98);
      tone('sine', 110, t, 0.5, 0.35, 55);
      noise(t, 0.2, 0.12, 'lowpass', 400);
      sounds.gobble(1.3);
    },
    hurt() {
      const t = now();
      tone('sawtooth', 700, t, 0.25, 0.14, 250);
      noise(t, 0.2, 0.2, 'bandpass', 1500, 400, 2);
      sounds.gobble(1.5);
    },
    grabbed() {
      const t = now();
      tone('square', 180, t, 0.3, 0.15, 90);
      noise(t, 0.15, 0.2, 'lowpass', 800);
      tone('square', 1200, t + 0.25, 0.08, 0.1, 1800);
    },
    knifeWarn() {
      const t = now();
      noise(t, 0.35, 0.09, 'bandpass', 5000, 8000, 8);
      tone('sine', 2400, t, 0.3, 0.03, 3200);
    },
    knifeWhoosh() {
      noise(now(), 0.35, 0.18, 'bandpass', 600, 3000, 3);
    },
    knifeThud() {
      const t = now();
      tone('triangle', 220, t, 0.08, 0.15, 120);
      tone('sine', 1800, t, 0.25, 0.04, 1700);
    },
    ovenWarn() {
      const t = now();
      tone('sawtooth', 55, t, 0.8, 0.08, 80);
      noise(t, 0.8, 0.06, 'lowpass', 300, 900);
    },
    ovenBlast() {
      const t = now();
      noise(t, 1.2, 0.3, 'lowpass', 1600, 300, 0.7);
      tone('sawtooth', 70, t, 1.0, 0.1, 45);
    },
    roll() {
      const t = now();
      for (let i = 0; i < 3; i += 1) tone('sine', 90, t + i * 0.12, 0.1, 0.12, 70);
    },
    squawk() {
      const t = now();
      for (let i = 0; i < 3; i += 1) tone('square', 900 + i * 120, t + i * 0.08, 0.07, 0.07, 1400);
    },
    hide() {
      noise(now(), 0.25, 0.1, 'bandpass', 2500, 1200, 1.2);
    },
    /** A cartoon slide-whistle down and a thump. */
    faceplant() {
      const t = now();
      tone('sine', 1400, t, 0.45, 0.12, 300);
      tone('sine', 90, t + 0.42, 0.2, 0.35, 45);
      noise(t + 0.42, 0.15, 0.15, 'lowpass', 600);
    },
    windup() {
      tone('triangle', 220, now(), 0.45, 0.1, 520);
    },
    stage() {
      const t = now();
      [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, t + i * 0.1, 0.22, 0.12));
    },
    /** Wah, wah, wah, waaah. */
    caught() {
      const t = now();
      const notes = [[311, 0.32], [294, 0.32], [277, 0.32], [262, 1.1]];
      let at = t;
      for (const [f, d] of notes) {
        const osc = tone('sawtooth', f, at, d, 0.14, f * 0.97);
        if (d > 1) {
          const lfo = ctx.createOscillator();
          const depth = ctx.createGain();
          lfo.frequency.value = 6;
          depth.gain.value = 8;
          lfo.connect(depth);
          depth.connect(osc.frequency);
          lfo.start(at);
          lfo.stop(at + d);
        }
        at += d;
      }
    },
    escaped() {
      const t = now();
      const melody = [523, 659, 784, 1047, 784, 1047, 1319];
      melody.forEach((f, i) => tone('square', f, t + i * 0.11, i === melody.length - 1 ? 0.6 : 0.12, 0.08));
      [262, 330, 392].forEach((f) => tone('triangle', f, t + 0.66, 0.9, 0.1));
      sounds.gobble(1.1);
    },
    click() {
      tone('square', 880, now(), 0.05, 0.06);
    },
  };

  /** Play a named sound if audio is running and not muted. */
  function play(name, ...args) {
    if (!ready() || !sounds[name]) return;
    sounds[name](...args);
  }

  return { unlock, play, setMuted, get context() { return ctx; }, get output() { return master; }, isMuted: () => muted };
}
