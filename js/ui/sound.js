/* Procedural pouring sound (Web Audio), so no audio files are needed. */
window.PourSound = (() => {
  let ctx = null, gain = null, filter = null, enabled = false;

  /** @returns {boolean} true when audio is ready */
  function init() {
    if (ctx) return true;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return false;
    try {
      ctx = new Ctx();
      const buffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      filter = ctx.createBiquadFilter();
      filter.type = "bandpass";
      filter.Q.value = 1.4;
      gain = ctx.createGain();
      gain.gain.value = 0;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      return true;
    } catch (error) {
      console.error("Audio init failed:", error);
      ctx = null;
      return false;
    }
  }

  return {
    /** @returns {boolean} new state */
    toggle() {
      if (!init()) return false;
      enabled = !enabled;
      ctx.resume().catch((error) => console.error("Audio resume failed:", error));
      return enabled;
    },
    /** @param {number} level fill level 0..1 @param {boolean} pouring */
    update(level, pouring) {
      if (!ctx) return;
      // pitch rises as the cup fills, like a real pour
      filter.frequency.setTargetAtTime(500 + level * 1400 + Math.random() * 200, ctx.currentTime, 0.05);
      gain.gain.setTargetAtTime(enabled && pouring ? 0.12 : 0, ctx.currentTime, 0.08);
    }
  };
})();
