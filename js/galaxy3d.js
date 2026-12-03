/**
 * Scene 4: 3D Volumetric Beating Particle Heart + Falling Glowing Wishes & Photos (Three.js)
 * Adapted & upgraded from ThuongNT-ktpm/universe-and-you
 * Upgrades:
 *  - True plump 3D volumetric heart (Taubin implicit surface sampling) matching the video silhouette
 *  - Natural coral-rose-pink depth shading (no blown-out white additive blob)
 *  - High-DPI falling glowing Vietnamese wishes across 3D parallax depths
 *  - Center-cropped (object-fit: cover) crisp rounded photo sprites with raycast click-to-open
 *  - Ambient starfield + zero-allocation shooting star pool
 */

export class GalaxyHeartScene {
  constructor(mountEl, { onPhotoClick, onError }) {
    this.mountEl = mountEl;
    this.onPhotoClick = onPhotoClick;
    this.onError = onError;

    this.initialized = false;
    this.active = false;
    this.rafId = 0;

    this.THREE = null;
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.controls = null;
    this.clock = null;

    this.heartGroup = null;
    this.heartGeometry = null;
    this.heartPositions = null;
    this.heartTarget = null;
    this.heartScatter = null;
    this.heartDelays = null;
    this.heartCount = 0;
    this.gatherTime = 0;
    this.gatherDuration = 2.6;
    this.isGathering = false;

    this.fallingWishes = [];
    this.fallingPhotos = [];
    this.photoGroup = null;
    this.wishGroup = null;
    this.meteorPool = [];

    this.pointerDownPos = { x: 0, y: 0 };
    this.pointerDownTime = 0;
    this.config = null;
  }

  async init(config) {
    this.config = config;
    if (this.initialized) {
      this.rebuildDynamicContent(config);
      return true;
    }

    try {
      const [THREE, orbitMod] = await Promise.all([
        import("three"),
        import("three/addons/controls/OrbitControls.js")
      ]);
      this.THREE = THREE;
      const { OrbitControls } = orbitMod;

      const w = this.mountEl.clientWidth || window.innerWidth;
      const h = this.mountEl.clientHeight || window.innerHeight;

      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(54, w / h, 0.1, 400);
      this.camera.position.set(0, 0.6, w < 640 ? 31 : 25);

      this.renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: "high-performance"
      });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
      this.mountEl.innerHTML = "";
      this.mountEl.appendChild(this.renderer.domElement);

      this.controls = new OrbitControls(this.camera, this.renderer.domElement);
      this.controls.enableDamping = true;
      this.controls.dampingFactor = 0.055;
      this.controls.enablePan = false;
      this.controls.minDistance = 10;
      this.controls.maxDistance = 52;
      this.controls.rotateSpeed = 0.65;

      this.clock = new THREE.Clock();

      this._createStarfield();
      this._createHeartParticles(config);
      this._createMeteorPool();

      this.wishGroup = new THREE.Group();
      this.photoGroup = new THREE.Group();
      this.scene.add(this.wishGroup);
      this.scene.add(this.photoGroup);

      this._buildFallingWishes(config);
      this._buildFallingPhotos(config);

