(function () {
  "use strict";

  const ns = (window.Impulskarten = window.Impulskarten || {});

  // Lightweight Web Audio API analog sound synthesizer (opt-in, default OFF)
  let sharedAudioCtx = null;

  function isSoundEnabled() {
    if (!ns.store || typeof ns.store.getPrefs !== "function") return false;
    const prefs = ns.store.getPrefs();
    return Boolean(prefs && prefs.soundEnabled);
  }

  function getAudioContext() {
    if (!isSoundEnabled()) return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    try {
      if (!sharedAudioCtx) sharedAudioCtx = new AudioCtx();
      if (sharedAudioCtx.state === "suspended") {
        sharedAudioCtx.resume().catch(() => {});
      }
      return sharedAudioCtx;
    } catch {
      return null;
    }
  }

  function createNoiseBuffer(ctx, durationSec) {
    const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.2;
    }
    return buffer;
  }

  function playPaperSlide() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 0.14);

      const filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(1100, now);
      filter.frequency.exponentialRampToValueAtTime(520, now + 0.13);
      filter.Q.value = 1.4;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.055, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.135);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.14);
    } catch {
      // Ignore audio errors
    }
  }

  function playStampThud() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(105, now);
      osc.frequency.exponentialRampToValueAtTime(46, now + 0.075);

      const oscGain = ctx.createGain();
      oscGain.gain.setValueAtTime(0.001, now);
      oscGain.gain.linearRampToValueAtTime(0.11, now + 0.008);
      oscGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      osc.connect(oscGain);
      oscGain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.09);

      const tap = ctx.createBufferSource();
      tap.buffer = createNoiseBuffer(ctx, 0.03);
      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.value = 720;
      const tapGain = ctx.createGain();
      tapGain.gain.setValueAtTime(0.04, now);
      tapGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.028);

      tap.connect(hp);
      hp.connect(tapGain);
      tapGain.connect(ctx.destination);
      tap.start(now);
      tap.stop(now + 0.03);
    } catch {
      // Ignore audio errors
    }
  }

  function playCardFlip() {
    const ctx = getAudioContext();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const src = ctx.createBufferSource();
      src.buffer = createNoiseBuffer(ctx, 0.09);
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.value = 1400;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.04, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.085);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start(now);
      src.stop(now + 0.09);
    } catch {
      // Ignore audio errors
    }
  }

  ns.audio = {
    playPaperSlide,
    playStampThud,
    playCardFlip
  };
})();
