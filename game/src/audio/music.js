// A looping hoedown played by a little WebAudio band: a plucked banjo-ish lead, an oom-pah bass
// and a brushed snare. It ambles while Tom sneaks, speeds up and adds drums when the farmer
// chases, and drops to a hush while Tom hides. Notes are scheduled a beat ahead of time.

const LEAD = [
  67, 71, 74, 71, 72, 71, 69, 67, 64, 67, 69, 71, 69, 67, 64, 62,
  67, 71, 74, 76, 74, 71, 69, 71, 72, 71, 69, 67, 69, 66, 67, 0,
];
const BASS = [43, 50, 43, 50, 48, 55, 48, 55, 43, 50, 43, 50, 50, 57, 43, 50];

const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export function createMusic(sfx) {
  let timer = null;
  let nextTime = 0;
  let stepIndex = 0;
  let intensity = 0;
  let hush = false;
  let bus = null;

  function pluck(ctx, freq, at, duration, volume, type = 'triangle') {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(at);
    osc.stop(at + duration + 0.05);
  }

  function hat(ctx, at, volume) {
    const len = Math.floor(ctx.sampleRate * 0.05);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 5000;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(at);
  }

  function schedule() {
    const ctx = sfx.context;
    if (!ctx || ctx.state !== 'running' || sfx.isMuted()) {
      if (ctx) nextTime = ctx.currentTime + 0.05;
      return;
    }
    if (!bus) {
      bus = ctx.createGain();
      bus.gain.value = 0.5;
      bus.connect(sfx.output);
    }
    bus.gain.setTargetAtTime(hush ? 0.15 : 0.5, ctx.currentTime, 0.3);
    const tempo = 104 + intensity * 44;
    const sixteenth = 60 / tempo / 2;
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.2) {
      const i = stepIndex % LEAD.length;
      const note = LEAD[i];
      if (note && (i % 2 === 0 || intensity > 0.3)) pluck(ctx, midi(note + 12), nextTime, 0.22, 0.07, 'triangle');
      if (note && i % 2 === 0) pluck(ctx, midi(note), nextTime, 0.18, 0.04, 'square');
      if (i % 2 === 0) pluck(ctx, midi(BASS[(i / 2) % BASS.length]), nextTime, 0.3, 0.12, 'sine');
      if (intensity > 0.3) hat(ctx, nextTime, i % 4 === 2 ? 0.12 : 0.05);
      else if (i % 4 === 2) hat(ctx, nextTime, 0.04);
      nextTime += sixteenth;
      stepIndex += 1;
    }
  }

  return {
    start() {
      if (timer === null) timer = window.setInterval(schedule, 40);
    },
    stop() {
      if (timer !== null) window.clearInterval(timer);
      timer = null;
    },
    /** 0 = sneaking, 1 = full chase. */
    setIntensity(value) {
      intensity += (value - intensity) * 0.08;
    },
    setHush(value) {
      hush = value;
    },
  };
}
