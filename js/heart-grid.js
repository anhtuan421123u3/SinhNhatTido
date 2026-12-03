/**
 * Scene 3: Pixel-Grid Heart Photo Mosaic (9x8 = 46 tiles)
 *        + Shared Swipeable Coverflow Polaroid Carousel Modal
 * Adapted from geniusinsanity/birthday-site's heart photo concept,
 * redesigned to match the crisp filled heart mosaic & 3-card polaroid carousel.
 */

const HEART_MATRIX = [
  [0, 1, 1, 0, 0, 0, 1, 1, 0],
  [1, 1, 1, 1, 0, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 1, 1, 1, 1, 1, 1, 1],
  [0, 1, 1, 1, 1, 1, 1, 1, 0],
  [0, 0, 1, 1, 1, 1, 1, 0, 0],
  [0, 0, 0, 1, 1, 1, 0, 0, 0],
  [0, 0, 0, 0, 1, 0, 0, 0, 0]
];

export class HeartMosaicController {
  constructor({ onTileClick, onNextScene }) {
    this.mosaicEl = document.getElementById("heart-mosaic");
    this.nextBtn = document.getElementById("btn-to-galaxy");
    this.onTileClick = onTileClick;
    this.tiles = [];

    this.nextBtn.addEventListener("click", () => {
      onNextScene?.();
    });
  }

  build(photos) {
    this.mosaicEl.innerHTML = "";
    this.tiles = [];
    const list = photos && photos.length ? photos : [];
    if (!list.length) return;

    const totalPhotos = list.length;
    const centerR = 3.1;
    const centerC = 4.0;
    const frag = document.createDocumentFragment();

    HEART_MATRIX.forEach((row, r) => {
      row.forEach((cell, c) => {
        if (!cell) {
          const empty = document.createElement("div");
          empty.className = "heart-cell--empty";
          empty.setAttribute("aria-hidden", "true");
          frag.appendChild(empty);
          return;
        }

        // Phối chỉ số ảnh để các ô cạnh nhau đa dạng, không bị lặp hàng dọc/ngang
        const photoIdx = (r * 3 + c * 5 + Math.floor(r / 2)) % totalPhotos;
        const item = list[photoIdx];

        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "heart-tile";
        btn.setAttribute("role", "listitem");
        btn.setAttribute("aria-label", `Xem ảnh ${photoIdx + 1}: ${item.caption || "Kỷ niệm"}`);

        const dist = Math.hypot(r - centerR, c - centerC);
        btn.style.setProperty("--delay", `${Math.round(dist * 75)}ms`);

        const img = document.createElement("img");
        img.src = item.src;
        img.alt = item.caption || `Ảnh ${photoIdx + 1}`;
        img.loading = "eager";
        img.decoding = "async";
        btn.appendChild(img);

        btn.addEventListener("click", () => {
          this.onTileClick?.(photoIdx);
        });

        this.tiles.push(btn);
        frag.appendChild(btn);
      });
    });

    this.mosaicEl.appendChild(frag);
  }

  animateIn() {
    this.tiles.forEach((tile) => tile.classList.remove("is-shown"));
    // Trigger reflow 1 lần để animation pop-in chạy lại mượt mà
    void this.mosaicEl.offsetWidth;
    this.tiles.forEach((tile) => tile.classList.add("is-shown"));
  }
}

/* ==========================================================================
   COVERFLOW POLAROID CAROUSEL (Dùng chung cho Cảnh 2, 3, 4)
   ========================================================================== */
export class PolaroidCarousel {
  constructor() {
    this.modalEl = document.getElementById("carousel-modal");
    this.backdropEl = document.getElementById("carousel-backdrop");
    this.viewportEl = document.getElementById("carousel-viewport");
    this.trackEl = document.getElementById("carousel-track");
    this.closeBtn = document.getElementById("carousel-close");
    this.prevBtn = document.getElementById("carousel-prev");
    this.nextBtn = document.getElementById("carousel-next");
    this.counterEl = document.getElementById("carousel-counter");

    this.photos = [];
    this.slides = [];
    this.index = 0;
    this.isOpen = false;

    this.dragging = false;
    this.dragStartX = 0;
    this.dragDeltaX = 0;
    this.movedDuringDrag = false;

    this._bindEvents();
  }

  setPhotos(photos) {
    this.photos = photos || [];
    this.trackEl.innerHTML = "";
    this.slides = [];

    const frag = document.createDocumentFragment();
    this.photos.forEach((photo, i) => {
      const card = document.createElement("article");
      card.className = "polaroid-slide";
      card.innerHTML = `
        <div class="polaroid-frame">
          <img src="${this._escapeAttr(photo.src)}" alt="${this._escapeAttr(photo.caption || `Ảnh ${i + 1}`)}" draggable="false" />
        </div>
        <div class="polaroid-meta">
          <div class="polaroid-caption">${this._escapeHtml(photo.caption || "For You")}</div>
          <div class="polaroid-divider"></div>
          ${photo.sub ? `<div class="polaroid-sub">${this._escapeHtml(photo.sub)}</div>` : ""}
        </div>
      `;

      card.addEventListener("click", (e) => {
        if (this.movedDuringDrag) return;
        const diff = this._signedOffset(i, this.index, this.photos.length);
        if (diff !== 0) {
          e.stopPropagation();
          this.goTo(i);
        }
      });

      this.slides.push(card);
      frag.appendChild(card);
    });

    this.trackEl.appendChild(frag);
    this._layout(0);
  }

