/**
 * Main Application Orchestrator — Love Matrix Birthday
 * Kết nối 4 cảnh liền mạch:
 *  1. matrix  -> Mưa chữ Matrix + Đếm ngược hạt 3 -> 2 -> 1 -> Lời chúc
 *  2. card    -> Thiệp gập 3D (2 ảnh polaroid + thư viết tay cuộn)
 *  3. heart   -> Lưới ghép ảnh hình trái tim 9x8 + Carousel polaroid vuốt ngang
 *  4. galaxy  -> Vũ trụ trái tim hạt 3D + chữ chúc & ảnh bay (Three.js)
 */

import { MatrixRain, ParticleSequence } from "./matrix.js";
import { GreetingCardController } from "./card.js";
import { HeartMosaicController, PolaroidCarousel } from "./heart-grid.js";
import { GalaxyHeartScene } from "./galaxy3d.js";

const STORAGE_KEY = "love_matrix_birthday_cfg_v1";

function cloneDeep(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadConfig() {
  const base = cloneDeep(window.GIFT_CONFIG || {});
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return base;
    const parsed = JSON.parse(saved);
    return {
      ...base,
      ...parsed,
      card: { ...base.card, ...(parsed.card || {}) },
      galaxy: { ...base.galaxy, ...(parsed.galaxy || {}) },
      music: { ...base.music, ...(parsed.music || {}) }
    };
  } catch {
    return base;
  }
}

let currentConfig = loadConfig();
let currentScene = null;
let galaxyHintTimer = null;

// DOM elements
const sceneEls = {
  matrix: document.getElementById("scene-matrix"),
  card: document.getElementById("scene-card"),
  heart: document.getElementById("scene-heart"),
  galaxy: document.getElementById("scene-galaxy")
};
const stepBtns = Array.from(document.querySelectorAll(".hud-step"));
const btnMusic = document.getElementById("btn-music");
const btnReplay = document.getElementById("btn-replay");
const btnSettings = document.getElementById("btn-settings");
const audioPill = document.getElementById("audio-pill");
const audioEl = document.getElementById("bgm-audio");
const galaxyHint = document.getElementById("galaxy-hint");
const galaxyFallback = document.getElementById("galaxy-fallback");

// Controllers
const matrixRain = new MatrixRain(document.getElementById("matrix-canvas"), currentConfig);
const particleSeq = new ParticleSequence(document.getElementById("particle-canvas"), currentConfig);
const carousel = new PolaroidCarousel();

const cardCtrl = new GreetingCardController({
  onComplete: () => goToScene("heart"),
  onPhotoClick: (idx) => carousel.open(idx)
});

const heartCtrl = new HeartMosaicController({
  onTileClick: (idx) => carousel.open(idx),
  onNextScene: () => goToScene("galaxy")
});

const galaxyScene = new GalaxyHeartScene(document.getElementById("galaxy-mount"), {
  onPhotoClick: (idx) => carousel.open(idx),
  onError: () => {
    galaxyFallback.classList.remove("hidden");
  }
});

/* ==========================================================================
   AUDIO MANAGEMENT
   ========================================================================== */
function syncMusicUI() {
  const playing = !audioEl.paused && !audioEl.ended;
  btnMusic.classList.toggle("is-playing", playing);
  if (playing) audioPill.classList.add("hidden");
}

function tryPlayAudio({ showHintIfBlocked = false } = {}) {
  if (!audioEl.src) return;
  audioEl.volume = currentConfig.music?.volume ?? 0.65;
  audioEl.play()
    .then(() => {
      syncMusicUI();
    })
    .catch(() => {
      if (showHintIfBlocked) {
        audioPill.classList.remove("hidden");
      }
      syncMusicUI();
    });
}

function toggleAudio() {
  if (audioEl.paused) {
    tryPlayAudio({ showHintIfBlocked: false });
  } else {
    audioEl.pause();
    syncMusicUI();
  }
}

// Tự mở khóa âm thanh ở lần chạm đầu tiên của người dùng (trừ khi bấm tắt nhạc)
let audioUnlocked = false;
function unlockAudioOnce(e) {
  if (audioUnlocked) return;
  if (e.target.closest("#btn-music")) return;
  audioUnlocked = true;
  if (audioEl.paused) {
    tryPlayAudio({ showHintIfBlocked: false });
  }
  window.removeEventListener("pointerdown", unlockAudioOnce);
}
window.addEventListener("pointerdown", unlockAudioOnce, { passive: true });

