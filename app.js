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
  // 2. Night Shimmer Atmospheres (Default = Pink-Purple Night)
  // =========================================================
  const MOODS = [
    {
      name: "Закат",
      tintOverlay: "rgba(185, 76, 175, 0.06)",
      auroraA: "rgba(255, 130, 212, 0.24)",
      auroraB: "rgba(155, 108, 255, 0.22)",
      moonHalo: "rgba(255, 194, 236, 0.34)",
      shimmerA: [255, 228, 160],
      shimmerB: [255, 138, 212],
      bulbGlow: "#ffe296",
      bulbRim: "rgba(255, 168, 218, 0.26)",
    },
    {
      name: "Аврора",
      tintOverlay: "rgba(74, 150, 225, 0.1)",
      auroraA: "rgba(128, 244, 230, 0.22)",
      auroraB: "rgba(255, 126, 208, 0.24)",
      moonHalo: "rgba(210, 215, 255, 0.34)",
      shimmerA: [176, 255, 242],
      shimmerB: [255, 154, 222],
      bulbGlow: "#fff0b2",
      bulbRim: "rgba(156, 236, 255, 0.26)",
    },
    {
      name: "Бархат",
      tintOverlay: "rgba(235, 92, 156, 0.11)",
      auroraA: "rgba(255, 148, 204, 0.28)",
      auroraB: "rgba(255, 196, 148, 0.18)",
      moonHalo: "rgba(255, 186, 216, 0.38)",
      shimmerA: [255, 232, 174],
      shimmerB: [255, 152, 204],
      bulbGlow: "#ffdf8c",
      bulbRim: "rgba(255, 148, 198, 0.3)",
    },
  ];

  // Exact normalized (u, v) positions on tree-scene.jpg matching the reference layout
  // 10 sincere, warm, simple New Year words from the heart for Lesya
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

  // Star & Moon anchor coordinates on tree-scene.jpg
  const STAR_UV = { u: 0.508, v: 0.214 };
  const MOON_UV = { u: 0.354, v: 0.244 };

  // Crisp glossy pink shades for hearts
  const PINK_HEART_SHADES = [
    { light: "#ffb0dc", mid: "#ff449d", dark: "#b61262", outline: "#5e0532" },
    { light: "#ffc2e6", mid: "#ff5db2", dark: "#c71d74", outline: "#68093b" },
    { light: "#ff9ed1", mid: "#f53390", dark: "#a50e58", outline: "#58052f" },
  ];

  // =========================================================
  // 3. Soft Web Audio Music-Box Chimes
  // =========================================================
  let audioCtx = null;
  let soundEnabled = true;
  const CHIME_NOTES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.5];

  function playChime(noteIndex = 0, volume = 0.08) {
    if (!soundEnabled) return;
    try {
      const AudioContextCtor = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextCtor) return;
      if (!audioCtx) audioCtx = new AudioContextCtor();
      if (audioCtx.state === "suspended") audioCtx.resume();

      const now = audioCtx.currentTime;
      const freq = CHIME_NOTES[noteIndex % CHIME_NOTES.length];
      const osc = audioCtx.createOscillator();
      const overtone = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const overtoneGain = audioCtx.createGain();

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
      gain.connect(audioCtx.destination);

      osc.start(now);
      overtone.start(now);
      osc.stop(now + 1.2);
      overtone.stop(now + 0.6);
    } catch (_) {}
  }

  function playSparkleArpeggio() {
    if (!soundEnabled) return;
    [0, 2, 3, 5, 7].forEach((n, idx) => {
      setTimeout(() => playChime(n, 0.052), idx * 70);
    });
  }

  // =========================================================
  // 4. DOM References & Scene State
  // =========================================================
  const appShell = document.getElementById("appShell");
  const canvas = document.getElementById("sceneCanvas");
  const ctx = canvas.getContext("2d");
  const ornamentsLayer = document.getElementById("ornamentsLayer");
  const litCounterEl = document.getElementById("litCounter");
  const progressPill = document.getElementById("progressPill");
  const wishBackdrop = document.getElementById("wishBackdrop");
  const wishClose = document.getElementById("wishClose");
  const wishAction = document.getElementById("wishAction");
  const wishIndex = document.getElementById("wishIndex");
  const wishTitle = document.getElementById("wishTitle");
  const wishText = document.getElementById("wishText");
  const wishHeartBadge = document.getElementById("wishHeartBadge");
  const finaleToast = document.getElementById("finaleToast");

  // Load the storybook winter tree artwork
  const sceneImg = new Image();
  let sceneImgReady = false;
  sceneImg.onload = () => {
    sceneImgReady = true;
    computeLayout();
  };
  sceneImg.src = "tree-scene.jpg";

  let moodIdx = 0;
  let width = 0;
  let height = 0;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let drawRect = { x: 0, y: 0, w: 0, h: 0 };

  const litSet = new Set();
  let finaleShown = false;
  let shimmerWave = { active: false, progress: -0.15, speed: 0.72 };
  let lastPointer = { x: 0, y: 0, active: false };

  let snowflakes = [];
  let treeSparkles = [];
  let garlandBulbs = [];
  let particles = [];
  let ornamentItems = [];

  // Map normalized artwork coordinates (u, v) -> screen pixels
  function uvToScreen(u, v) {
    return {
      x: drawRect.x + u * drawRect.w,
      y: drawRect.y + v * drawRect.h,
    };
  }

  // =========================================================
  // 5. Bold, Unmistakable Glossy Pink Heart SVG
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

  // =========================================================
  // 6. Responsive Mobile-Safe Artwork & Overlay Layout
  // =========================================================
  function computeLayout() {
    width = appShell.clientWidth || window.innerWidth;
    height = appShell.clientHeight || window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);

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
      // Tall mobile portrait: keep full tree width visible without clipping outer branches,
      // while gently covering the viewport cleanly
      const coverW = height * imgAspect;
      const maxAllowW = width * 1.12; // prevents cutting off outer snow-dusted branches on 20:9 phones
      const drawW = Math.min(coverW, maxAllowW);
      const drawH = drawW / imgAspect;
      drawRect = {
        x: (width - drawW) * 0.5,
        y: (height - drawH) * 0.5,
        w: drawW,
        h: drawH,
      };
    } else {
      // Wider screens (tablets / desktop preview): full height centered cleanly
      const drawH = height;
      const drawW = drawH * imgAspect;
      drawRect = {
        x: (width - drawW) * 0.5,
        y: 0,
        w: drawW,
        h: drawH,
      };
    }

    buildSceneEntities();
    buildOrnamentsDOM();
  }

  function buildSceneEntities() {
    // Live falling snow across entire screen
    const snowCount = Math.min(84, Math.max(46, Math.round(width * 0.16)));
    snowflakes = Array.from({ length: snowCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 1.0 + Math.random() * 2.5,
      vy: 14 + Math.random() * 24,
      vx: -6 + Math.random() * 12,
      swayPhase: Math.random() * Math.PI * 2,
      swayAmp: 7 + Math.random() * 14,
      alpha: 0.28 + Math.random() * 0.58,
    }));

    // Shimmering stardust sparkles mapped onto the illustrated tree silhouette
    treeSparkles = [];
    for (let i = 0; i < 120; i++) {
      const ny = Math.pow(Math.random(), 0.75); // 0 = top of tree, 1 = bottom boughs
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
        r: 1.1 + Math.random() * 1.8,
        phase: Math.random() * Math.PI * 2,
        hueMix: Math.random(),
      });
    }

    // Live animated fairy-light glows mapped directly onto the artwork's garland bulbs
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

    // Star topper interactive hotspot aligned to painted golden star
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

    // Responsive pink heart ornament sizing scaled cleanly to the tree artwork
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

  // =========================================================
  // 7. Particles (Pink Mini-Hearts & Starlight Sparkles)
  // =========================================================
  function spawnBurst(x, y, count = 22) {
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

  // =========================================================
  // 8. Interactions
  // =========================================================
  function onHeartTap(item) {
    haptic("light");
    playChime(item.index, 0.085);
    item.angularVel += (Math.random() > 0.5 ? 1 : -1) * (4.2 + Math.random() * 1.8);

    const newlyLit = !litSet.has(item.index);
    litSet.add(item.index);
    item.el.classList.add("is-lit");

    spawnBurst(item.x, item.y + item.size * 0.25, 22);
    updateCounter(newlyLit);
    openWishModal(item.index);
  }

  function updateCounter(shouldBump) {
    litCounterEl.textContent = `${litSet.size} / ${HEART_DATA.length}`;
    if (shouldBump) {
      progressPill.classList.remove("bump");
      void progressPill.offsetWidth;
      progressPill.classList.add("bump");
      setTimeout(() => progressPill.classList.remove("bump"), 300);
    }

    if (litSet.size === HEART_DATA.length && !finaleShown) {
      finaleShown = true;
      setTimeout(() => {
        haptic("success");
        playSparkleArpeggio();
        const sp = uvToScreen(STAR_UV.u, STAR_UV.v);
        triggerMagicWave(sp.x, sp.y);
        finaleToast.hidden = false;
        setTimeout(() => {
          finaleToast.hidden = true;
        }, 6200);
      }, 450);
    }
  }

  function openWishModal(index) {
    const data = HEART_DATA[index];
    wishIndex.textContent = `${index + 1} из ${HEART_DATA.length}`;
    wishTitle.textContent = data.title;
    wishText.textContent = data.wish;
    wishHeartBadge.innerHTML = createPinkHeartSVG(data.shade, `modal-${index}`);
    wishBackdrop.hidden = false;
  }

  function closeWishModal() {
    wishBackdrop.hidden = true;
  }

  function triggerMagicWave(originX, originY) {
    haptic("medium");
    playSparkleArpeggio();
    shimmerWave.active = true;
    shimmerWave.progress = -0.15;

    ornamentItems.forEach((item, idx) => {
      setTimeout(() => {
        item.angularVel += (idx % 2 === 0 ? 1 : -1) * 2.9;
      }, idx * 45);
    });

    spawnBurst(originX, originY, 32);
  }

  wishClose.addEventListener("click", closeWishModal);
  wishAction.addEventListener("click", () => {
    haptic("selection");
    closeWishModal();
  });
  wishBackdrop.addEventListener("click", (e) => {
    if (e.target === wishBackdrop) closeWishModal();
  });

  canvas.addEventListener("pointerdown", (e) => {
    lastPointer = { x: e.clientX, y: e.clientY, active: true };
    spawnTrailSparkle(e.clientX, e.clientY);
  });
  window.addEventListener("pointermove", (e) => {
    if (!lastPointer.active) return;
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

  function drawSceneArtwork(t, mood) {
    // Rich ambient night backdrop (visible on ultra-tall or desktop letterbox edges)
    const bgGrad = ctx.createLinearGradient(0, 0, 0, height);
    bgGrad.addColorStop(0, "#1d123d");
    bgGrad.addColorStop(0.55, "#421e66");
    bgGrad.addColorStop(0.84, "#a88ec2");
    bgGrad.addColorStop(1, "#a79ec7");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    if (sceneImgReady) {
      // If screen is wider or taller than drawRect, draw a soft full-bleed blurred echo behind it
      if (drawRect.x > 0 || drawRect.y > 0) {
        ctx.save();
        const coverScale = Math.max(width / sceneImg.naturalWidth, height / sceneImg.naturalHeight);
        const cw = sceneImg.naturalWidth * coverScale;
        const ch = sceneImg.naturalHeight * coverScale;
        ctx.filter = "blur(18px) brightness(0.82)";
        ctx.drawImage(sceneImg, (width - cw) * 0.5, (height - ch) * 0.5, cw, ch);
        ctx.restore();
      }

      // Draw crisp main storybook tree, moon, aurora & snowy forest artwork
      ctx.drawImage(sceneImg, drawRect.x, drawRect.y, drawRect.w, drawRect.h);
    }

    // Subtle mood color glaze so switching themes shifts the night atmosphere seamlessly
    if (mood.tintOverlay) {
      ctx.fillStyle = mood.tintOverlay;
      ctx.fillRect(0, 0, width, height);
    }

    // Live breathing night aurora shimmer in the upper sky
    ctx.save();
    ctx.globalCompositeOperation = "screen";
    const ax1 = width * (0.28 + 0.14 * Math.sin(t * 0.28));
    const ay1 = drawRect.y + drawRect.h * 0.22;
    const g1 = ctx.createRadialGradient(ax1, ay1, 8, ax1, ay1, drawRect.w * 0.72);
    g1.addColorStop(0, mood.auroraA);
    g1.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, width, height * 0.65);

    const ax2 = width * (0.74 + 0.12 * Math.cos(t * 0.24));
    const ay2 = drawRect.y + drawRect.h * 0.3;
    const g2 = ctx.createRadialGradient(ax2, ay2, 8, ax2, ay2, drawRect.w * 0.65);
    g2.addColorStop(0, mood.auroraB);
    g2.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, width, height * 0.65);

    // Subtle breathing moonlight aura around the painted moon
    const moonPos = uvToScreen(MOON_UV.u, MOON_UV.v);
    const moonPulse = 1 + 0.06 * Math.sin(t * 1.15);
    const moonR = drawRect.w * 0.28 * moonPulse;
    const mGrad = ctx.createRadialGradient(moonPos.x, moonPos.y, moonR * 0.2, moonPos.x, moonPos.y, moonR);
    mGrad.addColorStop(0, mood.moonHalo);
    mGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = mGrad;
    ctx.beginPath();
    ctx.arc(moonPos.x, moonPos.y, moonR, 0, Math.PI * 2);
    ctx.fill();

    // Live shimmering star topper radiance
    const starPos = uvToScreen(STAR_UV.u, STAR_UV.v);
    const starWave = shimmerWave.active && shimmerWave.progress > 0.75 ? 0.45 : 0;
    const starPulse = 1 + 0.1 * Math.sin(t * 2.5) + starWave;
    const starR = drawRect.w * 0.14 * starPulse;
    const sGrad = ctx.createRadialGradient(starPos.x, starPos.y, 2, starPos.x, starPos.y, starR);
    sGrad.addColorStop(0, "rgba(255, 250, 200, 0.72)");
    sGrad.addColorStop(0.42, "rgba(255, 212, 118, 0.3)");
    sGrad.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(starPos.x, starPos.y, starR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawLiveShimmerAndLights(t, mood) {
    // 1. Soft shimmering stardust wave sweeping across the pine needles
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const p of treeSparkles) {
      const waveDist = shimmerWave.active ? Math.abs((1 - p.ny) - shimmerWave.progress) : 1;
      const waveBoost = shimmerWave.active ? Math.max(0, 1 - waveDist * 3.8) : 0;
      const band = 0.5 + 0.5 * Math.sin(t * 1.95 - p.ny * 6.0 + p.nx * 2.0 + p.phase);
      const alpha = 0.06 + 0.42 * Math.pow(band, 3.6) + 0.62 * waveBoost;
      if (alpha < 0.12) continue;

      const col = mixRGB(mood.shimmerA, mood.shimmerB, 0.5 + 0.5 * Math.sin(t * 1.15 + p.hueMix * 6.28));
      ctx.fillStyle = `rgba(${col.join(",")}, ${Math.min(0.95, alpha).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + waveBoost * 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Live pulsing glow right over each painted fairy-light bulb
    for (const b of garlandBulbs) {
      const tw = 0.45 + 0.55 * Math.sin(t * b.speed + b.phase);
      const waveDist = shimmerWave.active ? Math.abs((1 - b.ny) - shimmerWave.progress) : 1;
      const waveBoost = shimmerWave.active ? Math.max(0, 1 - waveDist * 3.6) : 0;
      const rad = b.r * (0.9 + 0.35 * tw + 0.55 * waveBoost);

      const halo = ctx.createRadialGradient(b.x, b.y, 0.4, b.x, b.y, rad * 4.5);
      halo.addColorStop(0, "rgba(255, 252, 232, 0.92)");
      halo.addColorStop(0.28, mood.bulbGlow);
      halo.addColorStop(0.62, mood.bulbRim);
      halo.addColorStop(1, "rgba(0,0,0,0)");

      ctx.globalAlpha = Math.min(0.95, 0.36 + 0.38 * tw + 0.36 * waveBoost);
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(b.x, b.y, rad * 4.5, 0, Math.PI * 2);
      ctx.fill();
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

  function updateOrnamentPhysics(dt, t) {
    for (const item of ornamentItems) {
      const breeze = Math.sin(t * 1.2 + item.phase) * 0.038;
      const spring = -18 * (item.angle - breeze);
      const damping = -3.4 * item.angularVel;
      item.angularVel += (spring + damping) * dt;
      item.angle += item.angularVel * dt;

      const deg = (item.angle * 180) / Math.PI;
      item.el.style.transform = `rotate(${deg.toFixed(2)}deg)`;
    }
  }

  let prevTime = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, (now - prevTime) / 1000);
    prevTime = now;
    const t = now / 1000;

    if (shimmerWave.active) {
      shimmerWave.progress += shimmerWave.speed * dt;
      if (shimmerWave.progress > 1.35) shimmerWave.active = false;
    }

    const mood = MOODS[moodIdx];
    drawSceneArtwork(t, mood);
    drawLiveShimmerAndLights(t, mood);
    updateAndDrawSnow(dt, t);
    updateAndDrawParticles(dt);
    updateOrnamentPhysics(dt, t);

    requestAnimationFrame(animate);
  }

  // =========================================================
  // 10. Init
  // =========================================================
  window.addEventListener("resize", computeLayout);
  window.addEventListener("orientationchange", () => setTimeout(computeLayout, 180));
  computeLayout();
  updateCounter(false);

  setTimeout(() => {
    shimmerWave.active = true;
    shimmerWave.progress = -0.15;
  }, 450);

  requestAnimationFrame(animate);
})();