  open(startIndex = 0) {
    if (!this.photos.length) return;
    this.index = ((startIndex % this.photos.length) + this.photos.length) % this.photos.length;
    this.isOpen = true;
    this.modalEl.classList.add("is-open");
    this.modalEl.setAttribute("aria-hidden", "false");
    this._layout(0);
  }

  close() {
    this.isOpen = false;
    this.dragging = false;
    this.dragDeltaX = 0;
    this.modalEl.classList.remove("is-open");
    this.modalEl.setAttribute("aria-hidden", "true");
  }

  goTo(nextIndex) {
    const n = this.photos.length;
    if (!n) return;
    this.index = ((nextIndex % n) + n) % n;
    this._layout(0);
  }

  step(delta) {
    this.goTo(this.index + delta);
  }

  _signedOffset(itemIdx, currentIdx, total) {
    if (total <= 1) return 0;
    let diff = itemIdx - currentIdx;
    const half = total / 2;
    if (diff > half) diff -= total;
    if (diff < -half) diff += total;
    return diff;
  }

  _layout(dragPx = 0) {
    const n = this.slides.length;
    if (!n) return;

    const cardW = this.trackEl.offsetWidth || 300;
    const spacing = cardW * 1.12;
    const dragFrac = dragPx / spacing;

    for (let i = 0; i < n; i++) {
      const slide = this.slides[i];
      const d = this._signedOffset(i, this.index, n) + dragFrac;
      const absD = Math.abs(d);

      if (absD > 2.4) {
        slide.style.opacity = "0";
        slide.style.pointerEvents = "none";
        slide.style.transform = `translate3d(${d * spacing}px, 0, 0) scale(0.7)`;
        slide.style.zIndex = "0";
        continue;
      }

      const scale = Math.max(0.76, 1 - absD * 0.16);
      const opacity = absD < 0.05 ? 1 : Math.max(0, 0.72 - absD * 0.34);
      const brightness = Math.max(0.55, 1 - absD * 0.28);
      const rotateY = Math.max(-14, Math.min(14, -d * 8));

      slide.style.transform = `translate3d(${d * spacing}px, ${absD * 10}px, 0) scale(${scale}) perspective(900px) rotateY(${rotateY}deg)`;
      slide.style.opacity = String(opacity);
      slide.style.filter = `brightness(${brightness})`;
      slide.style.zIndex = String(10 - Math.round(absD * 3));
      slide.style.pointerEvents = absD <= 1.45 ? "auto" : "none";
    }

    this.counterEl.textContent = `${this.index + 1} / ${n}`;
  }

  _bindEvents() {
    this.closeBtn.addEventListener("click", () => this.close());
    this.backdropEl.addEventListener("click", () => this.close());
    this.prevBtn.addEventListener("click", () => this.step(-1));
    this.nextBtn.addEventListener("click", () => this.step(1));

    // Kéo / vuốt ngang mượt bằng Pointer Events
    this.viewportEl.addEventListener("pointerdown", (e) => {
      if (!this.isOpen) return;
      this.dragging = true;
      this.dragStartX = e.clientX;
      this.dragDeltaX = 0;
      this.movedDuringDrag = false;
      this.slides.forEach((s) => s.classList.add("is-dragging"));
      this.viewportEl.setPointerCapture?.(e.pointerId);
    });

    this.viewportEl.addEventListener("pointermove", (e) => {
      if (!this.dragging) return;
      this.dragDeltaX = e.clientX - this.dragStartX;
      if (Math.abs(this.dragDeltaX) > 6) this.movedDuringDrag = true;
      this._layout(this.dragDeltaX);
    });

    const endDrag = (e) => {
      if (!this.dragging) return;
      this.dragging = false;
      this.slides.forEach((s) => s.classList.remove("is-dragging"));
      const threshold = 52;
      if (this.dragDeltaX < -threshold) {
        this.step(1);
      } else if (this.dragDeltaX > threshold) {
        this.step(-1);
      } else {
        this._layout(0);
      }
      // Nhấn vào vùng trống trong viewport để đóng nhanh
      if (!this.movedDuringDrag && e.target === this.viewportEl) {
        this.close();
      }
      setTimeout(() => { this.movedDuringDrag = false; }, 40);
    };

    this.viewportEl.addEventListener("pointerup", endDrag);
    this.viewportEl.addEventListener("pointercancel", endDrag);

    window.addEventListener("keydown", (e) => {
      if (!this.isOpen) return;
      if (e.key === "Escape") this.close();
      else if (e.key === "ArrowLeft") this.step(-1);
      else if (e.key === "ArrowRight") this.step(1);
    });

    window.addEventListener("resize", () => {
      if (this.isOpen) this._layout(0);
    });
  }

  _escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (ch) => (
      { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]
    ));
  }

  _escapeAttr(str) {
    return this._escapeHtml(str);
  }
}