btnMusic.addEventListener("click", () => {
  audioUnlocked = true;
  toggleAudio();
});
audioPill.addEventListener("click", () => {
  audioUnlocked = true;
  tryPlayAudio({ showHintIfBlocked: false });
});
audioEl.addEventListener("play", syncMusicUI);
audioEl.addEventListener("pause", syncMusicUI);

/* ==========================================================================
   APPLY CONFIG TO ALL MODULES
   ========================================================================== */
function applyConfig(cfg, { preserveAudio = true } = {}) {
  currentConfig = cfg;
  document.title = cfg.pageTitle || `Chúc Mừng Sinh Nhật ${cfg.recipientName || ""} ♥`;
  document.documentElement.style.setProperty("--pink", cfg.particleColor || "#ff2e88");

  matrixRain.updateConfig(cfg);
  particleSeq.updateConfig(cfg);
  cardCtrl.applyConfig(cfg);
  heartCtrl.build(cfg.photos || []);
  carousel.setPhotos(cfg.photos || []);
  galaxyScene.rebuildDynamicContent(cfg);

  const trackSrc = cfg.music?.defaultTrack || "./assets/music/bgm.mp3";
  const resolved = new URL(trackSrc, window.location.href).href;
  if (!preserveAudio || audioEl.src !== resolved) {
    const wasPlaying = !audioEl.paused;
    audioEl.src = trackSrc;
    audioEl.volume = cfg.music?.volume ?? 0.65;
    if (wasPlaying) tryPlayAudio();
  }
}

/* ==========================================================================
   SCENE STATE MACHINE
   ========================================================================== */
async function goToScene(name, { forceRestart = false } = {}) {
  if (!sceneEls[name]) return;
  if (currentScene === name && !forceRestart) return;

  carousel.close();

  // Dừng tài nguyên của cảnh trước
  if (currentScene === "matrix") {
    particleSeq.stop();
  }
  if (currentScene === "galaxy" && name !== "galaxy") {
    galaxyScene.stop();
  }

  currentScene = name;
  document.body.dataset.scene = name;

  Object.entries(sceneEls).forEach(([key, el]) => {
    el.classList.toggle("scene--active", key === name);
  });
  stepBtns.forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.goto === name);
  });

  // Cập nhật hash nhẹ nhàng để dễ test / bookmark cảnh cụ thể (#card, #heart, #galaxy)
  if (history.replaceState) {
    const nextHash = name === "matrix" ? "" : `#${name}`;
    history.replaceState(null, "", window.location.pathname + window.location.search + nextHash);
  }

  if (name === "matrix") {
    matrixRain.start();
    particleSeq.play(() => goToScene("card"));
  } else if (name === "card") {
    matrixRain.start();
    cardCtrl.reset();
  } else if (name === "heart") {
    matrixRain.start();
    heartCtrl.animateIn();
  } else if (name === "galaxy") {
    // Tắt Matrix Rain sau khi mờ dần xong để tiết kiệm CPU/GPU cho Three.js
    setTimeout(() => {
      if (currentScene === "galaxy") matrixRain.stop();
    }, 920);

    galaxyFallback.classList.add("hidden");
    const ok = await galaxyScene.init(currentConfig);
    if (ok && currentScene === "galaxy") {
      galaxyScene.start({ regather: true });
      galaxyHint.classList.remove("is-faded");
      clearTimeout(galaxyHintTimer);
      galaxyHintTimer = setTimeout(() => {
        galaxyHint.classList.add("is-faded");
      }, 5500);
    }
  }
}

stepBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    goToScene(btn.dataset.goto, { forceRestart: btn.dataset.goto === "matrix" });
  });
});

btnReplay.addEventListener("click", () => {
  goToScene("matrix", { forceRestart: true });
});

/* ==========================================================================
   SETTINGS DRAWER (Live Customizer + Export config.js)
   ========================================================================== */
const settingsModal = document.getElementById("settings-modal");
const settingsBackdrop = document.getElementById("settings-backdrop");
const settingsClose = document.getElementById("settings-close");
const setName = document.getElementById("set-name");
const setSequence = document.getElementById("set-sequence");
const setMatrixText = document.getElementById("set-matrix-text");
const setParticleColor = document.getElementById("set-particle-color");
const setMusic = document.getElementById("set-music");
const setLetterTitle = document.getElementById("set-letter-title");
const setLetterBody = document.getElementById("set-letter-body");
const setWishes = document.getElementById("set-wishes");
const btnSaveSettings = document.getElementById("btn-save-settings");
const btnResetSettings = document.getElementById("btn-reset-settings");
const btnExportConfig = document.getElementById("btn-export-config");

