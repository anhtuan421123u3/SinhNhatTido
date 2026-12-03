/**
 * Matrix Rain + Shape Shifter Dot-Matrix Particle Engine
 * Adapted & upgraded from geniusinsanity/birthday-site (Shape Shifter / Kenneth Cachia)
 * Upgrades:
 *  - Smooth RAF timing & DPR scaling
 *  - Pre-rendered neon dot sprite (60 FPS even with thousands of dots)
 *  - Crisp Vietnamese diacritics + multi-line (\n) support
 *  - Inline geometric vector heart for ♥ / ❤
 *  - O(n) Fisher-Yates point assignment (no O(n^2) slice stutter)
 */

function hexToRgb(hex) {
  const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex || "#ff2e88");
  return m
    ? { r: parseInt(m[1], 16), g: parseInt(m[2], 16), b: parseInt(m[3], 16) }
    : { r: 255, g: 46, b: 136 };
}

function createDotSprite(colorHex, glowHex) {
  const c = document.createElement("canvas");
  const size = 32;
  c.width = size;
  c.height = size;
  const ctx = c.getContext("2d");
  const rgb = hexToRgb(colorHex);
  const glow = hexToRgb(glowHex || colorHex);

  const grad = ctx.createRadialGradient(size / 2, size / 2, 1, size / 2, size / 2, size / 2);
  grad.addColorStop(0, `rgba(255, 225, 240, 1)`);
  grad.addColorStop(0.28, `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, 0.98)`);
  grad.addColorStop(0.55, `rgba(${glow.r}, ${glow.g}, ${glow.b}, 0.45)`);
  grad.addColorStop(1, `rgba(${glow.r}, ${glow.g}, ${glow.b}, 0)`);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return c;
}

/* ==========================================================================
   1. MATRIX RAIN BACKGROUND
   ========================================================================== */
