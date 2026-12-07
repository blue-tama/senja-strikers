// Senja Strikers — every sound is synthesized with WebAudio, no audio files.
// A kick is a filtered thump, the whistle is two detuned square waves, and
// the crowd is looped filtered noise that swells after a goal.

export function createSoundBank() {
  let ctx = null;
  let master = null;
  let crowdGain = null;
  let crowdSource = null;
  let muted = false;
  let crowdLevel = 0.05;

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.9;
      master.connect(ctx.destination);
      startCrowdBed();
      return true;
    } catch (err) {
      return false;
    }
  }

  // A quiet bed of crowd murmur that runs for the whole match.
  function startCrowdBed() {
    const len = ctx.sampleRate * 2;
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    crowdSource = ctx.createBufferSource();
    crowdSource.buffer = buffer;
    crowdSource.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 480;
    filter.Q.value = 0.6;
    crowdGain = ctx.createGain();
    crowdGain.gain.value = crowdLevel;
    crowdSource.connect(filter);
    filter.connect(crowdGain);
    crowdGain.connect(master);
    crowdSource.start();
  }

  function setCrowdLevel(level, rampSeconds = 0.4) {
    crowdLevel = level;
    if (!ctx || !crowdGain) return;
    crowdGain.gain.cancelScheduledValues(ctx.currentTime);
    crowdGain.gain.linearRampToValueAtTime(level, ctx.currentTime + rampSeconds);
  }

  function thump(power) {
    if (!ensureContext()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(150 + power * 90, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(55, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.5 * (0.4 + power), ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + 0.16);
  }

  function whistle(blasts) {
    if (!ensureContext()) return;
    const notes = blasts === 3 ? [0, 0.18, 0.36] : [0];
    const lengths = blasts === 3 ? [0.14, 0.14, 0.5] : [0.6];
    notes.forEach((delay, i) => {
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc2.type = 'square';
      osc.frequency.value = 2350;
      osc2.frequency.value = 2480;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(0.12, t + 0.02);
      gain.gain.setValueAtTime(0.12, t + lengths[i] - 0.05);
      gain.gain.linearRampToValueAtTime(0.0001, t + lengths[i]);
      osc.connect(gain);
      osc2.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc2.start(t);
      osc.stop(t + lengths[i] + 0.02);
      osc2.stop(t + lengths[i] + 0.02);
    });
  }

  function cheer() {
    if (!ensureContext()) return;
    setCrowdLevel(0.5, 0.15);
    setTimeout(() => setCrowdLevel(0.05, 2.2), 1800);
  }

  function groan() {
    if (!ensureContext()) return;
    setCrowdLevel(0.16, 0.2);
    setTimeout(() => setCrowdLevel(0.05, 1.4), 900);
  }

  // A short UI blip for menu taps and button clicks.
  function blip() {
    if (!ensureContext()) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.07);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.09);
    osc.connect(gain);
    gain.connect(master);
    osc.start();
    osc.stop(ctx.currentTime + 0.1);
  }

  return {
    unlock() { ensureContext(); },
    kick(power) { thump(Math.min(1, Math.max(0, power))); },
    pass() { thump(0.35); },
    whistle(blasts) { whistle(blasts); },
    cheer() { cheer(); },
    groan() { groan(); },
    blip() { blip(); },
    setMuted(value) {
      muted = value;
      if (master && ctx) master.gain.value = muted ? 0 : 0.9;
    },
    isMuted() { return muted; },
  };
}