function populateSettingsForm() {
  setName.value = currentConfig.recipientName || "";
  const seqStr = (currentConfig.sequence || [])
    .map((s) => (typeof s === "string" ? s : s.text).replace(/\n/g, "\\n"))
    .join("|");
  setSequence.value = seqStr;
  setMatrixText.value = (currentConfig.matrixText || "").trim();
  setParticleColor.value = currentConfig.particleColor || "#ff2e88";

  setMusic.innerHTML = "";
  const tracks = currentConfig.music?.tracks || [];
  tracks.forEach((t) => {
    const opt = document.createElement("option");
    opt.value = t.src;
    opt.textContent = t.label;
    if (t.src === currentConfig.music?.defaultTrack) opt.selected = true;
    setMusic.appendChild(opt);
  });

  setLetterTitle.value = currentConfig.card?.letterTitle || "";
  setLetterBody.value = currentConfig.card?.letterBody || "";
  setWishes.value = (currentConfig.galaxy?.wishes || []).join("\n");
}

function readSettingsForm() {
  const next = cloneDeep(currentConfig);
  const oldName = (next.recipientName || "").trim();
  const newName = setName.value.trim() || "BẠN";
  next.recipientName = newName;
  next.pageTitle = `Chúc Mừng Sinh Nhật ${newName} ♥`;

  let rawSeq = setSequence.value.trim();
  if (oldName && oldName !== newName && rawSeq.includes(oldName)) {
    rawSeq = rawSeq.split(oldName).join(newName);
  }
  const tokens = rawSeq.split("|").map((t) => t.trim()).filter(Boolean);
  if (tokens.length > 0) {
    next.sequence = tokens.map((tok, i) => {
      const text = tok.replace(/\\n/g, "\n");
      const isNum = /^[0-9]{1,2}$/.test(text);
      const isLast = i === tokens.length - 1;
      return {
        text,
        duration: isNum ? 1100 : isLast ? 2500 : 2050,
        fast: isNum
      };
    });
  }

  next.matrixText = (setMatrixText.value.trim() || "HAPPY BIRTHDAY") + " ";
  next.particleColor = setParticleColor.value || "#ff2e88";
  next.particleGlow = next.particleColor;
  next.music.defaultTrack = setMusic.value || next.music.defaultTrack;
  next.card.letterTitle = setLetterTitle.value.trim() || "Happy Birthday!";
  next.card.letterBody = setLetterBody.value;

  const wishes = setWishes.value
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  if (wishes.length > 0) next.galaxy.wishes = wishes;

  return next;
}

function openSettings() {
  populateSettingsForm();
  settingsModal.classList.add("is-open");
  settingsModal.setAttribute("aria-hidden", "false");
}

function closeSettings() {
  settingsModal.classList.remove("is-open");
  settingsModal.setAttribute("aria-hidden", "true");
}

btnSettings.addEventListener("click", openSettings);
settingsClose.addEventListener("click", closeSettings);
settingsBackdrop.addEventListener("click", closeSettings);

btnSaveSettings.addEventListener("click", () => {
  const updated = readSettingsForm();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  } catch {
    // ignore quota error
  }
  applyConfig(updated, { preserveAudio: false });
  closeSettings();
  goToScene("matrix", { forceRestart: true });
});

btnResetSettings.addEventListener("click", () => {
  localStorage.removeItem(STORAGE_KEY);
  const fresh = cloneDeep(window.GIFT_CONFIG || {});
  applyConfig(fresh, { preserveAudio: false });
  populateSettingsForm();
});

btnExportConfig.addEventListener("click", () => {
  const updated = readSettingsForm();
  const content = `/**\n * Cấu hình Love Matrix Birthday — Xuất từ bảng tùy chỉnh\n * Ghi đè file config.js ở thư mục gốc của dự án rồi đẩy lên GitHub Pages.\n */\n\nwindow.GIFT_CONFIG = ${JSON.stringify(updated, null, 2)};\n`;
  const blob = new Blob([content], { type: "application/javascript;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "config.js";
  a.click();
  URL.revokeObjectURL(url);
});

/* ==========================================================================
   BOOT
   ========================================================================== */
applyConfig(currentConfig, { preserveAudio: false });
tryPlayAudio({ showHintIfBlocked: true });

// Cho phép mở thẳng cảnh qua URL hash (#card, #heart, #galaxy)
const hashScene = window.location.hash.replace("#", "").toLowerCase();
const initialScene = sceneEls[hashScene] ? hashScene : "matrix";
goToScene(initialScene, { forceRestart: true });