export class MatrixRain {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.running = false;
    this.rafId = 0;
    this.lastStep = 0;
    this.stepMs = 54;
    this.drops = [];
    this.speeds = [];
    this.colColorType = [];
    this.charIndices = [];
    this.fontSize = 15;
    this.updateConfig(config);
    this._onResize = () => this.resize();
    window.addEventListener("resize", this._onResize);
    this.resize();
  }

  updateConfig(config) {
    const raw = (config.matrixText || "HAPPY BIRTHDAY ").trim();
    this.chars = (raw.length > 0 ? raw + " " : "HAPPY BIRTHDAY ").split("");
    this.colorPrimary = config.matrixColorPrimary || "#f7dce8";
    this.colorSecondary = config.matrixColorSecondary || "#ff7eb3";
  }

  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    this.width = w;
    this.height = h;
    this.canvas.width = w;
    this.canvas.height = h;

    this.fontSize = w < 640 ? 12 : w < 1024 ? 14 : 15;
    this.colWidth = Math.round(this.fontSize * 1.18);
    const cols = Math.ceil(w / this.colWidth) + 1;
    const maxRows = Math.ceil(h / this.fontSize) + 4;

    this.drops = new Array(cols);
    this.speeds = new Array(cols);
    this.colColorType = new Array(cols);
    this.charIndices = new Array(cols);

    for (let i = 0; i < cols; i++) {
      // Khởi tạo rải đều ngẫu nhiên để màn mưa đẹp ngay từ khung hình đầu tiên
      this.drops[i] = Math.floor(Math.random() * maxRows) - Math.floor(maxRows * 0.5);
      this.speeds[i] = Math.random() < 0.35 ? 0.65 : 1;
      this.colColorType[i] = Math.random() < 0.56 ? 0 : 1;
      this.charIndices[i] = Math.floor(Math.random() * this.chars.length);
    }

    this.ctx.fillStyle = "#000000";
    this.ctx.fillRect(0, 0, w, h);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.lastStep = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      if (now - this.lastStep >= this.stepMs) {
        this.lastStep = now;
        this.draw();
      }
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  draw() {
    const { ctx, width, height, fontSize, colWidth, chars } = this;
    ctx.fillStyle = "rgba(0, 0, 0, 0.085)";
    ctx.fillRect(0, 0, width, height);

    ctx.font = `600 ${fontSize}px 'Be Vietnam Pro', Consolas, monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const maxRows = Math.ceil(height / fontSize) + 2;

    for (let i = 0; i < this.drops.length; i++) {
      const row = Math.floor(this.drops[i]);
      if (row >= 0 && row < maxRows) {
        const x = i * colWidth + colWidth * 0.5;
        const y = row * fontSize;

        // Ký tự tuần tự dọc theo chuỗi "HAPPY BIRTHDAY " giống video gốc
        const ch = chars[this.charIndices[i] % chars.length];
        if (ch !== " ") {
          const isHeadBright = Math.random() < 0.14;
          ctx.fillStyle = isHeadBright
            ? "#ffffff"
            : this.colColorType[i] === 0
              ? this.colorPrimary
              : this.colorSecondary;
          ctx.globalAlpha = isHeadBright ? 0.92 : 0.72;
          ctx.fillText(ch, x, y);
        }
        this.charIndices[i] = (this.charIndices[i] + 1) % chars.length;
      }

      this.drops[i] += this.speeds[i];
      if (this.drops[i] * fontSize > height && Math.random() > 0.965) {
        this.drops[i] = -Math.floor(Math.random() * 14);
        this.colColorType[i] = Math.random() < 0.56 ? 0 : 1;
        this.charIndices[i] = 0;
      }
    }
    ctx.globalAlpha = 1;
  }
}

/* ==========================================================================
   2. DOT-MATRIX PARTICLE TEXT SEQUENCE (SHAPE SHIFTER)
   ========================================================================== */
function drawVectorHeart(ctx, cx, cy, size) {
  const s = size * 0.52;
  ctx.save();
  ctx.translate(cx, cy + s * 0.12);
  ctx.beginPath();
  ctx.moveTo(0, s * 0.78);
  ctx.bezierCurveTo(-s * 1.15, s * 0.15, -s * 1.15, -s * 0.78, -s * 0.52, -s * 0.86);
  ctx.bezierCurveTo(-s * 0.14, -s * 0.9, 0, -s * 0.58, 0, -s * 0.44);
  ctx.bezierCurveTo(0, -s * 0.58, s * 0.14, -s * 0.9, s * 0.52, -s * 0.86);
  ctx.bezierCurveTo(s * 1.15, -s * 0.78, s * 1.15, s * 0.15, 0, s * 0.78);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export class ParticleSequence {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.offCanvas = document.createElement("canvas");
    this.offCtx = this.offCanvas.getContext("2d", { willReadFrequently: true });
    this.dots = [];
    this.running = false;
    this.rafId = 0;
    this.timers = [];
    this.currentText = "";
    this.updateConfig(config);
    this._onResize = () => {
      this.resize();
      if (this.running && this.currentText) {
        this.switchShape(this.buildTextDots(this.currentText), true);
      }
    };
    window.addEventListener("resize", this._onResize);
    this.resize();
  }

  updateConfig(config) {
    this.config = config;
    this.dotSprite = createDotSprite(config.particleColor, config.particleGlow);
  }

  getGap() {
    const w = window.innerWidth;
    if (w < 540) return 4;
    if (w < 960) return 6;
    return 7;
  }

  getDotRadius() {
    const w = window.innerWidth;
    if (w < 540) return 2.9;
    if (w < 960) return 4.2;
    return 5.0;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.w = window.innerWidth;
    this.h = window.innerHeight;
    this.canvas.width = Math.floor(this.w * dpr);
    this.canvas.height = Math.floor(this.h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const gap = this.getGap();
    this.offCanvas.width = Math.max(gap, Math.floor(this.w / gap) * gap);
    this.offCanvas.height = Math.max(gap, Math.floor(this.h / gap) * gap);
  }

  buildTextDots(rawText) {
    const gap = this.getGap();
    const octx = this.offCtx;
    const ow = this.offCanvas.width;
    const oh = this.offCanvas.height;

    const text = String(rawText || "").replace(/\\n/g, "\n").trim();
    if (!text) return [];

    const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
    const isSingleDigit = lines.length === 1 && /^[0-9]{1,2}$/.test(lines[0]);
    const fontFamily = "'Be Vietnam Pro', 'Segoe UI', Arial, sans-serif";

    // Đo kích thước chữ tối ưu để vừa màn hình mà vẫn to, rõ dấu tiếng Việt
    const baseSize = 200;
    const heartToken = "♥";
    const normLines = lines.map((line) => line.replace(/[❤❤️💗💖💕]/g, heartToken));

    octx.font = `900 ${baseSize}px ${fontFamily}`;
    let maxLineWidth = 1;
    for (const line of normLines) {
      const mWidth = this._measureLineWithHearts(octx, line, baseSize);
      if (mWidth > maxLineWidth) maxLineWidth = mWidth;
    }

    const maxW = ow * (isSingleDigit ? 0.55 : 0.86);
    const maxH = oh * (isSingleDigit ? 0.68 : lines.length > 1 ? 0.56 : 0.34);
    const lineHeightFactor = 1.24;

    const fontSizeByW = (maxW / maxLineWidth) * baseSize;
    const fontSizeByH = maxH / (lines.length * lineHeightFactor);
    const finalSize = Math.max(36, Math.min(fontSizeByW, fontSizeByH, isSingleDigit ? oh * 0.68 : 260));

    octx.clearRect(0, 0, ow, oh);
    octx.fillStyle = "#ff2e88";
    octx.font = `900 ${finalSize}px ${fontFamily}`;
    octx.textBaseline = "middle";
    octx.textAlign = "left";

    const lineStep = finalSize * lineHeightFactor;
    const totalH = lineStep * (normLines.length - 1);
    const startY = oh / 2 - totalH / 2 + finalSize * 0.04;

    normLines.forEach((line, idx) => {
      const lw = this._measureLineWithHearts(octx, line, finalSize);
      let cursorX = (ow - lw) / 2;
      const y = startY + idx * lineStep;

      const parts = line.split(/(♥)/g);
      for (const part of parts) {
        if (!part) continue;
        if (part === "♥") {
          const heartW = finalSize * 0.96;
          drawVectorHeart(octx, cursorX + heartW * 0.5, y - finalSize * 0.03, finalSize * 0.92);
          cursorX += heartW;
        } else {
          octx.fillText(part, cursorX, y);
          cursorX += octx.measureText(part).width;
        }
      }
    });

    const imgData = octx.getImageData(0, 0, ow, oh).data;
    const points = [];
    for (let y = 0; y < oh; y += gap) {
      const rowOffset = y * ow;
      for (let x = 0; x < ow; x += gap) {
        if (imgData[(rowOffset + x) * 4 + 3] > 115) {
          points.push({ x, y });
        }
      }
    }
    return points;
  }

  _measureLineWithHearts(ctx, line, fontSize) {
    let total = 0;
    const parts = line.split(/(♥)/g);
    for (const part of parts) {
      if (!part) continue;
      total += part === "♥" ? fontSize * 0.96 : ctx.measureText(part).width;
    }
    return total;
  }

  switchShape(targetPoints, fast = false) {
    const rBase = this.getDotRadius();
    // Fisher-Yates shuffle O(n) để hạt bay đổi chữ tự nhiên, không giật
    for (let i = targetPoints.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = targetPoints[i];
      targetPoints[i] = targetPoints[j];
      targetPoints[j] = tmp;
    }

    while (this.dots.length < targetPoints.length) {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * Math.min(this.w, this.h) * 0.38;
      this.dots.push({
        x: this.w / 2 + Math.cos(angle) * dist,
        y: this.h / 2 + Math.sin(angle) * dist,
        tx: this.w / 2,
        ty: this.h / 2,
        r: rBase * (0.6 + Math.random() * 0.6),
        tr: rBase,
        a: 0,
        ta: 1,
        ease: 0.14,
        settled: false,
        phase: Math.random() * Math.PI * 2,
        delay: 0
      });
    }

    const needed = targetPoints.length;
    for (let i = 0; i < needed; i++) {
      const d = this.dots[i];
      const pt = targetPoints[i];
      d.tx = pt.x;
      d.ty = pt.y;
      d.tr = rBase;
      d.ta = 1;
      d.ease = fast ? 0.22 : 0.135;
      d.delay = fast ? Math.floor(Math.random() * 4) : Math.floor(Math.random() * 10);
      d.settled = true;
    }

    // Các hạt dư phân tán mờ ra nền
    for (let i = needed; i < this.dots.length; i++) {
      const d = this.dots[i];
      if (d.settled || d.ta > 0) {
        const angle = Math.random() * Math.PI * 2;
        const spread = Math.max(this.w, this.h) * (0.25 + Math.random() * 0.35);
        d.tx = this.w / 2 + Math.cos(angle) * spread;
        d.ty = this.h / 2 + Math.sin(angle) * spread;
        d.tr = rBase * 0.45;
        d.ta = 0;
        d.ease = 0.065;
        d.delay = 0;
        d.settled = false;
      }
    }
  }

  dissolveOut() {
    this.currentText = "";
    const rBase = this.getDotRadius();
    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i];
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.max(this.w, this.h) * (0.3 + Math.random() * 0.35);
      d.tx = this.w / 2 + Math.cos(angle) * dist;
      d.ty = this.h / 2 + Math.sin(angle) * dist;
      d.tr = rBase * 0.35;
      d.ta = 0;
      d.ease = 0.08;
      d.settled = false;
    }
  }

  _schedule(fn, ms) {
    const id = setTimeout(fn, ms);
    this.timers.push(id);
    return id;
  }

  clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
  }

  async play(onComplete) {
    this.stop();
    this.dots = [];
    this.running = true;

    // Chờ font Be Vietnam Pro tải xong để dấu tiếng Việt sắc nét
    try {
      await Promise.race([
        document.fonts.ready,
        new Promise((r) => setTimeout(r, 1200))
      ]);
    } catch {
      // ignore
    }
    if (!this.running) return;

    this.resize();
    this._startLoop();

    const seq = this.config.sequence || [];
    let elapsed = 120;

    seq.forEach((step) => {
      const item = typeof step === "string" ? { text: step, duration: 1900 } : step;
      this._schedule(() => {
        if (!this.running) return;
        this.currentText = item.text;
        const pts = this.buildTextDots(item.text);
        this.switchShape(pts, Boolean(item.fast));
      }, elapsed);
      elapsed += item.duration || 1900;
    });

    // Tản hạt ra rồi chuyển sang Cảnh 2 (Thiệp)
    this._schedule(() => {
      if (!this.running) return;
      this.dissolveOut();
    }, elapsed);

    this._schedule(() => {
      if (!this.running) return;
      this.stop();
      if (typeof onComplete === "function") onComplete();
    }, elapsed + 620);
  }

  _startLoop() {
    const render = (now) => {
      if (!this.running) return;
      const ctx = this.ctx;
      const sprite = this.dotSprite;
      ctx.clearRect(0, 0, this.w, this.h);

      const t = now * 0.004;
      for (let i = 0; i < this.dots.length; i++) {
        const d = this.dots[i];
        if (d.delay > 0) {
          d.delay--;
        } else {
          d.x += (d.tx - d.x) * d.ease;
          d.y += (d.ty - d.y) * d.ease;
          d.r += (d.tr - d.r) * 0.14;
          d.a += (d.ta - d.a) * 0.14;
        }

        if (d.a < 0.02) continue;

        // Rung nhẹ cực nhỏ để giữ mặt lưới LED sắc nét giống video
        const jx = d.settled ? Math.sin(t + d.phase) * 0.25 : 0;
        const jy = d.settled ? Math.cos(t * 0.9 + d.phase) * 0.25 : 0;
        const size = d.r * 2.15;

        ctx.globalAlpha = Math.min(1, d.a);
        ctx.drawImage(sprite, d.x + jx - size / 2, d.y + jy - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      this.rafId = requestAnimationFrame(render);
    };
    this.rafId = requestAnimationFrame(render);
  }

  stop() {
    this.clearTimers();
    this.running = false;
    this.currentText = "";
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.ctx.clearRect(0, 0, this.w || 0, this.h || 0);
  }
}
