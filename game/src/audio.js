// Synthesised match audio: whistle, kicks, posts and a crowd that follows the play.
export function makeAudio() {
  let ctx = null;
  let crowdGain = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch { return false; }
    // A looped wash of filtered noise stands in for the crowd.
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer; src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass'; filter.frequency.value = 900; filter.Q.value = 0.6;
    crowdGain = ctx.createGain(); crowdGain.gain.value = 0.015;
    src.connect(filter); filter.connect(crowdGain); crowdGain.connect(ctx.destination);
    src.start();
    return true;
  }

  function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(g); g.connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  }

  function noiseBurst(dur, freq, gain) {
    if (!ctx || muted) return;
    const t = ctx.currentTime;
    const len = Math.floor(ctx.sampleRate * dur);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource(); src.buffer = buffer;
    const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'; filter.frequency.value = freq; filter.Q.value = 1.2;
    const g = ctx.createGain(); g.gain.value = gain;
    src.connect(filter); filter.connect(g); g.connect(ctx.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; if (crowdGain) crowdGain.gain.value = muted ? 0 : 0.015; return muted; },
    get muted() { return muted; },
    setExcitement(v) {
      if (!ctx || !crowdGain || muted) return;
      crowdGain.gain.setTargetAtTime(0.015 + v * 0.09, ctx.currentTime, 0.25);
    },
    play(event) {
      if (!ctx || muted) return;
      if (event.type === 'kick') { tone(120 + event.power * 60, 0.09, 'sine', 0.10 + event.power * 0.10, 55); noiseBurst(0.05, 500, 0.05); }
      else if (event.type === 'whistle') { tone(2350, event.long ? 0.7 : 0.22, 'square', 0.05); noiseBurst(event.long ? 0.7 : 0.22, 2400, 0.04); }
      else if (event.type === 'post') { tone(840, 0.5, 'triangle', 0.16, 620); tone(1680, 0.3, 'sine', 0.06); }
      else if (event.type === 'save') { noiseBurst(0.12, 700, 0.12); tone(200, 0.12, 'sine', 0.08, 90); }
      else if (event.type === 'tackle') { noiseBurst(0.08, 400, 0.09); }
      else if (event.type === 'foul') { tone(2350, 0.35, 'square', 0.05); }
      else if (event.type === 'goal') {
        noiseBurst(1.6, 1100, 0.22);
        [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.5, 'triangle', 0.10), i * 110));
        tone(2350, 0.4, 'square', 0.04);
      } else if (event.type === 'fulltime') {
        tone(2350, 0.9, 'square', 0.05);
        [392, 523, 659].forEach((f, i) => setTimeout(() => tone(f, 0.6, 'triangle', 0.09), 300 + i * 160));
      }
    },
  };
}
