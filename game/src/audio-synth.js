// Procedural WebAudio sound synthesizer (zero audio files, browser-safe lazy unlock).

export function createAudioSynth() {
  let ctx = null, master = null, ambGain = null, ambFilter = null, noiseBuf = null;
  let muted = false, ambOn = false;

  function ensure() {
    if (muted || typeof window === 'undefined') return null;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) {
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.72;
        master.connect(ctx.destination);
        const len = Math.floor(ctx.sampleRate * 2.2);
        noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
        const d = noiseBuf.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + w * 0.029;
          b1 = 0.985 * b1 + w * 0.032;
          b2 = 0.950 * b2 + w * 0.048;
          d[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + w * 0.08) * 1.6));
        }
      } catch {
        ctx = null;
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function setMuted(val) {
    muted = Boolean(val);
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.72, ctx.currentTime, 0.03);
    if (muted) stopCrowdAmbience();
  }

  function startCrowdAmbience() {
    const a = ensure();
    if (!a || ambOn || !noiseBuf) return;
    const src = a.createBufferSource();
    src.buffer = noiseBuf;
    src.loop = true;
    const f = a.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = 680;
    f.Q.value = 0.85;
    const g = a.createGain();
    g.gain.setValueAtTime(0.001, a.currentTime);
    g.gain.linearRampToValueAtTime(0.11, a.currentTime + 0.5);
    src.connect(f);
    f.connect(g);
    g.connect(master);
    src.start();
    ambFilter = f;
    ambGain = g;
    ambGain._src = src;
    ambOn = true;
  }

  function setCrowdExcitement(lvl) {
    if (!ambOn || !ctx || muted) return;
    const c = Math.max(0, Math.min(1, lvl));
    ambGain.gain.setTargetAtTime(0.08 + c * 0.16, ctx.currentTime, 0.25);
    ambFilter.frequency.setTargetAtTime(620 + c * 520, ctx.currentTime, 0.25);
  }

  function stopCrowdAmbience() {
    if (!ambOn || !ambGain) return;
    try { ambGain._src.stop(); ambGain.disconnect(); } catch {}
    ambGain = null;
    ambFilter = null;
    ambOn = false;
  }

  function playKick(power = 0.7) {
    const a = ensure();
    if (!a) return;
    const now = a.currentTime, p = Math.max(0.25, Math.min(1.2, power));
    const osc = a.createOscillator(), g = a.createGain();
    osc.frequency.setValueAtTime(145 + p * 45, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11);
    g.gain.setValueAtTime(0.32 * p, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.connect(g); g.connect(master);
    osc.start(now); osc.stop(now + 0.13);
  }

  function playWhistle(kind = 'short') {
    const a = ensure();
    if (!a) return;
    const now = a.currentTime;
    const segs = kind === 'fulltime' ? [[0, 0.18], [0.26, 0.18], [0.52, 0.45]]
      : kind === 'double' ? [[0, 0.16], [0.24, 0.24]]
      : kind === 'foul' ? [[0, 0.34]] : [[0, 0.2]];
    for (const [t, d] of segs) {
      const o1 = a.createOscillator(), o2 = a.createOscillator(), lfo = a.createOscillator();
      const lg = a.createGain(), env = a.createGain();
      o1.frequency.setValueAtTime(2760, now + t);
      o2.type = 'triangle'; o2.frequency.setValueAtTime(2835, now + t);
      lfo.frequency.value = 34; lg.gain.value = 115;
      lfo.connect(lg); lg.connect(o1.frequency);
      env.gain.setValueAtTime(0.001, now + t);
      env.gain.linearRampToValueAtTime(0.15, now + t + 0.02);
      env.gain.exponentialRampToValueAtTime(0.001, now + t + d);
      o1.connect(env); o2.connect(env); env.connect(master);
      lfo.start(now + t); o1.start(now + t); o2.start(now + t);
      lfo.stop(now + t + d + 0.02); o1.stop(now + t + d + 0.02); o2.stop(now + t + d + 0.02);
    }
  }

  function playPostClang() {
    const a = ensure();
    if (!a) return;
    const now = a.currentTime;
    [520, 1185, 1940].forEach((f, i) => {
      const o = a.createOscillator(), g = a.createGain();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.setValueAtTime(f, now);
      g.gain.setValueAtTime(0.22 / (i + 1), now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.4 - i * 0.08);
      o.connect(g); g.connect(master); o.start(now); o.stop(now + 0.44);
    });
  }

  function playSave() {
    const a = ensure();
    if (!a || !noiseBuf) return;
    const now = a.currentTime, src = a.createBufferSource(), lp = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf; lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0.26, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(lp); lp.connect(g); g.connect(master); src.start(now, Math.random(), 0.16);
  }

  function playCrowdRoar(intensity = 1.0) {
    const a = ensure();
    if (!a || !noiseBuf) return;
    const now = a.currentTime, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf; src.loop = true;
    f.type = 'bandpass'; f.Q.value = 0.65;
    f.frequency.setValueAtTime(520, now);
    f.frequency.linearRampToValueAtTime(1180, now + 0.45);
    f.frequency.linearRampToValueAtTime(760, now + 2.3);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.35 * intensity, now + 0.25);
    g.gain.exponentialRampToValueAtTime(0.001, now + 2.6);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(now); src.stop(now + 2.65);
  }

  function playUiClick(confirm = false) {
    const a = ensure();
    if (!a) return;
    const now = a.currentTime, o = a.createOscillator(), g = a.createGain();
    o.frequency.setValueAtTime(confirm ? 660 : 480, now);
    if (confirm) o.frequency.exponentialRampToValueAtTime(920, now + 0.08);
    g.gain.setValueAtTime(0.1, now); g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    o.connect(g); g.connect(master); o.start(now); o.stop(now + 0.1);
  }

  return {
    unlock: () => ensure(),
    setMuted,
    isMuted: () => muted,
    toggleMute: () => { setMuted(!muted); return muted; },
    startCrowdAmbience,
    setCrowdExcitement,
    stopCrowdAmbience,
    playKick,
    playPass: () => playKick(0.45),
    playWhistle,
    playPostClang,
    playSave,
    playCrowdRoar,
    playUiClick,
  };
}