      this._bindEvents();
      this.initialized = true;
      return true;
    } catch (err) {
      console.error("[GalaxyHeartScene] Init failed:", err);
      this.onError?.(err);
      return false;
    }
  }

  rebuildDynamicContent(config) {
    this.config = config;
    if (!this.initialized) return;
    this._clearGroup(this.wishGroup);
    this._clearGroup(this.photoGroup);
    this.fallingWishes = [];
    this.fallingPhotos = [];
    this._buildFallingWishes(config);
    this._buildFallingPhotos(config);
  }

  _clearGroup(group) {
    if (!group) return;
    const disposedMaps = new Set();
    while (group.children.length > 0) {
      const child = group.children.pop();
      const map = child.material?.map;
      if (map && !disposedMaps.has(map)) {
        disposedMaps.add(map);
        map.dispose();
      }
      child.material?.dispose?.();
      child.geometry?.dispose?.();
    }
  }

  start({ regather = true } = {}) {
    if (!this.initialized) return;
    this.active = true;
    this.clock.getDelta();

    if (regather) {
      this.isGathering = true;
      this.gatherTime = 0;
      for (let i = 0; i < this.heartPositions.length; i++) {
        this.heartPositions[i] = this.heartScatter[i];
      }
      this.heartGeometry.attributes.position.needsUpdate = true;
      this.heartGroup.scale.set(1, 1, 1);
    }

    if (!this.rafId) {
      const loop = () => {
        if (!this.active) {
          this.rafId = 0;
          return;
        }
        const delta = Math.min(this.clock.getDelta(), 0.05);
        const elapsed = this.clock.elapsedTime;
        this._update(delta, elapsed);
        this.controls.update();
        this.renderer.render(this.scene, this.camera);
        this.rafId = requestAnimationFrame(loop);
      };
      this.rafId = requestAnimationFrame(loop);
    }
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _createStarfield() {
    const THREE = this.THREE;
    const count = 1100;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = [
      new THREE.Color("#ffffff"),
      new THREE.Color("#ffd1e3"),
      new THREE.Color("#ff9ebb")
    ];

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      pos[i3] = (Math.random() - 0.5) * 180;
      pos[i3 + 1] = (Math.random() - 0.5) * 140;
      pos[i3 + 2] = (Math.random() - 0.5) * 160;
      const c = palette[i % palette.length];
      col[i3] = c.r;
      col[i3 + 1] = c.g;
      col[i3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    geo.setAttribute("color", new THREE.BufferAttribute(col, 3));

    const mat = new THREE.PointsMaterial({
      size: 0.28,
      vertexColors: true,
      transparent: true,
      opacity: 0.55,
      depthWrite: false
    });

    this.starField = new THREE.Points(geo, mat);
    this.scene.add(this.starField);
  }

  _createHeartParticles(config) {
    const THREE = this.THREE;
    const gCfg = config.galaxy || {};
    const count = gCfg.heartParticleCount || 8200;
    this.heartCount = count;

    this.heartGroup = new THREE.Group();
    this.scene.add(this.heartGroup);

    const pos = new Float32Array(count * 3);
    const target = new Float32Array(count * 3);
    const scatter = new Float32Array(count * 3);
    const delays = new Float32Array(count);
    const colors = new Float32Array(count * 3);

    const paletteHex = gCfg.heartColors || ["#ff3b6b", "#ff5482", "#ff6f96", "#ff8fab", "#ffb3c6"];
    const palette = paletteHex.map((h) => new THREE.Color(h));
    const innerCol = new THREE.Color(gCfg.heartInnerColor || "#b8234b");
    const tmpCol = new THREE.Color();

    // Lấy mẫu bề mặt & thể tích trái tim 3D căng tròn (phương trình Taubin)
    // (x^2 + 9/4 z^2 + y^2 - 1)^3 - x^2 y^3 - 9/80 z^2 y^3 <= 0
    const heartScale = 4.65;
    let filled = 0;
    let attempts = 0;
    const maxAttempts = count * 40;

    while (filled < count && attempts < maxAttempts) {
      attempts++;
      const x = (Math.random() * 2 - 1) * 1.25;
      const y = (Math.random() * 2 - 1) * 1.25 + 0.08;
      const z = (Math.random() * 2 - 1) * 0.82;

      const a = x * x + 2.25 * z * z + y * y - 1;
      const y3 = y * y * y;
      const f = a * a * a - x * x * y3 - 0.1125 * z * z * y3;

      if (f <= 0) {
        // Ưu tiên mật độ dày ở lớp vỏ ngoài (-0.09 <= f <= 0) để trái tim 3D nổi khối rõ và bồng bềnh
        const isShell = f > -0.09;
        if (!isShell && Math.random() > 0.34) continue;

        const i3 = filled * 3;
        // Nhiễu nhẹ ở rìa tạo cảm giác hạt bông mềm giống clip
        const fuzz = isShell ? 0.045 : 0.02;
        const tx = (x + (Math.random() - 0.5) * fuzz) * heartScale;
        const ty = (y + (Math.random() - 0.5) * fuzz) * heartScale;
        const tz = (z + (Math.random() - 0.5) * fuzz) * heartScale * 1.05;

        target[i3] = tx;
        target[i3 + 1] = ty;
        target[i3 + 2] = tz;

        // Vị trí phân tán ban đầu để hội tụ vào
        const rad = 18 + Math.random() * 28;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        scatter[i3] = rad * Math.sin(phi) * Math.cos(theta);
        scatter[i3 + 1] = rad * Math.sin(phi) * Math.sin(theta);
        scatter[i3 + 2] = rad * Math.cos(phi);

        pos[i3] = tx;
        pos[i3 + 1] = ty;
        pos[i3 + 2] = tz;

        delays[filled] = Math.random() * 0.85;

        // Đổ bóng theo chiều sâu (vỏ sáng hồng pastel, lõi đậm hồng rượu)
        const base = palette[Math.floor(Math.random() * palette.length)];
        const shellFactor = isShell ? 0.72 + Math.random() * 0.28 : 0.18 + Math.random() * 0.35;
        const lightBoost = Math.max(0, (y + 0.6) * 0.22 + (z + 0.4) * 0.18);
        tmpCol.copy(innerCol).lerp(base, Math.min(1, shellFactor + lightBoost * 0.35));

        colors[i3] = tmpCol.r;
        colors[i3 + 1] = tmpCol.g;
        colors[i3 + 2] = tmpCol.b;

        filled++;
      }
    }

    this.heartPositions = pos;
    this.heartTarget = target;
    this.heartScatter = scatter;
    this.heartDelays = delays;

    this.heartGeometry = new THREE.BufferGeometry();
    this.heartGeometry.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    this.heartGeometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));

    // Texture hạt tròn mềm sắc nét
    const dotCanvas = document.createElement("canvas");
    dotCanvas.width = 32;
    dotCanvas.height = 32;
    const dctx = dotCanvas.getContext("2d");
    const grad = dctx.createRadialGradient(16, 16, 2, 16, 16, 15);
    grad.addColorStop(0, "rgba(255, 255, 255, 1)");
    grad.addColorStop(0.55, "rgba(255, 240, 245, 0.92)");
    grad.addColorStop(0.85, "rgba(255, 145, 180, 0.28)");
    grad.addColorStop(1, "rgba(255, 145, 180, 0)");
    dctx.fillStyle = grad;
    dctx.fillRect(0, 0, 32, 32);

    const heartMat = new THREE.PointsMaterial({
      size: 0.26,
      map: new THREE.CanvasTexture(dotCanvas),
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      alphaTest: 0.04,
      depthWrite: false
    });

    const points = new THREE.Points(this.heartGeometry, heartMat);
    this.heartGroup.add(points);

    // Quầng sáng hồng dịu phía sau trái tim
    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 128;
    glowCanvas.height = 128;
    const gctx = glowCanvas.getContext("2d");
    const gg = gctx.createRadialGradient(64, 64, 4, 64, 64, 64);
    gg.addColorStop(0, "rgba(255, 65, 125, 0.28)");
    gg.addColorStop(0.5, "rgba(255, 46, 118, 0.09)");
    gg.addColorStop(1, "rgba(0, 0, 0, 0)");
    gctx.fillStyle = gg;
    gctx.fillRect(0, 0, 128, 128);

    const glowSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: new THREE.CanvasTexture(glowCanvas),
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    glowSprite.scale.set(17, 17, 1);
    glowSprite.position.z = -1.5;
    this.heartGroup.add(glowSprite);
  }

  _createMeteorPool() {
    const THREE = this.THREE;
    this.meteorPool = [];
    for (let i = 0; i < 4; i++) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array([0, 0, 0, -4.5, -2.2, -3]), 3));
      const mat = new THREE.LineBasicMaterial({
        color: 0xffd6e7,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending
      });
      const line = new THREE.Line(geo, mat);
      line.visible = false;
      line.userData = { active: false, vx: 0, vy: 0, vz: 0, life: 0, decay: 0.02 };
      this.scene.add(line);
      this.meteorPool.push(line);
    }
  }

  _createWishTexture(text, variant = 0) {
    const c = document.createElement("canvas");
    const ctx = c.getContext("2d");
    const font = "700 44px 'Be Vietnam Pro', 'Segoe UI', sans-serif";
    ctx.font = font;
    const padX = 48;
    const textW = Math.ceil(ctx.measureText(text).width);
    c.width = textW + padX * 2;
    c.height = 104;

    ctx.font = font;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Viền phát sáng neon hồng dịu giống video
    ctx.shadowColor = variant % 2 === 0 ? "rgba(255, 46, 136, 0.95)" : "rgba(255, 92, 162, 0.9)";
    ctx.shadowBlur = 22;
    ctx.fillStyle = variant % 3 === 0 ? "#ffffff" : variant % 3 === 1 ? "#ffd6e6" : "#ff9ec4";
    ctx.fillText(text, c.width / 2, c.height / 2);

    ctx.shadowBlur = 6;
    ctx.fillText(text, c.width / 2, c.height / 2);

    const tex = new this.THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return { tex, aspect: c.width / c.height };
  }

  _buildFallingWishes(config) {
    const THREE = this.THREE;
    const wishes = config.galaxy?.wishes?.length
      ? config.galaxy.wishes
      : ["Chúc mừng sinh nhật ♥", "Tuổi mới luôn xinh đẹp", "Mong em luôn hạnh phúc"];

    const count = config.galaxy?.floatingWishCount || 38;
    // Cache texture theo câu chúc để tiết kiệm VRAM
    const texCache = wishes.map((w, idx) => this._createWishTexture(w, idx));

    for (let i = 0; i < count; i++) {
      const entry = texCache[i % texCache.length];
      const depthZ = -18 + Math.random() * 30; // [-18, +12]
      const depthNorm = (depthZ + 18) / 30;    // 0 xa -> 1 gần

      let x = (Math.random() - 0.5) * 44;
      // Tránh che trực diện chính tâm trái tim ở lớp gần
      if (depthZ > -2 && Math.abs(x) < 6.8) {
        x = x < 0 ? -7.2 - Math.random() * 12 : 7.2 + Math.random() * 12;
      }
      const y = (Math.random() - 0.5) * 32;

      const mat = new THREE.SpriteMaterial({
        map: entry.tex,
        transparent: true,
        opacity: 0.45 + depthNorm * 0.5,
        depthWrite: false
      });

      const sprite = new THREE.Sprite(mat);
      const hScale = 1.05 + depthNorm * 0.42 + Math.random() * 0.16;
      sprite.scale.set(hScale * entry.aspect, hScale, 1);
      sprite.position.set(x, y, depthZ);

      this.wishGroup.add(sprite);
      this.fallingWishes.push({
        sprite,
        speed: 1.05 + Math.random() * 1.45,
        baseX: x,
        swayAmp: 0.25 + Math.random() * 0.45,
        swayFreq: 0.4 + Math.random() * 0.5,
        phase: Math.random() * Math.PI * 2,
        topY: 17 + Math.random() * 5,
        bottomY: -17 - Math.random() * 4
      });
    }
  }

  _createRoundedPhotoTexture(img) {
    const size = 256;
    const radius = 24;
    const c = document.createElement("canvas");
    c.width = size;
    c.height = size;
    const ctx = c.getContext("2d");

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(radius, 0);
    ctx.lineTo(size - radius, 0);
    ctx.quadraticCurveTo(size, 0, size, radius);
    ctx.lineTo(size, size - radius);
    ctx.quadraticCurveTo(size, size, size - radius, size);
    ctx.lineTo(radius, size);
    ctx.quadraticCurveTo(0, size, 0, size - radius);
    ctx.lineTo(0, radius);
    ctx.quadraticCurveTo(0, 0, radius, 0);
    ctx.closePath();
    ctx.clip();

    // Crop chính giữa kiểu object-fit: cover để ảnh không bị méo
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(size / iw, size / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    ctx.drawImage(img, (size - dw) / 2, (size - dh) / 2, dw, dh);
    ctx.restore();

    // Viền hồng phấn mảnh
    ctx.strokeStyle = "rgba(255, 214, 230, 0.72)";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(radius, 3);
    ctx.lineTo(size - radius, 3);
    ctx.quadraticCurveTo(size - 3, 3, size - 3, radius);
    ctx.lineTo(size - 3, size - radius);
    ctx.quadraticCurveTo(size - 3, size - 3, size - radius, size - 3);
    ctx.lineTo(radius, size - 3);
    ctx.quadraticCurveTo(3, size - 3, 3, size - radius);
    ctx.lineTo(3, radius);
    ctx.quadraticCurveTo(3, 3, radius, 3);
    ctx.closePath();
    ctx.stroke();

    const tex = new this.THREE.CanvasTexture(c);
    tex.colorSpace = this.THREE.SRGBColorSpace;
    return tex;
  }

  _buildFallingPhotos(config) {
    const THREE = this.THREE;
    const photos = config.photos || [];
    if (!photos.length) return;

    const count = config.galaxy?.floatingPhotoCount || 28;
    const loader = new THREE.ImageLoader();
    loader.setCrossOrigin("anonymous");

    const loadedTextures = new Array(photos.length).fill(null);

    const spawnForIndex = (photoIdx, tex) => {
      for (let i = photoIdx; i < count; i += photos.length) {
        const depthZ = -16 + Math.random() * 27;
        const depthNorm = (depthZ + 16) / 27;
        let x = (Math.random() - 0.5) * 38;
        if (depthZ > -3 && Math.abs(x) < 6.6) {
          x = x < 0 ? -7 - Math.random() * 11 : 7 + Math.random() * 11;
        }
        const y = (Math.random() - 0.5) * 30;

        const mat = new THREE.SpriteMaterial({
          map: tex,
          transparent: true,
          opacity: 0.68 + depthNorm * 0.3,
          depthWrite: false
        });

        const sprite = new THREE.Sprite(mat);
        const s = 1.65 + depthNorm * 0.95 + Math.random() * 0.3;
        sprite.scale.set(s, s, 1);
        sprite.position.set(x, y, depthZ);
        sprite.userData = { photoIndex: photoIdx };

        this.photoGroup.add(sprite);
        this.fallingPhotos.push({
          sprite,
          speed: 0.95 + Math.random() * 1.25,
          baseX: x,
          swayAmp: 0.2 + Math.random() * 0.4,
          swayFreq: 0.35 + Math.random() * 0.4,
          phase: Math.random() * Math.PI * 2,
          topY: 18 + Math.random() * 4,
          bottomY: -18 - Math.random() * 4
        });
      }
    };

    photos.forEach((p, idx) => {
      loader.load(
        p.src,
        (img) => {
          if (!this.photoGroup) return;
          const tex = this._createRoundedPhotoTexture(img);
          loadedTextures[idx] = tex;
          spawnForIndex(idx, tex);
        },
        undefined,
        () => {
          // Bỏ qua nếu 1 ảnh bị thiếu
        }
      );
    });
  }

  _update(delta, elapsed) {
    // 1. Hội tụ & nhịp đập trái tim 3D
    if (this.isGathering) {
      this.gatherTime += delta;
      let done = true;
      const pos = this.heartPositions;
      const target = this.heartTarget;
      const scatter = this.heartScatter;
      const delays = this.heartDelays;

      for (let i = 0; i < this.heartCount; i++) {
        const t = Math.max(0, Math.min(1, (this.gatherTime - delays[i]) / 1.65));
        if (t < 1) done = false;
        const ease = 1 - Math.pow(1 - t, 3);
        const swirl = (1 - ease) * 1.1;

        const i3 = i * 3;
        let x = scatter[i3] + (target[i3] - scatter[i3]) * ease;
        let y = scatter[i3 + 1] + (target[i3 + 1] - scatter[i3 + 1]) * ease;
        let z = scatter[i3 + 2] + (target[i3 + 2] - scatter[i3 + 2]) * ease;

        if (swirl > 0.002) {
          const ca = Math.cos(swirl);
          const sa = Math.sin(swirl);
          const rx = x * ca - z * sa;
          z = x * sa + z * ca;
          x = rx;
        }

        pos[i3] = x;
        pos[i3 + 1] = y;
        pos[i3 + 2] = z;
      }

      this.heartGeometry.attributes.position.needsUpdate = true;
      this.heartGroup.rotation.y += delta * 0.28;
      if (done || this.gatherTime >= this.gatherDuration) {
        this.isGathering = false;
      }
    } else {
      // Nhịp đập đôi nhẹ nhàng (lub-dub) giống trái tim thật
      const beatPhase = (elapsed * 1.15) % 1;
      const beat1 = Math.exp(-Math.pow((beatPhase - 0.18) / 0.08, 2));
      const beat2 = 0.55 * Math.exp(-Math.pow((beatPhase - 0.36) / 0.09, 2));
      const s = 1 + (beat1 + beat2) * 0.055;
      this.heartGroup.scale.set(s, s, s);
      this.heartGroup.rotation.y = Math.sin(elapsed * 0.45) * 0.28 + elapsed * 0.08;
    }

    // 2. Chữ chúc phát sáng rơi chậm trong không gian 3D
    for (let i = 0; i < this.fallingWishes.length; i++) {
      const item = this.fallingWishes[i];
      item.sprite.position.y -= item.speed * delta;
      item.sprite.position.x = item.baseX + Math.sin(elapsed * item.swayFreq + item.phase) * item.swayAmp;
      if (item.sprite.position.y < item.bottomY) {
        item.sprite.position.y = item.topY;
      }
    }

    // 3. Ảnh kỷ niệm rơi chậm trong không gian 3D
    for (let i = 0; i < this.fallingPhotos.length; i++) {
      const item = this.fallingPhotos[i];
      item.sprite.position.y -= item.speed * delta;
      item.sprite.position.x = item.baseX + Math.sin(elapsed * item.swayFreq + item.phase) * item.swayAmp;
      if (item.sprite.position.y < item.bottomY) {
        item.sprite.position.y = item.topY;
      }
    }

    // 4. Nền sao xoay cực chậm
    if (this.starField) {
      this.starField.rotation.y += delta * 0.012;
    }

    // 5. Sao băng ngẫu nhiên (Zero-allocation pool từ universe-and-you)
    if (Math.random() < 0.016) {
      const m = this.meteorPool.find((it) => !it.userData.active);
      if (m) {
        m.position.set((Math.random() - 0.5) * 70, 18 + Math.random() * 14, -25 - Math.random() * 25);
        const sp = 0.65 + Math.random() * 0.55;
        m.userData.vx = -sp;
        m.userData.vy = -sp * 0.48;
        m.userData.vz = -sp * 0.2;
        m.userData.life = 1;
        m.userData.decay = 0.022 + Math.random() * 0.015;
        m.userData.active = true;
        m.visible = true;
      }
    }
    for (const m of this.meteorPool) {
      if (!m.userData.active) continue;
      m.position.x += m.userData.vx;
      m.position.y += m.userData.vy;
      m.position.z += m.userData.vz;
      m.userData.life -= m.userData.decay;
      m.material.opacity = Math.max(0, m.userData.life * 0.75);
      if (m.userData.life <= 0) {
        m.userData.active = false;
        m.visible = false;
      }
    }
  }

  _bindEvents() {
    window.addEventListener("resize", () => {
      if (!this.renderer || !this.camera) return;
      const w = this.mountEl.clientWidth || window.innerWidth;
      const h = this.mountEl.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    });

    const raycaster = new this.THREE.Raycaster();
    const mouse = new this.THREE.Vector2();
    const dom = this.renderer.domElement;

    dom.addEventListener("pointerdown", (e) => {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.pointerDownTime = performance.now();
    });

    dom.addEventListener("pointerup", (e) => {
      if (!this.active) return;
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      const dur = performance.now() - this.pointerDownTime;
      if (dist > 8 || dur > 340) return;

      const rect = dom.getBoundingClientRect();
      mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(mouse, this.camera);
      const hits = raycaster.intersectObjects(this.photoGroup.children);
      if (hits.length > 0) {
        const idx = hits[0].object.userData?.photoIndex ?? 0;
        this.onPhotoClick?.(idx);
      }
    });
  }
}
