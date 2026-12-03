/**
 * Scene 2: Interactive 3D Folding Birthday Greeting Card
 * Cover ("you are my love") -> Smooth 3D hinge fold-open into 2-page spread:
 *  - Left page: "For You" + 2 tilted Polaroid photos with washi tape
 *  - Right page: Scrollable handwritten Vietnamese birthday letter
 */

export class GreetingCardController {
  constructor({ onComplete, onPhotoClick }) {
    this.onComplete = onComplete;
    this.onPhotoClick = onPhotoClick;

    this.cardEl = document.getElementById("greeting-card");
    this.backdropEl = document.getElementById("card-backdrop");
    this.hintEl = document.getElementById("card-hint");
    this.nextBtn = document.getElementById("btn-card-next");
    this.scrollEl = document.getElementById("letter-scroll");
    this.fadeEl = document.getElementById("letter-fade");
    this.cueEl = document.getElementById("scroll-cue");

    this.coverTop = document.getElementById("cover-top");
    this.coverMid = document.getElementById("cover-mid");
    this.coverBot = document.getElementById("cover-bot");
    this.leftHeading = document.getElementById("card-left-heading");
    this.photo1 = document.getElementById("card-photo-1");
    this.photo2 = document.getElementById("card-photo-2");
    this.letterTitle = document.getElementById("letter-title");
    this.letterBody = document.getElementById("letter-body");
    this.letterSign = document.getElementById("letter-sign");

    this.isOpen = false;
    this.isExiting = false;

    this._bindEvents();
  }

  applyConfig(config) {
    const c = config.card || {};
    this.coverTop.textContent = c.coverTop || "you are";
    this.coverMid.textContent = c.coverMiddle || "my";
    this.coverBot.textContent = c.coverBottom || "love";
    this.hintEl.textContent = c.tapHint || "Chạm để mở thiệp ♥";
    this.leftHeading.textContent = c.leftHeading || "For You";

    const fallback1 = config.photos?.[0]?.src || "./assets/photos/1.jpg";
    const fallback2 = config.photos?.[1]?.src || "./assets/photos/2.jpg";
    this.photo1.querySelector("img").src = c.leftPhotos?.[0] || fallback1;
    this.photo2.querySelector("img").src = c.leftPhotos?.[1] || fallback2;

    this.letterTitle.textContent = c.letterTitle || "Happy Birthday!";
    this.letterBody.textContent = c.letterBody || "";
    this.letterSign.textContent = c.letterSign || "";

    requestAnimationFrame(() => this._updateScrollHint());
  }

  reset() {
    this.isOpen = false;
    this.isExiting = false;
    this.cardEl.classList.remove("is-open", "is-exiting");
    this.hintEl.classList.remove("hidden");
    this.nextBtn.classList.add("hidden");
    this.scrollEl.scrollTop = 0;
    requestAnimationFrame(() => this._updateScrollHint());
  }

  open() {
    if (this.isOpen || this.isExiting) return;
    this.isOpen = true;
    this.cardEl.classList.add("is-open");
    this.hintEl.classList.add("hidden");
    setTimeout(() => {
      if (this.isOpen && !this.isExiting) {
        this.nextBtn.classList.remove("hidden");
        this._updateScrollHint();
      }
    }, 450);
  }

  finish() {
    if (this.isExiting) return;
    this.isExiting = true;
    this.nextBtn.classList.add("hidden");
    this.cardEl.classList.remove("is-open");
    setTimeout(() => {
      this.cardEl.classList.add("is-exiting");
    }, 260);
    setTimeout(() => {
      if (typeof this.onComplete === "function") this.onComplete();
    }, 680);
  }

  _updateScrollHint() {
    const el = this.scrollEl;
    const hasMore = el.scrollHeight - el.clientHeight - el.scrollTop > 14;
    this.fadeEl.classList.toggle("is-hidden", !hasMore);
    this.cueEl.classList.toggle("is-hidden", !hasMore);
  }

  _bindEvents() {
    // Chạm vào bìa đóng để mở thiệp
    this.cardEl.addEventListener("click", (e) => {
      if (!this.isOpen) {
        e.stopPropagation();
        this.open();
      }
    });

    this.cardEl.addEventListener("keydown", (e) => {
      if ((e.key === "Enter" || e.key === " ") && !this.isOpen) {
        e.preventDefault();
        this.open();
      }
    });

    // Nhấn ảnh polaroid bên trang trái để phóng to bằng Carousel
    this.photo1.addEventListener("click", (e) => {
      if (!this.isOpen) return;
      e.stopPropagation();
      this.onPhotoClick?.(0);
    });
    this.photo2.addEventListener("click", (e) => {
      if (!this.isOpen) return;
      e.stopPropagation();
      this.onPhotoClick?.(1);
    });

    // Cập nhật gợi ý cuộn thư
    this.scrollEl.addEventListener("scroll", () => this._updateScrollHint(), { passive: true });
    window.addEventListener("resize", () => this._updateScrollHint());

    // Nút tiếp tục hoặc bấm ra vùng nền tối sau khi đã mở thiệp
    this.nextBtn.addEventListener("click", () => this.finish());
    this.backdropEl.addEventListener("click", () => {
      if (this.isOpen) {
        this.finish();
      } else {
        this.open();
      }
    });
  }
}
