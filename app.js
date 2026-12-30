(() => {
  "use strict";

  // =========================================================
  // 1. Telegram WebApp SDK integration (Mobile-first)
  // =========================================================
  const tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (typeof tg.disableVerticalSwipes === "function") tg.disableVerticalSwipes();
      if (typeof tg.setHeaderColor === "function") tg.setHeaderColor("#190e38");
      if (typeof tg.setBackgroundColor === "function") tg.setBackgroundColor("#190e38");
      if (typeof tg.onEvent === "function") {
        tg.onEvent("viewportChanged", () => {
          requestAnimationFrame(computeLayout);
        });
      }
    } catch (_) {}
  }

  function haptic(type = "light") {
    if (!tg || !tg.HapticFeedback) return;
    try {
      if (type === "success") tg.HapticFeedback.notificationOccurred("success");
      else if (type === "selection") tg.HapticFeedback.selectionChanged();
      else tg.HapticFeedback.impactOccurred(type);
    } catch (_) {}
  }

  // =========================================================
  // 2. Night Shimmer Atmosphere & 10 Heartfelt Messages
  // =========================================================
  const MOOD = {
    tintOverlay: "rgba(185, 76, 175, 0.06)",
    auroraA: "rgba(255, 130, 212, 0.24)",
    auroraB: "rgba(155, 108, 255, 0.22)",
    moonHalo: "rgba(255, 194, 236, 0.34)",
    shimmerA: [255, 228, 160],
    shimmerB: [255, 138, 212],
    bulbGlow: "#ffe296",
    bulbRim: "rgba(255, 168, 218, 0.26)",
  };

  // Exact normalized (u, v) positions on tree-scene.jpg
  const HEART_DATA = [
    {
      u: 0.468, v: 0.320, size: 41, shade: 0,
      title: "С наступающим",
      wish: "Лесь, пусть этот новый год будет для тебя по-настоящему спокойным, добрым и светлым.",
    },
    {
      u: 0.592, v: 0.372, size: 43, shade: 1,
      title: "Про улыбку",
      wish: "У тебя очень тёплая улыбка. Пусть в новом году поводов для неё будет как можно больше.",
    },
    {
      u: 0.382, v: 0.422, size: 44, shade: 0,
      title: "Зимний уют",
      wish: "Пусть этой зимой тебе всегда будет тепло — и на улице, и дома, и просто на душе.",
    },
    {
      u: 0.652, v: 0.488, size: 44, shade: 2,
      title: "Лёгкий год",
      wish: "Пусть всё, что ты задумала, получается легко и без лишних переживаний.",
    },
    {
      u: 0.295, v: 0.525, size: 43, shade: 1,
      title: "Хорошие люди",
      wish: "Хочется, чтобы рядом с тобой всегда были люди, с которыми легко, спокойно и по-настоящему хорошо.",
    },
    {
      u: 0.505, v: 0.556, size: 46, shade: 0,
      title: "Просто тепло",
      wish: "Здорово, что ты есть. Рядом с тобой даже обычный зимний вечер становится уютнее.",
    },
    {
      u: 0.728, v: 0.596, size: 43, shade: 2,
      title: "Под куранты",
      wish: "Обязательно загадай желание в новогоднюю ночь — у тебя точно всё сбудется, Лесь.",
    },
    {
      u: 0.372, v: 0.650, size: 45, shade: 1,
      title: "Красивые моменты",
      wish: "Пусть новый год принесёт тебе много радости, приятных мелочей и светлых дней.",
    },
    {
      u: 0.650, v: 0.696, size: 45, shade: 0,
      title: "От души",
      wish: "Береги себя и не забывай отдыхать. Ты правда очень хороший и светлый человек.",
    },
    {
      u: 0.285, v: 0.735, size: 43, shade: 2,
      title: "С Новым годом",
      wish: "С наступающим, Леся. Спасибо, что делаешь этот мир чуть теплее просто тем, что в нём есть.",
    },
  ];

  // Live twinkling light coordinates aligned to the painted fairy-light bulbs on tree-scene.jpg
  const GARLAND_BULB_COORDS = [
    [0.500, 0.291], [0.534, 0.343], [0.462, 0.365], [0.493, 0.383],
    [0.552, 0.413], [0.494, 0.422], [0.335, 0.456], [0.423, 0.476],
    [0.486, 0.500], [0.566, 0.505], [0.646, 0.530], [0.704, 0.526],
    [0.324, 0.573], [0.436, 0.570], [0.510, 0.587], [0.579, 0.589],
    [0.650, 0.618], [0.228, 0.648], [0.322, 0.677], [0.410, 0.684],
    [0.505, 0.665], [0.562, 0.725], [0.642, 0.724], [0.740, 0.698],
    [0.785, 0.698],
  ];

  const STAR_UV = { u: 0.508, v: 0.214 };
  const MOON_UV = { u: 0.354, v: 0.244 };

  // Crisp glossy pink shades for hearts
  const PINK_HEART_SHADES = [
    { light: "#ffb0dc", mid: "#ff449d", dark: "#b61262", outline: "#5e0532" },
    { light: "#ffc2e6", mid: "#ff5db2", dark: "#c71d74", outline: "#68093b" },
    { light: "#ff9ed1", mid: "#f53390", dark: "#a50e58", outline: "#58052f" },
  ];

  // =========================================================
  // 3. Rich Holiday Sound Engine (Real CC0 MP3 SFX + Web Audio fallback)
  // =========================================================
  let audioCtx = null;
  const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

  const SFX_FILES = {
    heartTap: "sounds/heart-tap.mp3",
    snowWipe: "sounds/snow-wipe.mp3",
    reveal: "sounds/reveal.mp3",
    sleighBells: "sounds/sleigh-bells.mp3",
    fireworkRocket: "sounds/firework-rocket.mp3",
    fireworkBurst: "sounds/firework-burst.mp3",
    appleSqueak: "sounds/apple-squeak.mp3",
  };

  const sfxBuffers = {};
  let sfxLoaded = false;
  let lastSnowSfxAt = 0;

  function ensureAudioCtx() {
    const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextCtor) return null;
    if (!audioCtx) audioCtx = new AudioContextCtor();
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }

  function preloadSfx() {
    if (sfxLoaded) return;
    sfxLoaded = true;
    const ac = ensureAudioCtx();
    if (!ac) return;

    Object.entries(SFX_FILES).forEach(([key, path]) => {
      fetch(path)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => (buf ? ac.decodeAudioData(buf) : null))
        .then((decoded) => {
          if (decoded) sfxBuffers[key] = decoded;
        })
        .catch(() => {
          // Graceful fallback to HTMLAudioElement if opened via file://
        });
    });
  }

  function playSfx(key, volume = 0.45, playbackRate = 1.0, offset = 0) {
    try {
      const ac = ensureAudioCtx();
      if (ac && sfxBuffers[key]) {
        const src = ac.createBufferSource();
        const gain = ac.createGain();
        src.buffer = sfxBuffers[key];
        src.playbackRate.value = playbackRate;
        gain.gain.value = volume;
        src.connect(gain);
        gain.connect(ac.destination);
        src.start(0, Math.min(offset, Math.max(0, src.buffer.duration - 0.05)));
        return true;
      }
      // HTML5 Audio fallback (works even on file:// or before Web Audio finishes decoding)
      const path = SFX_FILES[key];
      if (path) {
        const el = new Audio(path);
        el.volume = Math.max(0, Math.min(1, volume));
        el.playbackRate = playbackRate;
        el.play().catch(() => {});
        return true;
      }
    } catch (_) {}
    return false;
  }

  // Unlock & preload audio on the very first touch/click (required by iOS/Telegram WebView)
  function unlockAudioOnce() {
    ensureAudioCtx();
    preloadSfx();
  }
  window.addEventListener("pointerdown", unlockAudioOnce, { once: true, passive: true });
  window.addEventListener("touchstart", unlockAudioOnce, { once: true, passive: true });

  function playChime(noteIndex = 0, volume = 0.08) {
    try {
      const ac = ensureAudioCtx();
      if (!ac) return;
      const now = ac.currentTime;
      const freq = CHIME_NOTES[noteIndex % CHIME_NOTES.length];
      const osc = ac.createOscillator();
      const overtone = ac.createOscillator();
      const gain = ac.createGain();
      const overtoneGain = ac.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = "triangle";
      overtone.frequency.setValueAtTime(freq * 2, now);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.016);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.15);

      overtoneGain.gain.setValueAtTime(0.0001, now);
      overtoneGain.gain.exponentialRampToValueAtTime(volume * 0.25, now + 0.014);
      overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      osc.connect(gain);
      overtone.connect(overtoneGain);
      overtoneGain.connect(gain);
      gain.connect(ac.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.2);
      overtone.stop(now + 0.6);
    } catch (_) {}
  }

  function playSparkleArpeggio() {
    if (!playSfx("reveal", 0.5, 1.0)) {
      [0, 2, 3, 5, 7].forEach((n, idx) => {
        setTimeout(() => playChime(n, 0.052), idx * 70);
      });
    }
  }

  function playSnowWipeSound() {
    const now = performance.now();
    if (now - lastSnowSfxAt < 270) return;
    lastSnowSfxAt = now;
    const rate = 0.94 + Math.random() * 0.24;
    playSfx("snowWipe", 0.22, rate, 0.04);
  }

  // =========================================================
  // 4. DOM References & Scene State
  // =========================================================
  const appShell = document.getElementById("appShell");
  const sceneStage = document.getElementById("sceneStage");
  const canvas = document.getElementById("sceneCanvas");
  const ctx = canvas.getContext("2d");
  const ornamentsLayer = document.getElementById("ornamentsLayer");
  const litCounterEl = document.getElementById("litCounter");
  const progressPill = document.getElementById("progressPill");
  const finaleOverlay = document.getElementById("finaleOverlay");
  const finaleReturnBtn = document.getElementById("finaleReturnBtn");

  // Close-Up Snow-Wiping Overlay elements
  const closeupOverlay = document.getElementById("closeupOverlay");
  const closeupContainer = document.getElementById("closeupContainer");
  const closeupHeartWrap = document.getElementById("closeupHeartWrap");
  const closeupHeartBg = document.getElementById("closeupHeartBg");
  const closeupMessage = document.getElementById("closeupMessage");
  const closeupIndex = document.getElementById("closeupIndex");
  const closeupTitle = document.getElementById("closeupTitle");
  const closeupText = document.getElementById("closeupText");
  const closeupClose = document.getElementById("closeupClose");
  const closeupBackBtn = document.getElementById("closeupBackBtn");
  const wipeHint = document.getElementById("wipeHint");
  const snowScratchCanvas = document.getElementById("snowScratchCanvas");
  const snowScratchCtx = snowScratchCanvas.getContext("2d");
  const snowFxCanvas = document.getElementById("snowFxCanvas");
  const snowFxCtx = snowFxCanvas.getContext("2d");

  // =========================================================
  // 4b. Pre-Baked Glow Sprites & Offscreen Caches (Zero per-frame gradients or live blur!)
  // =========================================================
  function createGlowSprite(innerColor, midColor, outerColor, size = 64) {
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const gctx = c.getContext("2d");
    const half = size * 0.5;
    const g = gctx.createRadialGradient(half, half, 0.5, half, half, half);
    g.addColorStop(0, innerColor);
    g.addColorStop(0.28, midColor);
    g.addColorStop(0.62, outerColor);
    g.addColorStop(1, "rgba(0, 0, 0, 0)");
    gctx.fillStyle = g;
    gctx.fillRect(0, 0, size, size);
    return c;
  }

  // Reusable GPU-friendly glow orb sprites (replaces thousands of createRadialGradient calls per frame!)
  const GLOW_SPRITES = {
    bulb: createGlowSprite("rgba(255,252,232,0.96)", "#ffe296", "rgba(255,168,218,0.26)", 64),
    gold: createGlowSprite("#ffffff", "#ffe28a", "rgba(255,184,108,0.24)", 48),
    pink: createGlowSprite("#ffffff", "#ff6ab8", "rgba(255,134,210,0.24)", 48),
    rose: createGlowSprite("#ffffff", "#ffbee4", "rgba(255,152,216,0.22)", 48),
    lavender: createGlowSprite("#ffffff", "#d49eff", "rgba(180,130,255,0.22)", 48),
    white: createGlowSprite("#ffffff", "#fff9e6", "rgba(255,236,210,0.2)", 48),
    moonHalo: createGlowSprite("rgba(255,194,236,0.34)", "rgba(255,176,226,0.16)", "rgba(160,110,255,0.04)", 128),
    starHalo: createGlowSprite("rgba(255,250,200,0.72)", "rgba(255,212,118,0.3)", "rgba(255,170,210,0.06)", 96),
    auroraA: createGlowSprite("rgba(255,130,212,0.22)", "rgba(255,120,204,0.09)", "rgba(0,0,0,0)", 128),
    auroraB: createGlowSprite("rgba(155,108,255,0.2)", "rgba(145,102,255,0.08)", "rgba(0,0,0,0)", 128),
  };

  function getSparkSprite(hex) {
    if (hex === "#ffe28a" || hex === "#ffe69b" || hex === "#ffd278" || hex === "#ffe49e" || hex === "#ffe8a3" || hex === "#ffe496" || hex === "#ffb86c") {
      return GLOW_SPRITES.gold;
    }
    if (hex === "#ff6ab8" || hex === "#ff66b8" || hex === "#ff7ca8" || hex === "#ff84cc") {
      return GLOW_SPRITES.pink;
    }
    if (hex === "#d49eff" || hex === "#f5e6ff") {
      return GLOW_SPRITES.lavender;
    }
    if (hex === "#ffc2e4" || hex === "#ffbee4" || hex === "#ffb8e2") {
      return GLOW_SPRITES.rose;
    }
    return GLOW_SPRITES.white;
  }

  // Pre-baked soft powdery brush stamp for zero-allocation snow erasing
  const snowBrushCanvas = document.createElement("canvas");
  snowBrushCanvas.width = 64;
  snowBrushCanvas.height = 64;
  (() => {
    const bc = snowBrushCanvas.getContext("2d");
    const g = bc.createRadialGradient(32, 32, 13, 32, 32, 30);
    g.addColorStop(0, "rgba(0,0,0,1)");
    g.addColorStop(0.74, "rgba(0,0,0,0.88)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    bc.fillStyle = g;
    bc.fillRect(0, 0, 64, 64);
  })();

  // Cached full-viewport sharp, blurred (bokeh), and top-feathered scene canvases
  const sharpSceneCache = document.createElement("canvas");
  const bokehSceneCache = document.createElement("canvas");
  const featheredSceneCache = document.createElement("canvas");
  let cachesReady = false;

  // Load the storybook winter tree artwork + build pre-rendered caches on load
  const sceneImg = new Image();
  const featheredSceneCanvas = document.createElement("canvas");
  let sceneImgReady = false;
  let featheredReady = false;
  sceneImg.onload = () => {
    sceneImgReady = true;
    try {
      const iw = sceneImg.naturalWidth;
      const ih = sceneImg.naturalHeight;
      featheredSceneCanvas.width = iw;
      featheredSceneCanvas.height = ih;
      const fc = featheredSceneCanvas.getContext("2d");
      fc.drawImage(sceneImg, 0, 0, iw, ih);
      fc.globalCompositeOperation = "destination-in";
      const maskGrad = fc.createLinearGradient(0, 0, 0, ih * 0.16);
      maskGrad.addColorStop(0, "rgba(0, 0, 0, 0)");
      maskGrad.addColorStop(0.35, "rgba(0, 0, 0, 0.35)");
      maskGrad.addColorStop(0.72, "rgba(0, 0, 0, 0.85)");
      maskGrad.addColorStop(1, "rgba(0, 0, 0, 1)");
      fc.fillStyle = maskGrad;
      fc.fillRect(0, 0, iw, ih);
      fc.globalCompositeOperation = "source-over";
      featheredReady = true;
    } catch (_) {
      featheredReady = false;
    }
    computeLayout();
  };
  sceneImg.src = "tree-scene.jpg";

  // Load the edited festive apple sticker for the fireworks finale
  const appleStickerImg = new Image();
  let appleStickerReady = false;
  appleStickerImg.onload = () => {
    appleStickerReady = true;
  };
  appleStickerImg.src = "apple-sticker.png";

  let width = 0;
  let height = 0;
  // Cap main scene DPR at 1.5 for silky 60 FPS on high-DPI phones (cuts GPU pixel fill by ~44%)
  let dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  let drawRect = { x: 0, y: 0, w: 0, h: 0 };
  let bokehAlpha = 0; // Pre-baked depth-of-field blend during heart close-up zoom (zero CSS blur stutter!)

  const litSet = new Set();
  let finaleShown = false;
  let shimmerWave = { active: false, progress: -0.15, speed: 0.72 };
  let lastPointer = { x: 0, y: 0, active: false };

  let snowflakes = [];
  let skyStars = [];
  let treeSparkles = [];
  let garlandBulbs = [];
  let particles = [];
  let ornamentItems = [];

  // Grand Finale realistic upward camera tilt-up & firework-word explosions state
  const finale = {
    mode: "idle", // 'idle' | 'panning-up' | 'active' | 'panning-down'
    panProgress: 0,
    panStartTime: 0,
    panDuration: 2150,
    panOffsetY: 0,
    panScale: 1,
    rockets: [],
    sparks: [],
    wordSparks: [], // Firework particles that burst & crystallize into glowing Cyrillic words!
    flashes: [],    // Soft sky flash pulses on firework detonations
    sticker: {
      active: false,
      x: 0,
      y: 0,
      age: 0,
      size: 118,
      bounce: 0,
    },
    nextLaunchAt: 0,
    burstCount: 0,
    timers: [],
  };

  // Close-up cinematic camera dolly & snow-wiping state
  const closeup = {
    open: false,
    activeIndex: -1,
    revealed: false,
    wiping: false,
    prevX: 0,
    prevY: 0,
    lastHapticAt: 0,
    canvasW: 0,
    canvasH: 0,
    fxOffset: 44,
    gridPoints: [],
    clearedCount: 0,
    fxParticles: [],
    // Continuous rAF optical camera dolly state
    camMode: "idle", // 'idle' | 'zooming-in' | 'holding' | 'zooming-out'
    camStartTime: 0,
    camDuration: 1180,
    camProgress: 0,
    sourceX: 0,
    sourceY: 0,
    targetX: 0,
    targetY: 0,
    startScale: 0.12,
    targetZoom: 3.35,
  };

  function uvToScreen(u, v) {
    return {
      x: drawRect.x + u * drawRect.w,
      y: drawRect.y + v * drawRect.h,
    };
  }

  // =========================================================
  // 5. Bold, Unmistakable Glossy Pink Heart SVG + Canvas Path
  // =========================================================
  function createPinkHeartSVG(shadeIdx, uid) {
    const s = PINK_HEART_SHADES[shadeIdx % PINK_HEART_SHADES.length];
    return `
      <svg viewBox="0 0 80 86" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="phg-${uid}" cx="35%" cy="28%" r="72%" fx="30%" fy="22%">
            <stop offset="0%" stop-color="${s.light}" />
            <stop offset="46%" stop-color="${s.mid}" />
            <stop offset="100%" stop-color="${s.dark}" />
          </radialGradient>
          <linearGradient id="pcap-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff4be" />
            <stop offset="50%" stop-color="#f2b84b" />
            <stop offset="100%" stop-color="#9e6514" />
          </linearGradient>
        </defs>

        <!-- Hanging string, gold loop & ornament cap -->
        <line x1="40" y1="0" x2="40" y2="8" stroke="#ffe194" stroke-width="1.8" stroke-linecap="round" />
        <circle cx="40" cy="10.5" r="3.4" stroke="url(#pcap-${uid})" stroke-width="2" />
        <rect x="33.5" y="13.5" width="13" height="7" rx="2.5" fill="url(#pcap-${uid})" stroke="#7c4a0d" stroke-width="1.1" />

        <!-- Classic unmistakable plump heart silhouette -->
        <path
          d="M40 78.5
             C38.2 76.8 9.5 56.2 9.5 34.5
             C9.5 22.8 18.4 15.8 27.6 15.8
             C33.4 15.8 37.6 19.2 40 24.4
             C42.4 19.2 46.6 15.8 52.4 15.8
             C61.6 15.8 70.5 22.8 70.5 34.5
             C70.5 56.2 41.8 76.8 40 78.5 Z"
          fill="url(#phg-${uid})"
          stroke="${s.outline}"
          stroke-width="2.4"
          stroke-linejoin="round"
        />

        <!-- Inner luminous pink rim -->
        <path
          d="M40 74.2
             C36.8 71.2 13.5 53.2 13.5 34.8
             C13.5 25.4 20.6 19.6 27.8 19.6
             C32.5 19.6 36.6 22.5 40 28.4
             C43.4 22.5 47.5 19.6 52.2 19.6
             C59.4 19.6 66.5 25.4 66.5 34.8
             C66.5 53.2 43.2 71.2 40 74.2 Z"
          stroke="rgba(255, 224, 244, 0.5)"
          stroke-width="1.5"
        />

        <!-- Glossy glass specular highlights -->
        <path
          d="M22.5 26.5 C18.2 29.8 17.2 35.8 19.6 41.2"
          stroke="rgba(255, 255, 255, 0.9)"
          stroke-width="4.2"
          stroke-linecap="round"
        />
        <ellipse cx="27.2" cy="24.2" rx="3.1" ry="2.2" transform="rotate(-24 27.2 24.2)" fill="rgba(255,255,255,0.95)" />
        <ellipse cx="56.5" cy="25.8" rx="4.2" ry="2.6" transform="rotate(28 56.5 25.8)" fill="rgba(255,255,255,0.6)" />
        <path
          d="M57 47.5 C53 55.2 46.8 62.6 41.5 67.5"
          stroke="rgba(255, 228, 244, 0.42)"
          stroke-width="2.6"
          stroke-linecap="round"
        />
      </svg>
    `;
  }

  // Dedicated high-contrast Close-Up Pink Crystal Heart SVG:
  // Glossy specular highlights hug the outer rim, leaving a rich velvety deep-rose center for effortless reading
  function createCloseupPinkHeartSVG(shadeIdx, uid) {
    const s = PINK_HEART_SHADES[shadeIdx % PINK_HEART_SHADES.length];
    return `
      <svg viewBox="0 0 80 86" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <radialGradient id="cphg-${uid}" cx="50%" cy="46%" r="58%">
            <stop offset="0%" stop-color="#8b1152" />
            <stop offset="56%" stop-color="#c21d6d" />
            <stop offset="86%" stop-color="${s.mid}" />
            <stop offset="100%" stop-color="#ff7bc0" />
          </radialGradient>
          <linearGradient id="cpcap-${uid}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="#fff6cc" />
            <stop offset="50%" stop-color="#f3bc52" />
            <stop offset="100%" stop-color="#9e6412" />
          </linearGradient>
        </defs>

        <!-- Hanging string, gold loop & ornament cap -->
        <line x1="40" y1="0" x2="40" y2="8" stroke="#ffe49e" stroke-width="1.8" stroke-linecap="round" />
        <circle cx="40" cy="10.5" r="3.4" stroke="url(#cpcap-${uid})" stroke-width="2" />
        <rect x="33.5" y="13.5" width="13" height="7" rx="2.5" fill="url(#cpcap-${uid})" stroke="#7c4a0d" stroke-width="1.1" />

        <!-- Rich glowing pink heart body -->
        <path
          d="M40 78.5
             C38.2 76.8 9.5 56.2 9.5 34.5
             C9.5 22.8 18.4 15.8 27.6 15.8
             C33.4 15.8 37.6 19.2 40 24.4
             C42.4 19.2 46.6 15.8 52.4 15.8
             C61.6 15.8 70.5 22.8 70.5 34.5
             C70.5 56.2 41.8 76.8 40 78.5 Z"
          fill="url(#cphg-${uid})"
          stroke="${s.outline}"
          stroke-width="2.1"
          stroke-linejoin="round"
        />

        <!-- Luminous pink glass inner bevel -->
        <path
          d="M40 75.0
             C36.8 72.0 12.6 53.6 12.6 34.6
             C12.6 24.6 20.1 18.6 27.6 18.6
             C32.7 18.6 36.8 21.6 40 27.4
             C43.2 21.6 47.3 18.6 52.4 18.6
             C59.9 18.6 67.4 24.6 67.4 34.6
             C67.4 53.6 43.2 72.0 40 75.0 Z"
          stroke="rgba(255, 206, 236, 0.56)"
          stroke-width="1.4"
        />

        <!-- Subtle outer-edge glass shine (strictly along outer lobes, never crossing text!) -->
        <path
          d="M17.2 25.2 C13.8 28.8 13.0 34.0 14.5 39.2"
          stroke="rgba(255, 255, 255, 0.72)"
          stroke-width="2.4"
          stroke-linecap="round"
        />
        <ellipse cx="22.8" cy="20.6" rx="3.2" ry="1.6" transform="rotate(-18 22.8 20.6)" fill="rgba(255,255,255,0.75)" />
        <ellipse cx="57.4" cy="20.8" rx="3.4" ry="1.6" transform="rotate(18 57.4 20.8)" fill="rgba(255,255,255,0.52)" />
        <path
          d="M62.8 46.5 C58.8 55.4 50.6 64.2 42.6 70.6"
          stroke="rgba(255, 218, 240, 0.42)"
          stroke-width="1.8"
          stroke-linecap="round"
        />
      </svg>
    `;
  }

  // Exact matching heart silhouette path on canvas (viewBox 80x86 scaled to w x h)
  function traceHeartBodyPath(c, w, h) {
    const sx = w / 80;
    const sy = h / 86;
    c.beginPath();
    c.moveTo(40 * sx, 78.8 * sy);
    c.bezierCurveTo(38.2 * sx, 77.0 * sy, 9.2 * sx, 56.4 * sy, 9.2 * sx, 34.5 * sy);
    c.bezierCurveTo(9.2 * sx, 22.6 * sy, 18.2 * sx, 15.5 * sy, 27.6 * sx, 15.5 * sy);
    c.bezierCurveTo(33.4 * sx, 15.5 * sy, 37.6 * sx, 19.0 * sy, 40 * sx, 24.2 * sy);
    c.bezierCurveTo(42.4 * sx, 19.0 * sy, 46.6 * sx, 15.5 * sy, 52.4 * sx, 15.5 * sy);
    c.bezierCurveTo(61.8 * sx, 15.5 * sy, 70.8 * sx, 22.6 * sy, 70.8 * sx, 34.5 * sy);
    c.bezierCurveTo(70.8 * sx, 56.4 * sy, 41.8 * sx, 77.0 * sy, 40 * sx, 78.8 * sy);
    c.closePath();
  }

  // =========================================================
  // 6. Responsive Mobile-Safe Artwork & Overlay Layout
  // =========================================================
  // Pre-bake sharp, blurred (bokeh), and feathered viewport layers ONCE on resize (eliminates live blur!)
  function buildSceneCaches() {
    if (!sceneImgReady || width <= 0 || height <= 0) {
      cachesReady = false;
      return;
    }
    const cw = Math.round(width * dpr);
    const ch = Math.round(height * dpr);

    // 1. Sharp full-viewport scene (with blurred side echoes baked in ONCE!)
    sharpSceneCache.width = cw;
    sharpSceneCache.height = ch;
    const sc = sharpSceneCache.getContext("2d");
    sc.setTransform(dpr, 0, 0, dpr, 0, 0);
    sc.clearRect(0, 0, width, height);
    if (drawRect.x > 0 || drawRect.y > 0) {
      sc.save();
      const coverScale = Math.max(width / sceneImg.naturalWidth, height / sceneImg.naturalHeight);
      const ew = sceneImg.naturalWidth * coverScale;
      const eh = sceneImg.naturalHeight * coverScale;
      sc.filter = "blur(16px) brightness(0.82)";
      sc.drawImage(sceneImg, (width - ew) * 0.5, (height - eh) * 0.5, ew, eh);
      sc.restore();
    }
    sc.drawImage(sceneImg, drawRect.x, drawRect.y, drawRect.w, drawRect.h);

    // 2. Feathered scene for seamless sky pan
    featheredSceneCache.width = cw;
    featheredSceneCache.height = ch;
    const fc = featheredSceneCache.getContext("2d");
    fc.setTransform(dpr, 0, 0, dpr, 0, 0);
    fc.clearRect(0, 0, width, height);
    const srcFeather = featheredReady ? featheredSceneCanvas : sceneImg;
    if (drawRect.x > 0 || drawRect.y > 0) {
      fc.save();
      const coverScale = Math.max(width / sceneImg.naturalWidth, height / sceneImg.naturalHeight);
      const ew = sceneImg.naturalWidth * coverScale;
      const eh = sceneImg.naturalHeight * coverScale;
      fc.filter = "blur(16px) brightness(0.82)";
      fc.drawImage(srcFeather, (width - ew) * 0.5, (height - eh) * 0.5, ew, eh);
      fc.restore();
    }
    fc.drawImage(srcFeather, drawRect.x, drawRect.y, drawRect.w, drawRect.h);

    // 3. Downscaled soft-bokeh scene for buttery 60fps depth-of-field crossfade during camera zoom!
    const bw = Math.max(120, Math.round(width * 0.35));
    const bh = Math.max(180, Math.round(height * 0.35));
    bokehSceneCache.width = bw;
    bokehSceneCache.height = bh;
    const bc = bokehSceneCache.getContext("2d");
    bc.clearRect(0, 0, bw, bh);
    bc.filter = "blur(5px) brightness(0.56)";
    bc.drawImage(sharpSceneCache, 0, 0, bw, bh);
    bc.filter = "none";

    cachesReady = true;
  }

  function computeLayout() {
    width = appShell.clientWidth || window.innerWidth;
    height = appShell.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const imgAspect = sceneImgReady && sceneImg.naturalHeight > 0
      ? sceneImg.naturalWidth / sceneImg.naturalHeight
      : 9 / 16;
    const viewAspect = width / Math.max(1, height);

    if (viewAspect <= imgAspect) {
      const coverW = height * imgAspect;
      const maxAllowW = width * 1.12;
      const drawW = Math.min(coverW, maxAllowW);
      const drawH = drawW / imgAspect;
      drawRect = {
        x: (width - drawW) * 0.5,
        y: (height - drawH) * 0.5,
        w: drawW,
        h: drawH,
      };
    } else {
      const drawH = height;
      const drawW = drawH * imgAspect;
      drawRect = {
        x: (width - drawW) * 0.5,
        y: 0,
        w: drawW,
        h: drawH,
      };
    }

    buildSceneCaches();
    buildSceneEntities();
    buildOrnamentsDOM();
  }

  function buildSceneEntities() {
    // Extended starry night sky stars (for the seamless sky above the tree during fireworks finale)
    skyStars = Array.from({ length: 58 }, (_, i) => ({
      x: Math.random() * width,
      y: Math.random() * height * 0.85,
      r: i < 9 ? 2.6 + Math.random() * 2.6 : 0.7 + Math.random() * 1.35,
      isCross: i < 9,
      phase: Math.random() * Math.PI * 2,
      speed: 1.0 + Math.random() * 1.8,
    }));

    const snowCount = Math.min(60, Math.max(38, Math.round(width * 0.13)));
    snowflakes = Array.from({ length: snowCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.0 + Math.random() * 2.4,
      vy: 14 + Math.random() * 22,
      vx: -6 + Math.random() * 12,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 7 + Math.random() * 14,
      alpha: 0.28 + Math.random() * 0.56,
    }));

    treeSparkles = [];
    for (let i = 0; i < 82; i++) {
      const ny = Math.pow(Math.random(), 0.75);
      const v = 0.26 + ny * 0.52;
      const halfU = 0.04 + ny * 0.36;
      const nx = Math.random() * 2 - 1;
      const u = 0.505 + nx * halfU;
      const pos = uvToScreen(u, v);
      treeSparkles.push({
        x: pos.x,
        y: pos.y,
        ny,
        nx,
        r: 1.1 + Math.random() * 1.7,
        phase: Math.random() * Math.PI * 2,
        hueMix: Math.random(),
      });
    }

    garlandBulbs = GARLAND_BULB_COORDS.map(([u, v], i) => {
      const pos = uvToScreen(u, v);
      const ny = Math.max(0, Math.min(1, (v - 0.25) / 0.54));
      return {
        x: pos.x,
        y: pos.y,
        ny,
        r: Math.max(2.2, drawRect.w * 0.0085),
        phase: i * 0.74,
        speed: 2.0 + (i % 4) * 0.42,
      };
    });
  }

  function buildOrnamentsDOM() {
    ornamentsLayer.innerHTML = "";
    ornamentItems = [];

    const starPos = uvToScreen(STAR_UV.u, STAR_UV.v);
    const starBtn = document.createElement("button");
    starBtn.type = "button";
    starBtn.className = "star-hotspot";
    starBtn.setAttribute("aria-label", "Зажечь звезду и запустить сияние");
    starBtn.style.left = `${starPos.x}px`;
    starBtn.style.top = `${starPos.y}px`;
    starBtn.addEventListener("click", () => {
      triggerMagicWave(starPos.x, starPos.y);
    });
    ornamentsLayer.appendChild(starBtn);

    const scaleFactor = Math.min(1.12, Math.max(0.76, drawRect.w / 420));

    HEART_DATA.forEach((item, index) => {
      const pos = uvToScreen(item.u, item.v);
      const size = Math.round(item.size * scaleFactor);

      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "heart-ornament" + (litSet.has(index) ? " is-lit" : "");
      btn.style.left = `${pos.x - size / 2}px`;
      btn.style.top = `${pos.y - size * 0.28}px`;
      btn.style.width = `${size}px`;
      btn.style.height = `${Math.round(size * 1.08)}px`;
      btn.setAttribute("aria-label", `Розовое сердечко ${index + 1}`);
      btn.innerHTML = `<span class="heart-halo"></span>${createPinkHeartSVG(item.shade, `h-${index}`)}`;

      const state = {
        index,
        el: btn,
        x: pos.x,
        y: pos.y,
        size,
        angle: (Math.random() - 0.5) * 0.05,
        angularVel: 0,
        lastDeg: 999,
        phase: Math.random() * Math.PI * 2,
      };

      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        onHeartTap(state);
      });

      ornamentsLayer.appendChild(btn);
      ornamentItems.push(state);
    });
  }

  // Helper: draw a crisp 6-pointed miniature snowflake etched into the snow layer
  function drawSnowflakeCrystal(c, x, y, r, alpha) {
    c.save();
    c.translate(x, y);
    c.strokeStyle = `rgba(176, 206, 244, ${alpha})`;
    c.lineWidth = Math.max(0.8, r * 0.14);
    c.lineCap = "round";
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(0, -r);
      c.moveTo(0, -r * 0.56);
      c.lineTo(-r * 0.28, -r * 0.78);
      c.moveTo(0, -r * 0.56);
      c.lineTo(r * 0.28, -r * 0.78);
      c.stroke();
    }
    c.restore();
  }

  // =========================================================
  // 7. Close-Up Heart Zoom & Interactive Snow-Wiping Mechanic
  // =========================================================
  function setupSnowCanvas(alreadyRevealed) {
    const w = Math.max(200, Math.round(closeupHeartWrap.offsetWidth || Math.min(width * 0.92, 376)));
    const h = Math.max(215, Math.round(closeupHeartWrap.offsetHeight || (w * 86) / 80));
    closeup.canvasW = w;
    closeup.canvasH = h;

    snowScratchCanvas.width = Math.round(w * dpr);
    snowScratchCanvas.height = Math.round(h * dpr);
    snowScratchCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    snowScratchCtx.clearRect(0, 0, w, h);

    const pad = closeup.fxOffset;
    snowFxCanvas.width = Math.round((w + pad * 2) * dpr);
    snowFxCanvas.height = Math.round((h + pad * 2) * dpr);
    snowFxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    snowFxCtx.clearRect(0, 0, w + pad * 2, h + pad * 2);
    closeup.fxParticles = [];

    if (alreadyRevealed) {
      snowScratchCanvas.style.opacity = "0";
      snowScratchCanvas.classList.add("is-melted");
      closeup.revealed = true;
      closeupMessage.classList.add("is-revealed");
      wipeHint.hidden = true;
      closeupBackBtn.hidden = false;
      return;
    }

    snowScratchCanvas.style.opacity = "";
    snowScratchCanvas.classList.remove("is-melted");
    closeup.revealed = false;
    closeupMessage.classList.remove("is-revealed");
    wipeHint.hidden = false;
    closeupBackBtn.hidden = true;

    // Fast O(1) wipe-progress grid over the heart's interior text zone
    closeup.gridPoints = [];
    closeup.clearedCount = 0;
    const cols = 14;
    const rows = 12;
    snowScratchCtx.save();
    traceHeartBodyPath(snowScratchCtx, w, h);
    for (let r = 0; r < rows; r++) {
      for (let cIdx = 0; cIdx < cols; cIdx++) {
        const px = w * (0.2 + (cIdx / (cols - 1)) * 0.6);
        const py = h * (0.26 + (r / (rows - 1)) * 0.48);
        if (snowScratchCtx.isPointInPath(px * dpr, py * dpr)) {
          closeup.gridPoints.push({ x: px, y: py, cleared: false });
        }
      }
    }
    snowScratchCtx.restore();

    // Paint realistic sculpted winter snow & powdery frost crust inside the heart
    const c = snowScratchCtx;
    c.save();
    traceHeartBodyPath(c, w, h);
    c.clip();

    // 1. Crisp sunlit snow base with cool icy-sky underside shading (real winter snow!)
    const baseGrad = c.createLinearGradient(w * 0.25, h * 0.16, w * 0.72, h * 0.88);
    baseGrad.addColorStop(0, "#ffffff");
    baseGrad.addColorStop(0.45, "#f5f9ff");
    baseGrad.addColorStop(0.78, "#dceaff");
    baseGrad.addColorStop(1, "#bdd3f7");
    c.fillStyle = baseGrad;
    c.fillRect(0, 0, w, h);

    // 2. Sculpted 3D billowy snowdrifts (layered curved snowbanks with crisp white crests & icy-blue valleys)
    const drifts = [
      { y: 0.34, amp: 0.055, dir: 1, shadow: "rgba(156, 188, 238, 0.42)", top: "#ffffff" },
      { y: 0.50, amp: 0.065, dir: -1, shadow: "rgba(146, 180, 235, 0.45)", top: "#fbfdff" },
      { y: 0.66, amp: 0.055, dir: 1, shadow: "rgba(136, 172, 230, 0.48)", top: "#f4f8ff" },
      { y: 0.80, amp: 0.045, dir: -1, shadow: "rgba(128, 165, 226, 0.45)", top: "#edf4ff" },
    ];
    for (const d of drifts) {
      const yBase = h * d.y;
      const amp = h * d.amp * d.dir;

      // Soft icy shadow just above the ridge
      c.save();
      c.beginPath();
      c.moveTo(0, yBase);
      c.bezierCurveTo(w * 0.28, yBase - amp, w * 0.68, yBase + amp * 1.15, w, yBase - amp * 0.35);
      c.lineTo(w, h);
      c.lineTo(0, h);
      c.closePath();

      const dg = c.createLinearGradient(0, yBase - Math.abs(amp), 0, yBase + h * 0.16);
      dg.addColorStop(0, d.top);
      dg.addColorStop(0.55, "#edf5ff");
      dg.addColorStop(1, "#cee0fa");
      c.fillStyle = dg;
      c.shadowColor = d.shadow;
      c.shadowBlur = 10;
      c.shadowOffsetY = -4;
      c.fill();

      // Bright sunlit snow ridge highlight
      c.shadowBlur = 0;
      c.shadowOffsetY = 0;
      c.strokeStyle = "rgba(255, 255, 255, 0.95)";
      c.lineWidth = 2.6;
      c.beginPath();
      c.moveTo(0, yBase + 1);
      c.bezierCurveTo(w * 0.28, yBase - amp + 1, w * 0.68, yBase + amp * 1.15 + 1, w, yBase - amp * 0.35 + 1);
      c.stroke();
      c.restore();
    }

    // 3. Soft piled snow pillows on the upper two lobes of the heart
    const mounds = [
      { x: 0.28, y: 0.25, rx: 0.16, ry: 0.085 },
      { x: 0.72, y: 0.25, rx: 0.16, ry: 0.085 },
      { x: 0.48, y: 0.38, rx: 0.22, ry: 0.09 },
      { x: 0.34, y: 0.56, rx: 0.18, ry: 0.08 },
      { x: 0.62, y: 0.58, rx: 0.19, ry: 0.085 },
    ];
    for (const m of mounds) {
      const mx = w * m.x;
      const my = h * m.y;
      const mr = w * m.rx;
      const mg = c.createRadialGradient(mx, my - mr * 0.25, 2, mx, my, mr);
      mg.addColorStop(0, "rgba(255, 255, 255, 0.96)");
      mg.addColorStop(0.65, "rgba(244, 249, 255, 0.55)");
      mg.addColorStop(1, "rgba(205, 224, 252, 0)");
      c.fillStyle = mg;
      c.beginPath();
      c.ellipse(mx, my, w * m.rx, h * m.ry, 0, 0, Math.PI * 2);
      c.fill();
    }

    // 4. Crisp powdery snow micro-grain (900 fine crystalline snow particles — fast setup!)
    for (let i = 0; i < 900; i++) {
      const gx = w * (0.1 + Math.random() * 0.8);
      const gy = h * (0.16 + Math.random() * 0.72);
      const gr = 0.55 + Math.random() * 1.45;
      const rnd = i % 5;
      if (rnd === 0) {
        c.fillStyle = "rgba(154, 186, 236, 0.46)";
      } else if (rnd === 1) {
        c.fillStyle = "rgba(218, 236, 255, 0.75)";
      } else {
        c.fillStyle = "rgba(255, 255, 255, 0.96)";
      }
      c.beginPath();
      c.arc(gx, gy, gr, 0, Math.PI * 2);
      c.fill();
    }

    // 5. Delicate 6-pointed frost snowflakes etched gently into the snow
    const flakeSpots = [
      [0.27, 0.31, 10], [0.71, 0.30, 9], [0.49, 0.45, 12],
      [0.32, 0.52, 8.5], [0.66, 0.53, 9.5], [0.44, 0.65, 10],
      [0.57, 0.71, 8],
    ];
    for (const [fx, fy, fr] of flakeSpots) {
      drawSnowflakeCrystal(c, w * fx, h * fy, fr * (w / 350), 0.58);
    }

    // 6. Diamond sunlight sparkles glinting on the fresh powder
    for (let i = 0; i < 18; i++) {
      const sx = w * (0.18 + Math.random() * 0.64);
      const sy = h * (0.21 + Math.random() * 0.58);
      const sr = 3.0 + Math.random() * 4.2;
      c.fillStyle = i % 3 === 0 ? "rgba(255, 238, 250, 0.98)" : "rgba(255, 255, 255, 0.98)";
      c.beginPath();
      c.moveTo(sx, sy - sr);
      c.quadraticCurveTo(sx, sy, sx + sr, sy);
      c.quadraticCurveTo(sx, sy, sx, sy + sr);
      c.quadraticCurveTo(sx, sy, sx - sr, sy);
      c.quadraticCurveTo(sx, sy, sx, sy - sr);
      c.fill();
    }

    // 7. Thick snowy-icy inner rim shadow + bright frosted top edge
    traceHeartBodyPath(c, w, h);
    c.strokeStyle = "rgba(148, 182, 236, 0.55)";
    c.lineWidth = 7;
    c.stroke();
    c.strokeStyle = "rgba(255, 255, 255, 0.96)";
    c.lineWidth = 2.5;
    c.stroke();

    c.restore();
  }

  function spawnBrushedSnow(x, y, vx, vy) {
    const pad = closeup.fxOffset;
    const count = 6;
    for (let i = 0; i < count; i++) {
      closeup.fxParticles.push({
        x: x + pad + (Math.random() - 0.5) * 24,
        y: y + pad + (Math.random() - 0.5) * 24,
        vx: vx * 0.16 + (Math.random() - 0.5) * 72,
        vy: vy * 0.12 - 18 + Math.random() * 58,
        life: 0,
        maxLife: 0.5 + Math.random() * 0.45,
        size: 1.8 + Math.random() * 4.4,
        color: i === 0 ? "#d9ecff" : "#ffffff",
        isHeart: false,
        rot: 0,
      });
    }
  }

  function spawnRevealBurst() {
    const pad = closeup.fxOffset;
    const cx = closeup.canvasW * 0.5 + pad;
    const cy = closeup.canvasH * 0.46 + pad;
    const colors = ["#ff72bd", "#ffc0e6", "#ffe79b", "#ffffff"];
    for (let i = 0; i < 34; i++) {
      const a = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.35;
      const spd = 70 + Math.random() * 145;
      const isHeart = i % 2 === 0;
      closeup.fxParticles.push({
        x: cx + Math.cos(a) * 28,
        y: cy + Math.sin(a) * 24,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 26,
        life: 0,
        maxLife: 0.85 + Math.random() * 0.6,
        size: isHeart ? 7 + Math.random() * 5 : 2.2 + Math.random() * 3.0,
        color: colors[i % colors.length],
        isHeart,
        rot: (Math.random() - 0.5) * 0.7,
      });
    }
  }

  function eraseSnowAt(x, y, prevX, prevY) {
    if (closeup.revealed) return;

    const c = snowScratchCtx;
    const brushR = Math.max(26, closeup.canvasW * 0.085);
    const brushD = brushR * 2;
    const dx = x - prevX;
    const dy = y - prevY;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(1, Math.ceil(dist / 8));

    c.save();
    c.globalCompositeOperation = "destination-out";

    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const ix = prevX + dx * t;
      const iy = prevY + dy * t;

      // Ultra-fast pre-baked soft powdery brush stamp (zero gradient allocations!)
      c.drawImage(snowBrushCanvas, ix - brushR, iy - brushR, brushD, brushD);

      // Organic irregular powdery crumbs along the wiped edge
      if (s % 2 === 0) {
        c.fillStyle = "rgba(0, 0, 0, 0.72)";
        for (let k = 0; k < 3; k++) {
          const a = Math.random() * Math.PI * 2;
          const rOff = brushR * (0.65 + Math.random() * 0.45);
          const nibR = 2.5 + Math.random() * 4.8;
          c.beginPath();
          c.arc(ix + Math.cos(a) * rOff, iy + Math.sin(a) * rOff, nibR, 0, Math.PI * 2);
          c.fill();
        }
      }

      // Update wipe-progress grid points
      const hitR2 = (brushR * 0.84) * (brushR * 0.84);
      for (const pt of closeup.gridPoints) {
        if (!pt.cleared) {
          const px = pt.x - ix;
          const py = pt.y - iy;
          if (px * px + py * py <= hitR2) {
            pt.cleared = true;
            closeup.clearedCount++;
          }
        }
      }
    }
    c.restore();

    spawnBrushedSnow(x, y, dx, dy);
    if (dist > 3) playSnowWipeSound();

    const now = performance.now();
    if (now - closeup.lastHapticAt > 125) {
      closeup.lastHapticAt = now;
      haptic("selection");
    }

    // Check reveal threshold (~55% of interior text area cleared)
    const total = closeup.gridPoints.length;
    if (total > 0 && closeup.clearedCount / total >= 0.55) {
      revealCloseupHeart();
    }
  }

  function revealCloseupHeart() {
    if (closeup.revealed) return;
    closeup.revealed = true;
    closeup.wiping = false;

    snowScratchCanvas.style.opacity = "";
    snowScratchCanvas.classList.add("is-melted");
    closeupMessage.style.opacity = "1";
    closeupMessage.classList.add("is-revealed");
    wipeHint.hidden = true;
    closeupBackBtn.hidden = false;

    haptic("success");
    playSparkleArpeggio();
    spawnRevealBurst();

    // Light up the heart on the tree & increment counter!
    const idx = closeup.activeIndex;
    if (idx >= 0) {
      const newlyLit = !litSet.has(idx);
      litSet.add(idx);
      if (ornamentItems[idx]) {
        ornamentItems[idx].el.classList.add("is-lit");
      }
      updateCounter(newlyLit);
    }
  }

  // Smooth cinematic sine ease-in-out (continuous forward camera motion, zero jerk or bounce)
  function easeInOutSine(t) {
    return -(Math.cos(Math.PI * Math.max(0, Math.min(1, t))) - 1) * 0.5;
  }

  // Applies exact pixel-locked exponential optical dolly-zoom for progress p in [0..1]
  function applyCinematicCamera(p) {
    const clamped = Math.max(0, Math.min(1, p));
    const eased = easeInOutSine(clamped);

    // 1. Exponential optical camera zoom (constant perceived speed in 3D space)
    const zoom = Math.pow(closeup.targetZoom, eased);

    // 2. Straight-line target path from exact branch spot -> screen center (zero drift!)
    const curX = closeup.sourceX + (closeup.targetX - closeup.sourceX) * eased;
    const curY = closeup.sourceY + (closeup.targetY - closeup.sourceY) * eased;

    // 3. Background scene locked mathematically to (sourceX, sourceY) — pure GPU transform + pre-baked bokeh blend!
    const camTx = curX - closeup.sourceX * zoom;
    const camTy = curY - closeup.sourceY * zoom;
    sceneStage.style.transform = `translate3d(${camTx.toFixed(2)}px, ${camTy.toFixed(2)}px, 0px) scale(${zoom.toFixed(4)})`;
    bokehAlpha = eased;

    // 4. Target close-up heart grows exponentially from exact ornament size -> 1.0 with zero rotation/distortion
    const heartScale = closeup.startScale * Math.pow(1 / closeup.startScale, eased);
    const heartDx = curX - closeup.targetX;
    const heartDy = curY - closeup.targetY;
    closeupHeartWrap.style.transform = `translate3d(${heartDx.toFixed(2)}px, ${heartDy.toFixed(2)}px, 0px) scale(${heartScale.toFixed(4)})`;

    // 5. Snow materializes to 100% opaque BEFORE the hidden text turns visible underneath,
    // so letters NEVER peek through during zoom-in or zoom-out!
    if (!closeup.revealed) {
      const snowFade = Math.max(0, Math.min(1, (eased - 0.1) / 0.56));
      snowScratchCanvas.style.opacity = snowFade.toFixed(3);
      closeupMessage.style.opacity = eased >= 0.72 ? "1" : "0";
    } else {
      snowScratchCanvas.style.opacity = "0";
      const msgFade = Math.max(0, Math.min(1, (eased - 0.38) / 0.44));
      closeupMessage.style.opacity = msgFade.toFixed(3);
    }

    // 6. Soft background vignette & late-arriving HUD controls (nothing clutters the zoom flight)
    closeupOverlay.style.setProperty("--vignette-alpha", (eased * 0.96).toFixed(3));
    const uiAlpha = Math.max(0, Math.min(1, (eased - 0.72) / 0.28));
    closeupOverlay.style.setProperty("--ui-alpha", uiAlpha.toFixed(3));
  }

  function updateCinematicCamera(now) {
    if (closeup.camMode === "idle" || closeup.camMode === "holding") return;

    const elapsed = now - closeup.camStartTime;
    const rawT = Math.max(0, Math.min(1, elapsed / closeup.camDuration));

    if (closeup.camMode === "zooming-in") {
      closeup.camProgress = rawT;
      applyCinematicCamera(rawT);
      if (rawT >= 1) {
        closeup.camMode = "holding";
        closeupOverlay.classList.add("is-interactive");
      }
    } else if (closeup.camMode === "zooming-out") {
      closeup.camProgress = 1 - rawT;
      applyCinematicCamera(closeup.camProgress);
      if (rawT >= 1) {
        closeup.camMode = "idle";
        closeup.camProgress = 0;
        bokehAlpha = 0;
        sceneStage.style.transform = "translate3d(0px, 0px, 0px) scale(1)";
        closeupHeartWrap.style.transform = "";
        appShell.classList.remove("is-zoomed");
        closeupOverlay.classList.remove("is-interactive");
        closeupOverlay.hidden = true;
        if (ornamentItems[closeup.activeIndex]) {
          ornamentItems[closeup.activeIndex].el.classList.remove("is-zoom-source");
        }
        checkFinaleToast();
      }
    }
  }

  // Dynamically guarantees that title & wish NEVER overflow outside the heart boundaries on any screen width
  function fitCloseupText() {
    closeupTitle.style.fontSize = "";
    closeupText.style.fontSize = "";

    let textFs = parseFloat(getComputedStyle(closeupText).fontSize) || 13.5;
    let titleFs = parseFloat(getComputedStyle(closeupTitle).fontSize) || 21;
    let guard = 0;

    while (
      guard < 14 &&
      (closeupMessage.scrollHeight > closeupMessage.clientHeight + 1 ||
        closeupMessage.scrollWidth > closeupMessage.clientWidth + 1)
    ) {
      textFs = Math.max(10.5, textFs - 0.5);
      titleFs = Math.max(16, titleFs - 0.6);
      closeupText.style.fontSize = `${textFs.toFixed(1)}px`;
      closeupTitle.style.fontSize = `${titleFs.toFixed(1)}px`;
      guard++;
    }
  }

  function openHeartCloseup(item) {
    if (closeup.camMode !== "idle" || finale.mode !== "idle") return;

    const data = HEART_DATA[item.index];
    const alreadyRevealed = litSet.has(item.index);

    ornamentItems.forEach((o) => o.el.classList.remove("is-zoom-source"));

    closeup.open = true;
    closeup.activeIndex = item.index;

    // Measure exact screen center of the tapped ornament BEFORE zooming
    const ornRect = item.el.getBoundingClientRect();
    closeup.sourceX = ornRect.left + ornRect.width * 0.5;
    closeup.sourceY = ornRect.top + ornRect.height * 0.5;

    // Populate close-up high-contrast pink crystal heart & hidden message
    closeupHeartBg.innerHTML = createCloseupPinkHeartSVG(data.shade, `closeup-${item.index}`);
    closeupIndex.textContent = `${item.index + 1} из ${HEART_DATA.length}`;
    closeupTitle.textContent = data.title;
    closeupText.textContent = data.wish;
    closeupMessage.style.opacity = "0";

    // Unhide overlay at rest (transform cleared) to measure exact centered target position
    closeupOverlay.classList.remove("is-interactive");
    closeupHeartWrap.style.transform = "none";
    closeupOverlay.hidden = false;

    // Auto-fit text strictly inside the safe heart belly while layout is at full unscaled size
    fitCloseupText();

    const wrapRect = closeupHeartWrap.getBoundingClientRect();
    closeup.targetX = wrapRect.left + wrapRect.width * 0.5;
    closeup.targetY = wrapRect.top + wrapRect.height * 0.5;
    closeup.startScale = Math.max(0.08, ornRect.width / Math.max(200, wrapRect.width));

    // Paint crisp snow canvas at exact full unscaled size
    setupSnowCanvas(alreadyRevealed);

    // Lock frame 0 identically onto the tapped ornament, swap seamlessly, and begin slow cinematic dolly-in
    applyCinematicCamera(0);
    item.el.classList.add("is-zoom-source");
    appShell.classList.add("is-zoomed");

    closeup.camMode = "zooming-in";
    closeup.camDuration = 1180;
    closeup.camStartTime = performance.now();
  }

  function closeHeartCloseup() {
    if (!closeup.open || closeup.camMode === "zooming-out") return;
    closeup.open = false;
    closeup.wiping = false;
    closeupHeartWrap.classList.remove("is-wiping");
    closeupOverlay.classList.remove("is-interactive");
    haptic("selection");

    // Smooth reverse camera dolly straight back onto the exact branch
    const currentP = Math.max(0.01, closeup.camProgress);
    closeup.camMode = "zooming-out";
    closeup.camDuration = Math.max(520, Math.round(860 * currentP));
    closeup.camStartTime = performance.now() - (1 - currentP) * closeup.camDuration;
  }

  function getSnowCoords(e) {
    const rect = snowScratchCanvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? closeup.canvasW / rect.width : 1;
    const scaleY = rect.height > 0 ? closeup.canvasH / rect.height : 1;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  snowScratchCanvas.addEventListener("pointerdown", (e) => {
    if (!closeup.open || closeup.revealed || closeup.camMode !== "holding") return;
    e.preventDefault();
    snowScratchCanvas.setPointerCapture(e.pointerId);
    const pt = getSnowCoords(e);
    closeup.wiping = true;
    closeupHeartWrap.classList.add("is-wiping");
    closeup.prevX = pt.x;
    closeup.prevY = pt.y;
    eraseSnowAt(pt.x, pt.y, pt.x, pt.y);
  });

  snowScratchCanvas.addEventListener("pointermove", (e) => {
    if (!closeup.wiping || closeup.revealed) return;
    e.preventDefault();
    const pt = getSnowCoords(e);
    eraseSnowAt(pt.x, pt.y, closeup.prevX, closeup.prevY);
    closeup.prevX = pt.x;
    closeup.prevY = pt.y;
  });

  function stopWiping() {
    closeup.wiping = false;
    closeupHeartWrap.classList.remove("is-wiping");
  }
  snowScratchCanvas.addEventListener("pointerup", stopWiping);
  snowScratchCanvas.addEventListener("pointercancel", stopWiping);

  closeupClose.addEventListener("click", closeHeartCloseup);
  closeupBackBtn.addEventListener("click", closeHeartCloseup);
  closeupOverlay.addEventListener("click", (e) => {
    if (e.target === closeupOverlay && closeup.camMode === "holding") closeHeartCloseup();
  });

  // =========================================================
  // 8. Particles & Tree Interactions
  // =========================================================
  function spawnBurst(x, y, count = 20) {
    const colors = ["#ff72bd", "#ffb4df", "#ffe596", "#ffffff"];
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
      const speed = 42 + Math.random() * 110;
      const isHeart = i % 2 === 0;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 26,
        life: 0,
        maxLife: 0.78 + Math.random() * 0.58,
        size: isHeart ? 5.8 + Math.random() * 4.2 : 1.7 + Math.random() * 2.4,
        color: colors[i % colors.length],
        isHeart,
        rot: (Math.random() - 0.5) * 0.7,
      });
    }
  }

  function spawnTrailSparkle(x, y) {
    const colors = ["#ff88c8", "#ffe699", "#ffffff"];
    particles.push({
      x: x + (Math.random() - 0.5) * 10,
      y: y + (Math.random() - 0.5) * 10,
      vx: (Math.random() - 0.5) * 24,
      vy: -14 - Math.random() * 24,
      life: 0,
      maxLife: 0.52 + Math.random() * 0.34,
      size: 1.7 + Math.random() * 2.4,
      color: colors[Math.floor(Math.random() * colors.length)],
      isHeart: Math.random() < 0.35,
      rot: (Math.random() - 0.5) * 0.6,
    });
  }

  function drawMiniHeart(c, x, y, size, color, alpha, rot) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath();
    const s = size * 0.52;
    c.moveTo(0, s * 0.95);
    c.bezierCurveTo(-s * 1.45, -s * 0.05, -s * 1.15, -s * 1.35, 0, -s * 0.42);
    c.bezierCurveTo(s * 1.15, -s * 1.35, s * 1.45, -s * 0.05, 0, s * 0.95);
    c.fill();
    c.restore();
  }

  function onHeartTap(item) {
    haptic("light");
    const pitch = 0.92 + (item.index % 6) * 0.035;
    playSfx("heartTap", 0.42, pitch);
    item.angularVel += (Math.random() > 0.5 ? 1 : -1) * (4.0 + Math.random() * 1.8);
    spawnBurst(item.x, item.y + item.size * 0.25, 16);
    openHeartCloseup(item);
  }

  function updateCounter(shouldBump) {
    litCounterEl.textContent = `${litSet.size} / ${HEART_DATA.length}`;
    if (shouldBump) {
      progressPill.classList.remove("bump");
      void progressPill.offsetWidth;
      progressPill.classList.add("bump");
      setTimeout(() => progressPill.classList.remove("bump"), 300);
    }
  }

  // =========================================================
  // 8b. Grand Finale: Realistic Camera Tilt-Up + Firework-Formed Words!
  // =========================================================
  function playFireworkPop(big = false) {
    const rate = 0.9 + Math.random() * 0.22;
    playSfx("fireworkBurst", big ? 0.5 : 0.36, rate);
  }

  // Samples crisp target pixel coordinates for a word rendered on an offscreen canvas
  function sampleWordPoints(text, centerX, centerY, fontSize) {
    const off = document.createElement("canvas");
    const padX = Math.max(24, width * 0.06);
    const maxW = Math.max(200, width - padX * 2);
    off.width = Math.ceil(width);
    off.height = Math.ceil(fontSize * 1.9);
    const oc = off.getContext("2d");

    // Auto-fit font size so the word never clips on narrow 360px phones
    let fs = fontSize;
    oc.font = `700 ${fs}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    while (oc.measureText(text).width > maxW && fs > 18) {
      fs -= 2;
      oc.font = `700 ${fs}px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif`;
    }

    oc.fillStyle = "#ffffff";
    oc.textAlign = "center";
    oc.textBaseline = "middle";
    oc.fillText(text, off.width * 0.5, off.height * 0.5);

    const imgData = oc.getImageData(0, 0, off.width, off.height).data;
    const step = Math.max(3.4, Math.min(4.2, width / 102));
    const pts = [];
    const offsetY = centerY - off.height * 0.5;

    for (let y = 0; y < off.height; y += step) {
      const iy = Math.round(y);
      for (let x = 0; x < off.width; x += step) {
        const ix = Math.round(x);
        const alpha = imgData[(iy * off.width + ix) * 4 + 3];
        if (alpha > 115) {
          pts.push({
            tx: x + (centerX - off.width * 0.5),
            ty: y + offsetY,
          });
        }
      }
    }
    return pts;
  }

  // Launch a special word-forming firework rocket that explodes right into glowing letters!
  function launchWordFirework(text, targetYRatio, fontSize, colors, startXRatio = 0.5) {
    const tx = width * 0.5;
    const ty = height * targetYRatio;
    const sx = width * startXRatio;
    const sy = height * 0.92;
    playSfx("fireworkRocket", 0.32, 0.96 + Math.random() * 0.14);

    finale.rockets.push({
      x: sx,
      y: sy,
      sx,
      sy,
      tx,
      ty,
      progress: 0,
      duration: 0.72,
      colors,
      isWord: true,
      wordText: text,
      wordFontSize: fontSize,
      isHeart: false,
      trail: [],
    });
  }

  // Launch a special firework rocket that bursts open into our glowing festive apple sticker!
  function launchStickerFirework(targetYRatio) {
    const tx = width * 0.5;
    const ty = height * targetYRatio;
    playSfx("fireworkRocket", 0.34, 1.08);
    finale.rockets.push({
      x: tx,
      y: height * 0.92,
      sx: tx,
      sy: height * 0.92,
      tx,
      ty,
      progress: 0,
      duration: 0.68,
      colors: ["#ff66b8", "#ffe496", "#ffb8e2", "#ffffff"],
      isWord: false,
      isSticker: true,
      isHeart: false,
      trail: [],
    });
  }

  function launchFirework(targetX, targetY, forceHeart = false) {
    // Keep ambient fireworks framing the sides/edges so the glowing spark words stay crystal clear!
    let tx = targetX;
    let ty = targetY;
    if (tx == null) {
      const leftSide = finale.burstCount % 2 === 0;
      tx = leftSide
        ? width * (0.14 + Math.random() * 0.2)
        : width * (0.66 + Math.random() * 0.2);
    }
    if (ty == null) {
      ty = height * (0.12 + Math.random() * 0.44);
    }
    const sx = tx + (Math.random() - 0.5) * 55;
    const sy = height * 0.92;
    const palettes = [
      ["#ff6ab8", "#ffc2e4", "#ffffff"],
      ["#ffe28a", "#ffb86c", "#fff9e0"],
      ["#d49eff", "#ff84cc", "#f5e6ff"],
      ["#ff7ca8", "#ffe49e", "#ffffff"],
    ];
    const colors = palettes[finale.burstCount % palettes.length];
    finale.burstCount++;

    finale.rockets.push({
      x: sx,
      y: sy,
      sx,
      sy,
      tx,
      ty,
      progress: 0,
      duration: 0.64 + Math.random() * 0.22,
      colors,
      isWord: false,
      isHeart: forceHeart || finale.burstCount % 3 === 0,
      trail: [],
    });
  }

  function explodeFirework(r) {
    playFireworkPop(r.isWord || r.isSticker);
    haptic(r.isWord || r.isSticker ? "medium" : "light");

    // Soft sky flash at detonation point
    finale.flashes.push({
      x: r.tx,
      y: r.ty,
      r: r.isWord || r.isSticker ? Math.min(width * 0.48, 210) : 115,
      color: r.colors[0],
      life: 0,
      maxLife: r.isWord || r.isSticker ? 0.66 : 0.38,
    });

    if (r.isSticker) {
      // Bloom the edited apple sticker right out of the glowing firework detonation + cute squeak!
      setTimeout(() => playSfx("appleSqueak", 0.48, 1.04), 120);
      finale.sticker.active = true;
      finale.sticker.x = r.tx;
      finale.sticker.y = r.ty;
      finale.sticker.age = 0;
      finale.sticker.size = Math.min(132, Math.max(96, width * 0.3));
      finale.sticker.bounce = 0;

      // Dazzling pink-and-gold firework halo ring bursting out around the apple sticker
      const ringCount = 58;
      for (let i = 0; i < ringCount; i++) {
        const a = (Math.PI * 2 * i) / ringCount + (Math.random() - 0.5) * 0.1;
        const spd = (88 + Math.random() * 110) * (i % 3 === 0 ? 0.65 : 1.0);
        finale.sparks.push({
          x: r.tx,
          y: r.ty,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 1.3 + Math.random() * 0.55,
          size: 1.9 + Math.random() * 1.6,
          color: r.colors[i % r.colors.length],
          drag: 0.955,
          gravity: 42,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
      return;
    }

    if (r.isWord) {
      // 1. Sample exact pixel points for the Cyrillic word
      const pts = sampleWordPoints(r.wordText, r.tx, r.ty, r.wordFontSize);

      // 2. Every letter spark explodes outward from detonation (tx, ty) and smoothly crystallizes into its letter!
      for (let i = 0; i < pts.length; i++) {
        const pt = pts[i];
        const dx = pt.tx - r.tx;
        const dy = pt.ty - r.ty;
        const dist = Math.hypot(dx, dy) || 1;
        const burstSpd = 110 + Math.min(260, dist * 1.9) + Math.random() * 75;
        const angle = Math.atan2(dy, dx) + (Math.random() - 0.5) * 0.55;

        finale.wordSparks.push({
          x: r.tx,
          y: r.ty,
          tx: pt.tx,
          ty: pt.ty,
          vx: Math.cos(angle) * burstSpd,
          vy: Math.sin(angle) * burstSpd,
          age: 0,
          settleTime: 0.42 + Math.random() * 0.26,
          size: 1.55 + Math.random() * 1.05,
          color: r.colors[i % r.colors.length],
          twinklePhase: Math.random() * Math.PI * 2,
          shedCooldown: 0.9 + Math.random() * 2.4,
        });
      }

      // 3. Plus a real outer firework shell ring bursting around the forming word!
      const shellCount = 46;
      for (let i = 0; i < shellCount; i++) {
        const a = (Math.PI * 2 * i) / shellCount + (Math.random() - 0.5) * 0.14;
        const spd = 95 + Math.random() * 115;
        finale.sparks.push({
          x: r.tx,
          y: r.ty,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 1.15 + Math.random() * 0.55,
          size: 1.7 + Math.random() * 1.5,
          color: r.colors[i % r.colors.length],
          drag: 0.955,
          gravity: 54,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
      return;
    }

    if (r.isHeart) {
      const count = 42;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count;
        const hx = 16 * Math.pow(Math.sin(a), 3);
        const hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a));
        const scale = 4.4 + Math.random() * 0.7;
        finale.sparks.push({
          x: r.tx,
          y: r.ty,
          vx: hx * scale,
          vy: hy * scale,
          life: 0,
          maxLife: 1.3 + Math.random() * 0.5,
          size: 2.0 + Math.random() * 1.3,
          color: r.colors[i % r.colors.length],
          drag: 0.962,
          gravity: 36,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
    } else {
      const count = 48;
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.14;
        const ring = i % 3 === 0 ? 0.56 : 1.0;
        const spd = (64 + Math.random() * 82) * ring;
        finale.sparks.push({
          x: r.tx,
          y: r.ty,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          life: 0,
          maxLife: 1.15 + Math.random() * 0.6,
          size: 1.7 + Math.random() * 1.6,
          color: r.colors[i % r.colors.length],
          drag: 0.965,
          gravity: 48,
          twinklePhase: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  function clearFinaleTimers() {
    for (const id of finale.timers) clearTimeout(id);
    finale.timers = [];
  }

  function startGrandFinale() {
    if (finale.mode !== "idle") return;
    clearFinaleTimers();

    finaleShown = true;
    finale.mode = "panning-up";
    finale.panStartTime = performance.now();
    finale.panDuration = 2200; // slow realistic cinema crane tilt-up!
    finale.burstCount = 0;
    finale.rockets = [];
    finale.sparks = [];
    finale.wordSparks = [];
    finale.flashes = [];
    finale.sticker.active = false;
    finale.sticker.age = 0;
    finale.nextLaunchAt = performance.now() + 5600;

    appShell.classList.add("is-finale");
    finaleOverlay.hidden = false;
    finaleOverlay.classList.remove("is-visible");

    // Shimmer wave races up the tree with festive sleigh bells as the camera begins tilting skyward!
    haptic("success");
    playSfx("sleighBells", 0.46, 1.0);
    playSfx("reveal", 0.34, 1.02);
    shimmerWave.active = true;
    shimmerWave.progress = -0.15;

    // Choreographed 4-volley firework sequence:
    // 1) ХОРОШЕГО  2) НОВОГО ГОДА  3) ЛЕСЯ  4) Edited Apple Sticker bursting out of pink-gold fireworks!
    const fs1 = Math.min(43, Math.max(28, width * 0.108));
    const fs2 = Math.min(38, Math.max(24, width * 0.095));
    const fs3 = Math.min(54, Math.max(34, width * 0.135));

    // Rocket 1 -> explodes into "ХОРОШЕГО"
    finale.timers.push(setTimeout(() => {
      if (finale.mode === "panning-up" || finale.mode === "active") {
        launchWordFirework("ХОРОШЕГО", 0.175, fs1, ["#ffe69b", "#ffd278", "#fff9e6"], 0.44);
      }
    }, 1600));

    // Rocket 2 -> explodes into "НОВОГО  ГОДА"
    finale.timers.push(setTimeout(() => {
      if (finale.mode === "panning-up" || finale.mode === "active") {
        launchWordFirework("НОВОГО  ГОДА", 0.27, fs2, ["#ffbee4", "#ffe49e", "#ffffff"], 0.56);
      }
    }, 2420));

    // Rocket 3 -> explodes into "ЛЕСЯ" (no heart!)
    finale.timers.push(setTimeout(() => {
      if (finale.mode === "panning-up" || finale.mode === "active") {
        launchWordFirework("ЛЕСЯ", 0.385, fs3, ["#ff66b8", "#ffb8e2", "#ffe8a3", "#ffffff"], 0.5);
      }
    }, 3250));

    // Rocket 4 -> explodes right below "ЛЕСЯ" and blooms our edited glowing apple sticker!
    finale.timers.push(setTimeout(() => {
      if (finale.mode === "panning-up" || finale.mode === "active") {
        launchStickerFirework(0.555);
      }
    }, 4100));

    // Side celebratory fireworks + return button fade-in
    finale.timers.push(setTimeout(() => {
      if (finale.mode === "active") {
        launchFirework(width * 0.18, height * 0.19, false);
        launchFirework(width * 0.82, height * 0.21, false);
        finaleOverlay.classList.add("is-visible");
      }
    }, 5100));
  }

  function exitGrandFinale() {
    if (finale.mode !== "active" && finale.mode !== "panning-up") return;
    haptic("selection");
    clearFinaleTimers();
    finaleOverlay.classList.remove("is-visible");
    const curP = Math.max(0.01, finale.panProgress);
    finale.mode = "panning-down";
    finale.panDuration = Math.max(850, Math.round(1650 * curP));
    finale.panStartTime = performance.now() - (1 - curP) * finale.panDuration;
  }

  // Smooth S-curve cubic camera tilt ease (slow cinematic start, smooth glide, gentle natural settle)
  function easeCinemaTilt(t) {
    const x = Math.max(0, Math.min(1, t));
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  }

  function updateGrandFinale(now, dt) {
    if (finale.mode === "panning-up") {
      const rawT = Math.max(0, Math.min(1, (now - finale.panStartTime) / finale.panDuration));
      finale.panProgress = rawT;
      if (rawT >= 1) {
        finale.mode = "active";
      }
    } else if (finale.mode === "panning-down") {
      const rawT = Math.max(0, Math.min(1, (now - finale.panStartTime) / finale.panDuration));
      finale.panProgress = 1 - rawT;
      if (rawT >= 1) {
        finale.mode = "idle";
        finale.panProgress = 0;
        finale.panOffsetY = 0;
        finale.panScale = 1;
        finale.wordSparks = [];
        finale.rockets = [];
        finale.flashes = [];
        finale.sticker.active = false;
        ornamentsLayer.style.transform = "";
        appShell.classList.remove("is-finale");
        finaleOverlay.hidden = true;
      }
    }

    // Realistic cinema camera tilt-up: smooth downward foreground glide (scale stays >= 1 so edges never shrink inward!)
    const easedPan = easeCinemaTilt(finale.panProgress);
    finale.panOffsetY = easedPan * height * 0.67;
    finale.panScale = 1.0;

    if (finale.panOffsetY > 0.2) {
      ornamentsLayer.style.transform = `translate3d(0px, ${finale.panOffsetY.toFixed(2)}px, 0px)`;
    } else if (finale.mode === "idle") {
      ornamentsLayer.style.transform = "";
    }

    // Ambient celebratory fireworks framing the glowing spark words
    if (finale.mode === "active" && now >= finale.nextLaunchAt) {
      launchFirework();
      finale.nextLaunchAt = now + 1350 + Math.random() * 950;
    }

    // Update sky flashes & blooming apple sticker animation
    for (let i = finale.flashes.length - 1; i >= 0; i--) {
      const fl = finale.flashes[i];
      fl.life += dt;
      if (fl.life >= fl.maxLife) finale.flashes.splice(i, 1);
    }

    if (finale.sticker.active) {
      finale.sticker.age += dt;
      finale.sticker.bounce *= Math.pow(0.86, dt * 60);
    }

    // Update ascending firework rockets
    for (let i = finale.rockets.length - 1; i >= 0; i--) {
      const r = finale.rockets[i];
      r.progress += dt / r.duration;
      const e = 1 - Math.pow(1 - Math.min(1, r.progress), 2.3);
      // Slight graceful ballistic curve on ascent
      const arcX = Math.sin(e * Math.PI) * (r.tx - r.sx) * 0.18;
      r.x = r.sx + (r.tx - r.sx) * e + arcX;
      r.y = r.sy + (r.ty - r.sy) * e;
      r.trail.push({ x: r.x, y: r.y, alpha: 1 });
      if (r.trail.length > 13) r.trail.shift();
      for (const tp of r.trail) tp.alpha *= 0.84;

      if (r.progress >= 1) {
        explodeFirework(r);
        finale.rockets.splice(i, 1);
      }
    }

    // Update explosive word-forming sparks (burst outward -> spring into crisp sparkling letters!)
    for (let i = finale.wordSparks.length - 1; i >= 0; i--) {
      const ws = finale.wordSparks[i];
      ws.age += dt;

      if (ws.age < ws.settleTime * 0.36) {
        // Initial explosive outward burst phase
        const drag = Math.pow(0.91, dt * 60);
        ws.vx *= drag;
        ws.vy *= drag;
        ws.x += ws.vx * dt;
        ws.y += ws.vy * dt;
      } else {
        // Smooth homing into exact sparkling letter position!
        const pull = Math.min(1, dt * 8.2);
        ws.vx *= Math.pow(0.84, dt * 60);
        ws.vy *= Math.pow(0.84, dt * 60);
        ws.x += ws.vx * dt + (ws.tx - ws.x) * pull;
        ws.y += ws.vy * dt + (ws.ty - ws.y) * pull;

        // Shed occasional delicate falling ember micro-sparkles from the glowing letters!
        ws.shedCooldown -= dt;
        if (ws.shedCooldown <= 0 && finale.sparks.length < 210) {
          ws.shedCooldown = 1.8 + Math.random() * 3.2;
          finale.sparks.push({
            x: ws.x,
            y: ws.y,
            vx: (Math.random() - 0.5) * 14,
            vy: 14 + Math.random() * 24,
            life: 0,
            maxLife: 0.7 + Math.random() * 0.55,
            size: 1.0 + Math.random() * 0.8,
            color: ws.color,
            drag: 0.985,
            gravity: 26,
            twinklePhase: Math.random() * Math.PI * 2,
          });
        }
      }
    }

    // Update ambient firework burst sparks & falling embers
    for (let i = finale.sparks.length - 1; i >= 0; i--) {
      const s = finale.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        finale.sparks.splice(i, 1);
        continue;
      }
      const dragPow = Math.pow(s.drag, dt * 60);
      s.vx *= dragPow;
      s.vy = s.vy * dragPow + s.gravity * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
    }
  }

  function drawFireworks(t) {
    if (
      finale.rockets.length === 0 &&
      finale.sparks.length === 0 &&
      finale.wordSparks.length === 0 &&
      finale.flashes.length === 0
    ) {
      return;
    }

    const fadeOut = finale.mode === "panning-down" ? Math.max(0, finale.panProgress) : 1;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";

    // 1. Soft sky illumination flash on firework detonations (pre-baked sprite)
    for (const fl of finale.flashes) {
      const a = Math.pow(1 - fl.life / fl.maxLife, 1.8) * 0.36 * fadeOut;
      const sprite = getSparkSprite(fl.color);
      ctx.globalAlpha = a;
      ctx.drawImage(sprite, fl.x - fl.r, fl.y - fl.r, fl.r * 2, fl.r * 2);
    }

    // 2. Ascending glowing rocket trails
    for (const r of finale.rockets) {
      for (let i = 0; i < r.trail.length; i++) {
        const tp = r.trail[i];
        ctx.globalAlpha = tp.alpha * 0.8 * fadeOut;
        ctx.fillStyle = "#ffebb0";
        ctx.beginPath();
        ctx.arc(tp.x, tp.y, 1.3 + (i / r.trail.length) * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = fadeOut;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      ctx.arc(r.x, r.y, 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Sparkling firework-formed Cyrillic letters (ultra-fast pre-baked glow sprites — zero gradient allocs!)
    for (const ws of finale.wordSparks) {
      const twinkle = 0.74 + 0.26 * Math.sin(t * 7.5 + ws.twinklePhase);
      const burstGlow = ws.age < 0.35 ? 1.45 : 1.0;
      const alpha = twinkle * fadeOut;
      const rad = ws.size * 2.8 * burstGlow;
      const sprite = getSparkSprite(ws.color);

      ctx.globalAlpha = Math.min(1, alpha * 0.94);
      ctx.drawImage(sprite, ws.x - rad, ws.y - rad, rad * 2, rad * 2);
    }

    // 4. Celebratory firework bursts & trailing embers (pre-baked glow sprites!)
    for (const s of finale.sparks) {
      const norm = s.life / s.maxLife;
      const fade = Math.pow(1 - norm, 1.35) * fadeOut;
      const twinkle = norm > 0.42 ? 0.52 + 0.48 * Math.sin(t * 24 + s.twinklePhase) : 1;
      const alpha = fade * twinkle;
      const rad = s.size * 3.2;
      const sprite = getSparkSprite(s.color);

      ctx.globalAlpha = Math.min(1, alpha * 0.98);
      ctx.drawImage(sprite, s.x - rad, s.y - rad, rad * 2, rad * 2);
    }
    ctx.restore();

    // 5. Edited Festive Apple Sticker blooming gracefully inside the fireworks sky!
    if (finale.sticker.active && appleStickerReady) {
      const st = finale.sticker;
      const popT = Math.min(1, st.age / 0.58);
      // Smooth elastic bloom pop-in: 0.08 -> 1.10 -> 1.0
      const elastic = popT < 1
        ? 1 - Math.pow(2, -9 * popT) * Math.cos(popT * Math.PI * 2.2)
        : 1;
      const sc = Math.max(0.05, elastic) * (1 + st.bounce * 0.22);
      const bobY = Math.sin(t * 2.3) * 4.5;
      const tilt = Math.sin(t * 1.7) * 0.055;
      const drawSize = st.size * sc;

      ctx.save();
      ctx.translate(st.x, st.y + bobY);

      // Soft pulsing pink-gold starlight aura behind the apple sticker
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const auraR = drawSize * 0.85 * (1 + 0.06 * Math.sin(t * 3.1));
      const aura = ctx.createRadialGradient(0, 0, drawSize * 0.14, 0, 0, auraR);
      aura.addColorStop(0, `rgba(255, 198, 232, ${(0.42 * fadeOut).toFixed(3)})`);
      aura.addColorStop(0.5, `rgba(255, 118, 196, ${(0.22 * fadeOut).toFixed(3)})`);
      aura.addColorStop(1, "rgba(0, 0, 0, 0)");
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, auraR, 0, Math.PI * 2);
      ctx.fill();

      // 8 tiny sparkling firework stars orbiting gently around the apple sticker
      for (let i = 0; i < 8; i++) {
        const oa = t * 0.75 + (i * Math.PI * 2) / 8;
        const orad = drawSize * (0.56 + 0.06 * Math.sin(t * 2.5 + i));
        const ox = Math.cos(oa) * orad;
        const oy = Math.sin(oa) * orad * 0.88;
        const sr = (2.2 + (i % 2) * 1.3) * Math.min(1, popT * 1.4);
        ctx.globalAlpha = (0.55 + 0.45 * Math.sin(t * 5 + i * 1.3)) * fadeOut;
        ctx.fillStyle = i % 2 === 0 ? "#ffe79b" : "#ff9fd6";
        ctx.beginPath();
        ctx.moveTo(ox, oy - sr * 1.8);
        ctx.quadraticCurveTo(ox, oy, ox + sr * 1.8, oy);
        ctx.quadraticCurveTo(ox, oy, ox, oy + sr * 1.8);
        ctx.quadraticCurveTo(ox, oy, ox - sr * 1.8, oy);
        ctx.quadraticCurveTo(ox, oy, ox, oy - sr * 1.8);
        ctx.fill();
      }
      ctx.restore();

      // Crisp edited apple sticker itself
      ctx.rotate(tilt);
      ctx.globalAlpha = Math.min(1, popT * 1.8) * fadeOut;
      ctx.drawImage(appleStickerImg, -drawSize * 0.5, -drawSize * 0.5, drawSize, drawSize);
      ctx.restore();
    }
  }

  finaleReturnBtn.addEventListener("click", exitGrandFinale);
  progressPill.addEventListener("click", () => {
    if (litSet.size === HEART_DATA.length && finale.mode === "idle" && closeup.camMode === "idle") {
      startGrandFinale();
    }
  });

  function checkFinaleToast() {
    if (litSet.size === HEART_DATA.length && !finaleShown) {
      setTimeout(() => {
        if (!closeup.open && finale.mode === "idle") {
          startGrandFinale();
        }
      }, 380);
    }
  }

  function triggerMagicWave(originX, originY) {
    haptic("medium");
    playSfx("sleighBells", 0.45, 1.04);
    playSfx("reveal", 0.32, 1.05);
    shimmerWave.active = true;
    shimmerWave.progress = -0.15;

    ornamentItems.forEach((item, idx) => {
      setTimeout(() => {
        item.angularVel += (idx % 2 === 0 ? 1 : -1) * 2.9;
      }, idx * 45);
    });

    spawnBurst(originX, originY, 32);
  }

  canvas.addEventListener("pointerdown", (e) => {
    if (closeup.open) return;
    if (finale.mode === "active") {
      // Check if user tapped the cute apple sticker -> playful bounce + cute squeak + celebratory burst!
      if (finale.sticker.active) {
        const d = Math.hypot(e.clientX - finale.sticker.x, e.clientY - finale.sticker.y);
        if (d < finale.sticker.size * 0.58) {
          finale.sticker.bounce = 1.0;
          playSfx("appleSqueak", 0.58, 0.96 + Math.random() * 0.18);
          haptic("medium");
          explodeFirework({
            tx: finale.sticker.x,
            ty: finale.sticker.y,
            colors: ["#ff66b8", "#ffe496", "#ffffff"],
            isWord: false,
            isSticker: false,
            isHeart: false,
          });
          return;
        }
      }
      // Tap anywhere else in the finale sky to launch an extra celebratory firework!
      launchFirework(e.clientX, Math.min(e.clientY, height * 0.52), false);
      haptic("light");
      return;
    }
    lastPointer = { x: e.clientX, y: e.clientY, active: true };
    spawnTrailSparkle(e.clientX, e.clientY);
  });
  window.addEventListener("pointermove", (e) => {
    if (!lastPointer.active || closeup.open) return;
    const dx = e.clientX - lastPointer.x;
    const dy = e.clientY - lastPointer.y;
    if (Math.hypot(dx, dy) > 8) {
      spawnTrailSparkle(e.clientX, e.clientY);
      ornamentItems.forEach((item) => {
        const dist = Math.hypot(item.x - e.clientX, item.y + item.size * 0.25 - e.clientY);
        if (dist < 62) {
          item.angularVel += Math.max(-2.4, Math.min(2.4, dx * 0.085));
        }
      });
      lastPointer.x = e.clientX;
      lastPointer.y = e.clientY;
    }
  });
  window.addEventListener("pointerup", () => {
    lastPointer.active = false;
  });

  // =========================================================
  // 9. Live Animated Lighting Over the Illustrated Scene
  // =========================================================
  function mixRGB(a, b, t) {
    return [
      Math.round(a[0] + (b[0] - a[0]) * t),
      Math.round(a[1] + (b[1] - a[1]) * t),
      Math.round(a[2] + (b[2] - a[2]) * t),
    ];
  }

  function drawSceneArtwork(t) {
    const panY = finale.panOffsetY;
    const panScale = finale.panScale;
    const skyParallax = panY * 0.24; // Deep stars move much slower than foreground tree -> real camera tilt depth!

    // Deep starry pink-purple night sky seamlessly matched to the top of tree-scene.jpg (#311b58)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, Math.max(height, panY + 120));
    bgGrad.addColorStop(0, "#0b0620");
    bgGrad.addColorStop(0.45, "#1d1042");
    bgGrad.addColorStop(0.82, "#311b58");
    bgGrad.addColorStop(1, "#311b58");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle deep-space aurora clouds drifting slowly in the upper sky during tilt-up
    if (panY > 1) {
      const skyAlpha = Math.min(1, panY / (height * 0.24));
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      const gx = width * (0.35 + 0.12 * Math.sin(t * 0.22));
      const gy = height * 0.22 + skyParallax * 0.25;
      const ag = ctx.createRadialGradient(gx, gy, 10, gx, gy, width * 0.78);
      ag.addColorStop(0, `rgba(255, 118, 206, ${(0.18 * skyAlpha).toFixed(3)})`);
      ag.addColorStop(0.55, `rgba(146, 98, 255, ${(0.12 * skyAlpha).toFixed(3)})`);
      ag.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = ag;
      ctx.fillRect(0, 0, width, height * 0.8);
      ctx.restore();

      // Parallax distant night stars (slow drift gives real 3D tilt-up depth!)
      ctx.save();
      for (const s of skyStars) {
        const sy = (s.y + skyParallax) % (height * 0.9);
        const tw = (0.32 + 0.68 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase))) * skyAlpha;
        ctx.save();
        ctx.translate(s.x, sy);
        ctx.globalAlpha = tw;
        if (s.isCross) {
          ctx.fillStyle = "#fff5e6";
          ctx.beginPath();
          const r = s.r * (0.85 + 0.28 * tw);
          ctx.moveTo(0, -r * 1.8);
          ctx.quadraticCurveTo(0, 0, r * 1.8, 0);
          ctx.quadraticCurveTo(0, 0, 0, r * 1.8);
          ctx.quadraticCurveTo(0, 0, -r * 1.8, 0);
          ctx.quadraticCurveTo(0, 0, 0, -r * 1.8);
          ctx.fill();
        } else {
          ctx.fillStyle = "#ffeefa";
          ctx.beginPath();
          ctx.arc(0, 0, s.r, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      ctx.restore();
    }

    // Draw the pre-baked foreground tree scene (zero per-frame blur!)
    ctx.save();
    ctx.translate(0, panY);

    if (cachesReady) {
      const baseLayer = panY > 0.5 ? featheredSceneCache : sharpSceneCache;
      ctx.drawImage(baseLayer, 0, 0, width, height);

      // Smooth GPU-fast pre-baked depth-of-field bokeh crossfade during heart zoom-in!
      if (bokehAlpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = bokehAlpha;
        ctx.drawImage(bokehSceneCache, 0, 0, width, height);
        ctx.restore();
      }
    }

    // Skip subtle sky/moon/star halos while fully zoomed into close-up heart (invisible behind bokeh)
    if (bokehAlpha < 0.92) {
      ctx.save();
      ctx.globalCompositeOperation = "screen";
      ctx.globalAlpha = 1 - bokehAlpha * 0.85;

      const ax1 = width * (0.28 + 0.14 * Math.sin(t * 0.28));
      const ay1 = drawRect.y + drawRect.h * 0.22;
      const r1 = drawRect.w * 0.72;
      ctx.drawImage(GLOW_SPRITES.auroraA, ax1 - r1, ay1 - r1, r1 * 2, r1 * 2);

      const ax2 = width * (0.74 + 0.12 * Math.cos(t * 0.24));
      const ay2 = drawRect.y + drawRect.h * 0.3;
      const r2 = drawRect.w * 0.65;
      ctx.drawImage(GLOW_SPRITES.auroraB, ax2 - r2, ay2 - r2, r2 * 2, r2 * 2);

      const moonPos = uvToScreen(MOON_UV.u, MOON_UV.v);
      const moonR = drawRect.w * 0.28 * (1 + 0.06 * Math.sin(t * 1.15));
      ctx.drawImage(GLOW_SPRITES.moonHalo, moonPos.x - moonR, moonPos.y - moonR, moonR * 2, moonR * 2);

      const starPos = uvToScreen(STAR_UV.u, STAR_UV.v);
      const starWave = shimmerWave.active && shimmerWave.progress > 0.75 ? 0.45 : 0;
      const starR = drawRect.w * 0.14 * (1 + 0.1 * Math.sin(t * 2.5) + starWave);
      ctx.drawImage(GLOW_SPRITES.starHalo, starPos.x - starR, starPos.y - starR, starR * 2, starR * 2);
      ctx.restore();
    }

    ctx.restore(); // end panY translate

    // Full-screen color glaze applied AFTER panY restore so it NEVER creates a horizontal seam!
    ctx.fillStyle = MOOD.tintOverlay;
    ctx.fillRect(0, 0, width, height);
  }

  function drawLiveShimmerAndLights(t) {
    if (bokehAlpha >= 0.96) return; // Hidden behind close-up heart & bokeh — save 100% work!
    ctx.save();
    ctx.translate(0, finale.panOffsetY);
    ctx.globalCompositeOperation = "lighter";
    const vis = 1 - bokehAlpha * 0.9;

    for (const p of treeSparkles) {
      const waveDist = shimmerWave.active ? Math.abs((1 - p.ny) - shimmerWave.progress) : 1;
      const waveBoost = shimmerWave.active ? Math.max(0, 1 - waveDist * 3.8) : 0;
      const band = 0.5 + 0.5 * Math.sin(t * 1.95 - p.ny * 6.0 + p.nx * 2.0 + p.phase);
      const alpha = (0.06 + 0.42 * Math.pow(band, 3.6) + 0.62 * waveBoost) * vis;
      if (alpha < 0.12) continue;

      const col = mixRGB(MOOD.shimmerA, MOOD.shimmerB, 0.5 + 0.5 * Math.sin(t * 1.15 + p.hueMix * 6.28));
      ctx.fillStyle = `rgba(${col.join(",")}, ${Math.min(0.95, alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + waveBoost * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    for (const b of garlandBulbs) {
      const tw = 0.45 + 0.55 * Math.sin(t * b.speed + b.phase);
      const waveDist = shimmerWave.active ? Math.abs((1 - b.ny) - shimmerWave.progress) : 1;
      const waveBoost = shimmerWave.active ? Math.max(0, 1 - waveDist * 3.6) : 0;
      const rad = b.r * (0.9 + 0.35 * tw + 0.55 * waveBoost) * 4.5;

      ctx.globalAlpha = Math.min(0.95, (0.36 + 0.38 * tw + 0.36 * waveBoost) * vis);
      ctx.drawImage(GLOW_SPRITES.bulb, b.x - rad, b.y - rad, rad * 2, rad * 2);
    }
    ctx.restore();
  }

  function updateAndDrawSnow(dt, t) {
    ctx.save();
    for (const f of snowflakes) {
      f.y += f.vy * dt;
      f.x += (f.vx + Math.sin(t * 0.85 + f.swayPhase) * f.swayAmp) * dt;
      if (f.y > height + 10) {
        f.y = -10;
        f.x = Math.random() * width;
      }
      if (f.x < -12) f.x = width + 12;
      if (f.x > width + 12) f.x = -12;

      ctx.fillStyle = `rgba(255, 248, 255, ${f.alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function updateAndDrawParticles(dt) {
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += 42 * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const alpha = Math.pow(1 - p.life / p.maxLife, 1.35);
      if (p.isHeart) {
        drawMiniHeart(ctx, p.x, p.y, p.size, p.color, alpha, p.rot);
      } else {
        ctx.fillStyle = p.color;
        ctx.globalAlpha = alpha;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function updateAndDrawCloseupFx(dt) {
    if (!closeup.open && closeup.fxParticles.length === 0) return;
    const pad = closeup.fxOffset;
    snowFxCtx.clearRect(0, 0, closeup.canvasW + pad * 2, closeup.canvasH + pad * 2);
    if (closeup.fxParticles.length === 0) return;

    snowFxCtx.save();
    for (let i = closeup.fxParticles.length - 1; i >= 0; i--) {
      const p = closeup.fxParticles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        closeup.fxParticles.splice(i, 1);
        continue;
      }
      p.vy += 95 * dt;
      p.vx *= 0.975;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      const alpha = Math.pow(1 - p.life / p.maxLife, 1.3);
      if (p.isHeart) {
        drawMiniHeart(snowFxCtx, p.x, p.y, p.size, p.color, alpha, p.rot);
      } else {
        snowFxCtx.globalAlpha = alpha;
        snowFxCtx.fillStyle = p.color;
        snowFxCtx.beginPath();
        snowFxCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        snowFxCtx.fill();
      }
    }
    snowFxCtx.restore();
  }

  function updateOrnamentPhysics(dt, t) {
    // Skip DOM ornament updates while zoomed into close-up heart or watching the sky finale
    if (closeup.camMode === "holding" || finale.mode === "active") return;
    for (const item of ornamentItems) {
      const breeze = Math.sin(t * 1.2 + item.phase) * 0.038;
      const spring = -18 * (item.angle - breeze);
      const damping = -3.4 * item.angularVel;
      item.angularVel += (spring + damping) * dt;
      item.angle += item.angularVel * dt;

      const deg = (item.angle * 180) / Math.PI;
      if (Math.abs(deg - item.lastDeg) >= 0.12) {
        item.lastDeg = deg;
        item.el.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      }
    }
  }

  let prevTime = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    if (document.hidden) {
      prevTime = now;
      return;
    }

    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const t = now / 1000;

    if (shimmerWave.active) {
      shimmerWave.progress += shimmerWave.speed * dt;
      if (shimmerWave.progress > 1.35) shimmerWave.active = false;
    }

    const wasHolding = closeup.camMode === "holding";
    updateGrandFinale(now, dt);
    updateCinematicCamera(now);

    // While holding steady on a close-up snow heart, skip heavy full-screen background redraws!
    if (!wasHolding || closeup.camMode !== "holding") {
      drawSceneArtwork(t);
      drawLiveShimmerAndLights(t);
      drawFireworks(t);
      updateAndDrawSnow(dt, t);
      updateAndDrawParticles(dt);
      updateOrnamentPhysics(dt, t);
    }

    updateAndDrawCloseupFx(dt);
  }

  // =========================================================
  // 10. Init
  // =========================================================
  window.addEventListener("resize", () => {
    computeLayout();
    if (closeup.open) setupSnowCanvas(closeup.revealed);
  });
  window.addEventListener("orientationchange", () => setTimeout(computeLayout, 180));
  computeLayout();
  updateCounter(false);

  setTimeout(() => {
    shimmerWave.active = true;
    shimmerWave.progress = -0.15;
  }, 450);

  requestAnimationFrame(animate);
})();
