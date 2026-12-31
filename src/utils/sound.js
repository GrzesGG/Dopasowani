// Audio Engine 3.0:
// - Priorytet własnych plików .mp3 w public/assets/audio/ (NIE nakłada syntezatora na .mp3!)
// - Rozbudowana warstwowa synteza pod Zamek Tajemnic: zgrzyt mostu, huk zapadni, werbel Skrzyni Chaosu,
//   Złota Tarcza, basowe bicie serca w ostatnich 10 s oraz tryb „Final Lap” (≤ 4 pola od Mety / Va Banque).

let audioCtx = null;
const verifiedCustomAudio = new Set();
const missingCustomAudio = new Set();
const customAudioPool = {};

let bgmTimer = null;
let bgmStep = 0;
let bgmMode = "normal"; // "normal" | "urgent" | "finallap"
let bgmHtmlAudio = null;

function getCtx() {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function unlockAudio() {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, ctx.currentTime);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(ctx.currentTime);
    o.stop(ctx.currentTime + 0.02);
  } catch {
    // ignore
  }
}

function makeNoiseBuffer(ctx, durationSec) {
  const bufSize = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = Math.random() * 2 - 1;
  }
  return buffer;
}

function playSynthSfx(type, opts = {}) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;

    if (type === "win") {
      const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.setValueAtTime(freq, now + i * 0.1);
        g.gain.setValueAtTime(0.15, now + i * 0.1);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.1 + 0.45);
        o.start(now + i * 0.1);
        o.stop(now + i * 0.1 + 0.46);
      });
      return;
    }

    if (type === "heartbeat") {
      // Basowe podwójne uderzenie „lub-dub” budujące adrenalinę w ostatnich 10 s!
      const vol = opts.critical ? 0.24 : 0.16;
      [0, 0.18].forEach((offset, idx) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(idx === 0 ? 78 : 62, now + offset);
        o.frequency.exponentialRampToValueAtTime(34, now + offset + 0.13);
        g.gain.setValueAtTime(0.001, now + offset);
        g.gain.linearRampToValueAtTime(idx === 0 ? vol : vol * 0.72, now + offset + 0.015);
        g.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + offset);
        o.stop(now + offset + 0.16);
      });
      return;
    }

    if (type === "bridge_turn") {
      // Ciężki kamienny zgrzyt obracanego koła zębatego + zamek zapadki!
      const noise = ctx.createBufferSource();
      noise.buffer = makeNoiseBuffer(ctx, 1.05);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.frequency.setValueAtTime(160, now);
      bp.frequency.linearRampToValueAtTime(310, now + 0.45);
      bp.frequency.linearRampToValueAtTime(135, now + 0.95);
      bp.Q.value = 3.2;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.001, now);
      ng.gain.linearRampToValueAtTime(0.22, now + 0.12);
      ng.gain.setValueAtTime(0.18, now + 0.78);
      ng.gain.exponentialRampToValueAtTime(0.001, now + 1.04);
      noise.connect(bp);
      bp.connect(ng);
      ng.connect(ctx.destination);
      noise.start(now);

      const rumble = ctx.createOscillator();
      const rg = ctx.createGain();
      rumble.type = "sawtooth";
      rumble.frequency.setValueAtTime(58, now);
      rumble.frequency.linearRampToValueAtTime(84, now + 0.5);
      rumble.frequency.linearRampToValueAtTime(48, now + 0.95);
      rg.gain.setValueAtTime(0.07, now);
      rg.gain.exponentialRampToValueAtTime(0.001, now + 0.98);
      rumble.connect(rg);
      rg.connect(ctx.destination);
      rumble.start(now);
      rumble.stop(now + 1.0);

      // Finalne ciężkie zatrzaśnięcie mostu
      const lock = ctx.createOscillator();
      const lg = ctx.createGain();
      lock.type = "triangle";
      lock.frequency.setValueAtTime(140, now + 0.92);
      lock.frequency.exponentialRampToValueAtTime(42, now + 1.18);
      lg.gain.setValueAtTime(0.22, now + 0.92);
      lg.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
      lock.connect(lg);
      lg.connect(ctx.destination);
      lock.start(now + 0.92);
      lock.stop(now + 1.22);
      return;
    }

    if (type === "trapdoor") {
      // Metaliczny trzask otwieranej kraty + świst spadania w lochy!
      const clang = ctx.createBufferSource();
      clang.buffer = makeNoiseBuffer(ctx, 0.22);
      const hp = ctx.createBiquadFilter();
      hp.type = "bandpass";
      hp.frequency.setValueAtTime(920, now);
      hp.Q.value = 1.8;
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0.28, now);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      clang.connect(hp);
      hp.connect(cg);
      cg.connect(ctx.destination);
      clang.start(now);

      const fall = ctx.createOscillator();
      const fg = ctx.createGain();
      fall.type = "sawtooth";
      fall.frequency.setValueAtTime(520, now + 0.08);
      fall.frequency.exponentialRampToValueAtTime(88, now + 0.78);
      fg.gain.setValueAtTime(0.14, now + 0.08);
      fg.gain.exponentialRampToValueAtTime(0.001, now + 0.82);
      fall.connect(fg);
      fg.connect(ctx.destination);
      fall.start(now + 0.08);
      fall.stop(now + 0.85);

      // Uderzenie na dole zsuwni
      const thud = ctx.createOscillator();
      const tg = ctx.createGain();
      thud.type = "sine";
      thud.frequency.setValueAtTime(120, now + 0.8);
      thud.frequency.exponentialRampToValueAtTime(36, now + 1.08);
      tg.gain.setValueAtTime(0.26, now + 0.8);
      tg.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
      thud.connect(tg);
      tg.connect(ctx.destination);
      thud.start(now + 0.8);
      thud.stop(now + 1.12);
      return;
    }

    if (type === "chaos_tick") {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "square";
      const pitch = 460 + (opts.step || 0) * 28;
      o.frequency.setValueAtTime(pitch, now);
      o.frequency.exponentialRampToValueAtTime(pitch * 0.72, now + 0.04);
      g.gain.setValueAtTime(0.065, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      o.connect(g);
      g.connect(ctx.destination);
      o.start(now);
      o.stop(now + 0.05);
      return;
    }

    if (type === "chaos_lock") {
      [523.25, 659.25, 783.99, 1046.5, 1174.66].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now + i * 0.055);
        g.gain.setValueAtTime(0.14, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.42);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.055);
        o.stop(now + i * 0.055 + 0.44);
      });
      return;
    }

    if (type === "shield") {
      [783.99, 1046.5, 1318.5, 1567.98].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sine";
        o.frequency.setValueAtTime(freq, now + i * 0.045);
        g.gain.setValueAtTime(0.12, now + i * 0.045);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.42);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.045);
        o.stop(now + i * 0.045 + 0.44);
      });
      return;
    }

    if (type === "shield_break") {
      const sh = ctx.createBufferSource();
      sh.buffer = makeNoiseBuffer(ctx, 0.25);
      const hp = ctx.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.setValueAtTime(1900, now);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.18, now);
      sg.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      sh.connect(hp);
      hp.connect(sg);
      sg.connect(ctx.destination);
      sh.start(now);

      [1174, 880, 659].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.frequency.setValueAtTime(freq, now + i * 0.05);
        g.gain.setValueAtTime(0.1, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.22);
        o.connect(g);
        g.connect(ctx.destination);
        o.start(now + i * 0.05);
        o.stop(now + i * 0.05 + 0.24);
      });
      return;
    }

    if (type === "shutter") {
      const noise = ctx.createBufferSource();
      noise.buffer = makeNoiseBuffer(ctx, 0.06);
      const filter = ctx.createBiquadFilter();
      filter.type = "highpass";
      filter.frequency.setValueAtTime(1400, now);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.18, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
      noise.connect(filter);
      filter.connect(g);
      g.connect(ctx.destination);
      noise.start(now);

      const click = ctx.createOscillator();
      const cg = ctx.createGain();
      click.type = "triangle";
      click.frequency.setValueAtTime(980, now + 0.02);
      click.frequency.exponentialRampToValueAtTime(420, now + 0.08);
      cg.gain.setValueAtTime(0.09, now + 0.02);
      cg.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      click.connect(cg);
      cg.connect(ctx.destination);
      click.start(now + 0.02);
      click.stop(now + 0.095);
      return;
    }

    if (type === "vabanque") {
      [392.0, 493.88, 587.33, 783.99].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.setValueAtTime(freq, now + i * 0.07);
        g.gain.setValueAtTime(0.13, now + i * 0.07);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.34);
        o.start(now + i * 0.07);
        o.stop(now + i * 0.07 + 0.36);
      });
      return;
    }

    if (type === "banner") {
      const notes = [392.0, 523.25, 659.25, 783.99];
      notes.forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.setValueAtTime(freq, now + i * 0.055);
        g.gain.setValueAtTime(0.12, now + i * 0.055);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.28);
        o.start(now + i * 0.055);
        o.stop(now + i * 0.055 + 0.3);
      });
      return;
    }

    if (type === "reel_tick") {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.connect(g);
      g.connect(ctx.destination);
      const pitch = 520 + (opts.step || 0) * 18;
      o.frequency.setValueAtTime(pitch, now);
      o.frequency.exponentialRampToValueAtTime(pitch * 0.65, now + 0.045);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      o.start(now);
      o.stop(now + 0.055);
      return;
    }

    if (type === "reel_lock") {
      [587.33, 880, 1174.66].forEach((freq, i) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "triangle";
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.setValueAtTime(freq, now + i * 0.05);
        g.gain.setValueAtTime(0.14, now + i * 0.05);
        g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.34);
        o.start(now + i * 0.05);
        o.stop(now + i * 0.05 + 0.36);
      });
      return;
    }

    if (type === "alert") {
      [0, 0.17].forEach((delay) => {
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "sawtooth";
        o.connect(g);
        g.connect(ctx.destination);
        o.frequency.setValueAtTime(240, now + delay);
        o.frequency.linearRampToValueAtTime(170, now + delay + 0.13);
        g.gain.setValueAtTime(0.11, now + delay);
        g.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.15);
        o.start(now + delay);
        o.stop(now + delay + 0.16);
      });
      return;
    }

    if (type === "trap") {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "sawtooth";
      o.connect(g);
      g.connect(ctx.destination);
      o.frequency.setValueAtTime(340, now);
      o.frequency.exponentialRampToValueAtTime(110, now + 0.36);
      g.gain.setValueAtTime(0.12, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
      o.start(now);
      o.stop(now + 0.4);
      return;
    }

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);

    if (type === "tick") {
      o.type = "sine";
      o.frequency.setValueAtTime(opts.urgent ? 880 : 620, now);
      g.gain.setValueAtTime(opts.urgent ? 0.11 : 0.075, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      o.start(now);
      o.stop(now + 0.09);
    } else if (type === "go") {
      o.type = "triangle";
      o.frequency.setValueAtTime(523.25, now);
      o.frequency.setValueAtTime(783.99, now + 0.09);
      o.frequency.setValueAtTime(1046.5, now + 0.18);
      g.gain.setValueAtTime(0.14, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.42);
      o.start(now);
      o.stop(now + 0.44);
    } else if (type === "match") {
      const comboBoost = Math.min(opts.combo || 0, 6) * 55;
      o.type = "triangle";
      o.frequency.setValueAtTime(523 + comboBoost, now);
      o.frequency.setValueAtTime(659 + comboBoost, now + 0.09);
      o.frequency.setValueAtTime(784 + comboBoost, now + 0.18);
      g.gain.setValueAtTime(0.13, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
      o.start(now);
      o.stop(now + 0.38);
    } else if (type === "hop") {
      o.type = "sine";
      o.frequency.setValueAtTime(340, now);
      o.frequency.exponentialRampToValueAtTime(640, now + 0.1);
      g.gain.setValueAtTime(0.11, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
      o.start(now);
      o.stop(now + 0.15);
    } else if (type === "pop") {
      o.type = "sine";
      o.frequency.setValueAtTime(480, now);
      o.frequency.exponentialRampToValueAtTime(860, now + 0.07);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      o.start(now);
      o.stop(now + 0.1);
    }
  } catch {
    // ignore
  }
}

export function playVoiceover(key, sfxMuted = false) {
  if (sfxMuted || typeof window === "undefined") return;
  const fullKey = `vo_${key}`;
  if (missingCustomAudio.has(fullKey)) return;
  try {
    let audio = customAudioPool[fullKey];
    if (!audio) {
      audio = new Audio(`/assets/audio/${fullKey}.mp3`);
      audio.volume = 0.78;
      audio.addEventListener("error", () => {
        missingCustomAudio.add(fullKey);
        delete customAudioPool[fullKey];
      });
      audio.addEventListener("canplaythrough", () => {
        verifiedCustomAudio.add(fullKey);
      });
      customAudioPool[fullKey] = audio;
    }
    audio.currentTime = 0;
    audio.play()?.catch(() => {});
  } catch {
    missingCustomAudio.add(fullKey);
  }
}

export function playSfx(type, sfxMuted = false, opts = {}) {
  if (sfxMuted) return;

  if (!opts.forceSynth && verifiedCustomAudio.has(type) && customAudioPool[type]) {
    try {
      const a = customAudioPool[type];
      a.volume = opts.volume ?? 0.55;
      a.currentTime = 0;
      a.play()?.catch(() => playSynthSfx(type, opts));
      return;
    } catch {
      playSynthSfx(type, opts);
      return;
    }
  }

  if (!opts.forceSynth && !missingCustomAudio.has(type) && typeof window !== "undefined") {
    try {
      const audio = new Audio(`/assets/audio/${type}.mp3`);
      audio.volume = opts.volume ?? 0.55;
      let fellBack = false;
      const fallback = () => {
        if (fellBack) return;
        fellBack = true;
        missingCustomAudio.add(type);
        delete customAudioPool[type];
        playSynthSfx(type, opts);
      };
      audio.addEventListener("error", fallback, { once: true });
      audio.addEventListener(
        "playing",
        () => {
          verifiedCustomAudio.add(type);
          customAudioPool[type] = audio;
        },
        { once: true }
      );
      const p = audio.play();
      if (p && typeof p.catch === "function") {
        p.catch(fallback);
      }
      return;
    } catch {
      missingCustomAudio.add(type);
    }
  }

  playSynthSfx(type, opts);
}

const BGM_MELODY = [261.63, 329.63, 392.0, 329.63, 293.66, 349.23, 440.0, 392.0];
const BGM_CASTLE = [220.0, 261.63, 329.63, 293.66, 246.94, 329.63, 392.0, 329.63];

function playBgmNote(mode, isCastle) {
  try {
    const ctx = getCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = isCastle ? BGM_CASTLE : BGM_MELODY;
    const pitchMult = mode === "urgent" ? 1.15 : mode === "finallap" ? 1.09 : 1;
    const freq = notes[bgmStep % notes.length] * pitchMult;
    bgmStep += 1;

    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = isCastle ? "sine" : "triangle";
    o.frequency.setValueAtTime(freq, now);
    o.connect(g);
    g.connect(ctx.destination);
    const peak = mode === "urgent" ? 0.048 : mode === "finallap" ? 0.04 : 0.032;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + (mode === "urgent" ? 0.18 : 0.27));
    o.start(now);
    o.stop(now + (mode === "urgent" ? 0.2 : 0.29));
  } catch {
    // ignore
  }
}

