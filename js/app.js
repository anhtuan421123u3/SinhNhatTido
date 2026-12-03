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
const FIXED_TRACK_SRC = "./assets/music/cho-chut-mashup.mp3";
const FIXED_TRACK_LABEL = "Chờ Chút x Nơi Này Có Anh";

function cloneDeep(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadConfig() {
  const base = cloneDeep(window.GIFT_CONFIG || {});
  const fixedMusic = {
    label: base.music?.label || FIXED_TRACK_LABEL,
    defaultTrack: base.music?.defaultTrack || FIXED_TRACK_SRC,
    volume: base.music?.volume ?? 0.72
  };
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return { ...base, music: fixedMusic };
    const parsed = JSON.parse(saved);
    return {
      ...base,
      ...parsed,
      card: { ...base.card, ...(parsed.card || {}), leftPhotos: base.card?.leftPhotos },
      galaxy: { ...base.galaxy, ...(parsed.galaxy || {}) },
      // Luôn lấy danh sách ảnh & nhạc mới nhất từ config.js (tránh bản lưu localStorage cũ trỏ vào file đã xóa)
      photos: base.photos,
      music: fixedMusic
    };
  } catch {
    return { ...base, music: fixedMusic };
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
const startGate = document.getElementById("start-gate");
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

function tryPlayAudio({ showHintIfBlocked = false, restart = false } = {}) {
  const trackSrc = currentConfig.music?.defaultTrack || FIXED_TRACK_SRC;
  const resolved = new URL(trackSrc, window.location.href).href;
  if (audioEl.src !== resolved) {
    audioEl.src = trackSrc;
  }
  audioEl.volume = currentConfig.music?.volume ?? 0.72;
  audioEl.muted = false;
  if (restart) {
    try {
      audioEl.currentTime = 0;
    } catch {
      // ignore if metadata not loaded yet
    }
  }
  const p = audioEl.play();
  if (p && typeof p.then === "function") {
    return p
      .then(() => {
        syncMusicUI();
        return true;
      })
      .catch(() => {
        if (showHintIfBlocked) {
          audioPill.classList.remove("hidden");
        }
        syncMusicUI();
        return false;
      });
  }
  syncMusicUI();
  return Promise.resolve(!audioEl.paused);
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
  if (e.target.closest("#btn-music") || e.target.closest("#start-gate")) return;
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

  const trackSrc = cfg.music?.defaultTrack || FIXED_TRACK_SRC;
  const resolved = new URL(trackSrc, window.location.href).href;
  audioEl.volume = cfg.music?.volume ?? 0.72;
  if (!preserveAudio && audioEl.src !== resolved) {
    const wasPlaying = !audioEl.paused;
    audioEl.src = trackSrc;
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
  hideStartGateImmediate();
  audioUnlocked = true;
  tryPlayAudio({ restart: true });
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
const setMusicLabel = document.getElementById("set-music-label");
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

  if (setMusicLabel) {
    setMusicLabel.textContent = `♪ ${currentConfig.music?.label || FIXED_TRACK_LABEL}`;
  }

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
  next.music = {
    label: currentConfig.music?.label || FIXED_TRACK_LABEL,
    defaultTrack: FIXED_TRACK_SRC,
    volume: currentConfig.music?.volume ?? 0.72
  };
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
  applyConfig(updated, { preserveAudio: true });
  closeSettings();
  hasBootStarted = true;
  hideStartGateImmediate();
  audioUnlocked = true;
  tryPlayAudio({ restart: true });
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
   BOOT — Tự phát nhạc ngay từ giây đếm ngược 3 → 2 → 1
   Nếu trình duyệt (iOS Safari / Chrome lần đầu) chặn autoplay có tiếng,
   giữ nền mưa Matrix + nút trái tim 1 chạm để nhạc và "3 → 2 → 1" chạy cùng lúc.
   ========================================================================== */
let hasBootStarted = false;

function hideStartGateImmediate() {
  if (!startGate) return;
  startGate.classList.add("hidden");
  startGate.classList.remove("is-leaving");
}

function launchExperience(sceneName, { fromGesture = false } = {}) {
  if (hasBootStarted) return;
  hasBootStarted = true;
  if (fromGesture) {
    audioUnlocked = true;
    tryPlayAudio({ restart: sceneName === "matrix" });
  }
  if (startGate && !startGate.classList.contains("hidden")) {
    startGate.classList.add("is-leaving");
    setTimeout(() => hideStartGateImmediate(), 360);
  }
  goToScene(sceneName, { forceRestart: true });
}

applyConfig(currentConfig, { preserveAudio: false });

const hashScene = window.location.hash.replace("#", "").toLowerCase();
const initialScene = sceneEls[hashScene] ? hashScene : "matrix";

// Cho nền mưa Matrix chạy ngay lập tức
matrixRain.start();

// Thử tự phát nhạc ngay khi vào trang
const playPromise = tryPlayAudio({
  showHintIfBlocked: initialScene !== "matrix",
  restart: false
});

// Nếu user bấm nút chuyển cảnh trên HUD trong lúc đang hiện start-gate
stepBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    if (!hasBootStarted) {
      hasBootStarted = true;
      audioUnlocked = true;
      hideStartGateImmediate();
      if (audioEl.paused) tryPlayAudio();
    }
  }, true);
});

const handleGateActivate = (e) => {
  e.preventDefault();
  launchExperience(initialScene, { fromGesture: true });
};
startGate.addEventListener("click", handleGateActivate);
startGate.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") handleGateActivate(e);
});

// Dự phòng nếu mạng quá chậm chưa resolve audio sau 1.6s: vẫn cho chạy cảnh chính
const slowBootTimer = setTimeout(() => {
  if (!hasBootStarted && startGate.classList.contains("hidden")) {
    launchExperience(initialScene, { fromGesture: false });
  }
}, 1600);

playPromise.then((started) => {
  clearTimeout(slowBootTimer);
  if (hasBootStarted) return;

  if (started) {
    // Trình duyệt cho phép autoplay -> chạy thẳng 3 → 2 → 1 có nhạc ngay, không cần bấm!
    audioUnlocked = true;
    launchExperience(initialScene, { fromGesture: false });
  } else if (initialScene === "matrix") {
    // Trình duyệt chặn autoplay có tiếng -> giữ màn chờ 1 chạm để nhạc vang đúng lúc "3 → 2 → 1"
    startGate.classList.remove("hidden");
  } else {
    launchExperience(initialScene, { fromGesture: false });
  }
});
