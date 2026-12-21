// Web Audio Synth Sound Engine for Kayhi #11: King of the Arc
window.KayhiAudio = (() => {
  let ctx = null;
  let noiseBuf = null;

  function ensureCtx() {
    if (window.KayhiData.state.muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    if (!noiseBuf && ctx) {
      const len = ctx.sampleRate * 1.2;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    return ctx;
  }

  function unlock() {
    ensureCtx();
  }

  function playDribble() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(52, now + 0.09);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  function playSqueak() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(2200 + Math.random() * 300, now);
    osc.frequency.exponentialRampToValueAtTime(1550, now + 0.065);
    gain.gain.setValueAtTime(0.04, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
    osc.connect(gain).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.075);
  }

  function playRelease() {
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(850, now);
    filt.frequency.exponentialRampToValueAtTime(1900, now + 0.1);
    filt.Q.value = 1.6;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    src.connect(filt).connect(gain).connect(c.destination);
    src.start(now);
    src.stop(now + 0.12);
  }

  function playSwish(isMoney = false, onFire = false) {
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;

    // Crisp nylon net whip
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(3400, now);
    filt.frequency.exponentialRampToValueAtTime(1200, now + 0.22);
    filt.Q.value = 2.2;
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.32, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    src.connect(filt).connect(gain).connect(c.destination);
    src.start(now);
    src.stop(now + 0.28);

    // Subtle celebratory harmonic chime
    if (isMoney || onFire) {
      playPepStinger(onFire);
    } else {
      const osc = c.createOscillator();
      const g2 = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.07);
      g2.gain.setValueAtTime(0.08, now);
      g2.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g2).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.24);
    }
  }

  function playRimClank() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const freqs = [290, 445, 710];
    freqs.forEach((f, idx) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = idx === 0 ? "triangle" : "square";
      osc.frequency.setValueAtTime(f + Math.random() * 25, now);
      osc.frequency.exponentialRampToValueAtTime(f * 0.85, now + 0.14);
      gain.gain.setValueAtTime(idx === 0 ? 0.16 : 0.05, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.16);
    });
  }

  function playCrowdCheer(big = false) {
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.setValueAtTime(950, now);
    filt.frequency.linearRampToValueAtTime(1450, now + (big ? 0.35 : 0.2));
    filt.Q.value = 0.9;
    const gain = c.createGain();
    const dur = big ? 0.95 : 0.55;
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(big ? 0.22 : 0.12, now + 0.12);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filt).connect(gain).connect(c.destination);
    src.start(now);
    src.stop(now + dur + 0.04);
  }

  function playPepStinger(hot = false) {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const notes = hot ? [523.25, 659.25, 783.99, 1046.5] : [440, 554.37, 659.25];
    notes.forEach((n, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sawtooth";
      const filt = c.createBiquadFilter();
      filt.type = "lowpass";
      filt.frequency.value = 1800;
      const t = now + i * 0.065;
      osc.frequency.setValueAtTime(n, t);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(filt).connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  function playBuzzer() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [138.59, 146.83, 277.18].forEach((freq) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.11, now);
      gain.gain.setValueAtTime(0.11, now + 0.65);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
      osc.connect(gain).connect(c.destination);
      osc.start(now);
      osc.stop(now + 0.88);
    });
  }

  function playBlock() {
    const c = ensureCtx();
    if (!c || !noiseBuf) return;
    const now = c.currentTime;
    // Heavy leather slap + low thud
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.14);
    g.gain.setValueAtTime(0.36, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.17);

    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = "bandpass";
    filt.frequency.value = 1100;
    const gn = c.createGain();
    gn.gain.setValueAtTime(0.28, now);
    gn.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    src.connect(filt).connect(gn).connect(c.destination);
    src.start(now);
    src.stop(now + 0.13);
  }

  function playPumpFake() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.08);
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g).connect(c.destination);
    osc.start(now);
    osc.stop(now + 0.1);
    playSqueak();
  }

  function playUnlock() {
    const c = ensureCtx();
    if (!c) return;
    const now = c.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "triangle";
      const t = now + i * 0.06;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }

  return {
    unlock,
    playDribble,
    playSqueak,
    playRelease,
    playSwish,
    playRimClank,
    playCrowdCheer,
    playPepStinger,
    playBuzzer,
    playBlock,
    playPumpFake,
    playUnlock
  };
})();