export function syncRoundMusic(active, musicMuted, urgent = false, finalLap = false, mapId = "klasyczna") {
  if (!active || musicMuted) {
    stopRoundMusic();
    return;
  }

  const mode = urgent ? "urgent" : finalLap ? "finallap" : "normal";

  if (!missingCustomAudio.has("bgm") && typeof window !== "undefined") {
    if (!bgmHtmlAudio) {
      const a = new Audio("/assets/audio/bgm.mp3");
      a.loop = true;
      a.volume = 0.26;
      a.addEventListener("error", () => {
        missingCustomAudio.add("bgm");
        bgmHtmlAudio = null;
        startSynthBgmLoop(mode, mapId === "zamek_tajemnic");
      });
      bgmHtmlAudio = a;
    }
    bgmHtmlAudio.playbackRate = urgent ? 1.2 : finalLap ? 1.12 : 1.0;
    if (bgmHtmlAudio.paused) {
      bgmHtmlAudio.play().catch(() => {
        missingCustomAudio.add("bgm");
        bgmHtmlAudio = null;
        startSynthBgmLoop(mode, mapId === "zamek_tajemnic");
      });
    }
    return;
  }

  startSynthBgmLoop(mode, mapId === "zamek_tajemnic");
}

function startSynthBgmLoop(mode, isCastle) {
  const key = `${mode}_${isCastle ? "c" : "k"}`;
  if (bgmTimer && bgmMode === key) return;
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
  bgmMode = key;
  const intervalMs = mode === "urgent" ? 220 : mode === "finallap" ? 285 : 365;
  playBgmNote(mode, isCastle);
  bgmTimer = setInterval(() => playBgmNote(mode, isCastle), intervalMs);
}

export function stopRoundMusic() {
  if (bgmTimer) {
    clearInterval(bgmTimer);
    bgmTimer = null;
  }
  if (bgmHtmlAudio) {
    try {
      bgmHtmlAudio.pause();
      bgmHtmlAudio.currentTime = 0;
    } catch {
      // ignore
    }
  }
}

export function vibrate(pattern = 15) {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // ignore
  }
}
