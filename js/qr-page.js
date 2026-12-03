/**
 * Heart QR & Birthday Calendar Card Generator
 * Adapted from Panbap/HeartQR (uses Panbap's pixel-heart formula & qrcode.js)
 * Added "Thiệp lịch Sinh nhật" preset matching the intro card in the reference video.
 */

const canvas = document.getElementById("heart-canvas");
const ctx = canvas.getContext("2d");

const urlInput = document.getElementById("qr-url");
const titleInput = document.getElementById("qr-title");
const nameInput = document.getElementById("qr-name");
const ribbonInput = document.getElementById("qr-ribbon");
const colorInput = document.getElementById("qr-color");
const bgInput = document.getElementById("qr-bg");
const useBgCheckbox = document.getElementById("qr-use-bg");
const errorEl = document.getElementById("qr-error");
const localWarnEl = document.getElementById("qr-local-warn");
const calendarFields = document.getElementById("calendar-fields");
const classicFields = document.getElementById("classic-fields");
const modeTabs = Array.from(document.querySelectorAll(".mode-tab"));
const btnRedraw = document.getElementById("btn-redraw");
const btnDownload = document.getElementById("btn-download");

let mode = "calendar";
let seed = 1337;

const bgImage = new Image();
bgImage.src = "./assets/qr/loves.png";
bgImage.onload = () => {
  if (mode === "classic" && useBgCheckbox.checked) render();
};

function seededRandom() {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
}

function roundRect(ctx, x, y, w, h, r) {
  const rad = typeof r === "number" ? { tl: r, tr: r, br: r, bl: r } : r;
  ctx.beginPath();
  ctx.moveTo(x + rad.tl, y);
  ctx.lineTo(x + w - rad.tr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad.tr);
  ctx.lineTo(x + w, y + h - rad.br);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad.br, y + h);
  ctx.lineTo(x + rad.bl, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad.bl);
  ctx.lineTo(x, y + rad.tl);
  ctx.quadraticCurveTo(x, y, x + rad.tl, y);
  ctx.closePath();
}

function drawBalloon(cx, cy, rx, ry, colorTop, colorBot, tilt = 0) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tilt);

  // Dây bóng bay
  ctx.strokeStyle = "rgba(180, 90, 110, 0.45)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, ry);
  ctx.bezierCurveTo(-14, ry + 55, 16, ry + 110, -4, ry + 170);
  ctx.stroke();

  // Thân bóng
  const g = ctx.createRadialGradient(-rx * 0.32, -ry * 0.32, rx * 0.08, 0, 0, ry * 1.15);
  g.addColorStop(0, "#ffffff");
  g.addColorStop(0.28, colorTop);
  g.addColorStop(1, colorBot);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // Nút buộc bóng
  ctx.fillStyle = colorBot;
  ctx.beginPath();
  ctx.moveTo(-6, ry + 5);
  ctx.lineTo(6, ry + 5);
  ctx.lineTo(0, ry - 2);
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawGiftBox(x, y, w, h, boxColor, ribbonColor, rot = 0) {
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(rot);

  ctx.shadowColor = "rgba(120, 35, 55, 0.22)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;

  ctx.fillStyle = boxColor;
  roundRect(ctx, -w / 2, -h / 2, w, h, 10);
  ctx.fill();
  ctx.shadowColor = "transparent";

  // Nắp hộp
  ctx.fillStyle = "#fff8fa";
  roundRect(ctx, -w / 2 - 5, -h / 2 - 4, w + 10, h * 0.28, 7);
  ctx.fill();

  // Dải ruy băng dọc & ngang
  ctx.fillStyle = ribbonColor;
  ctx.fillRect(-w * 0.11, -h / 2 - 4, w * 0.22, h + 4);
  ctx.fillRect(-w / 2, -h * 0.02, w, h * 0.18);

  // Nơ trên nắp
  ctx.strokeStyle = ribbonColor;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.ellipse(-w * 0.16, -h / 2 - 12, w * 0.15, 9, -0.35, 0, Math.PI * 2);
  ctx.ellipse(w * 0.16, -h / 2 - 12, w * 0.15, 9, 0.35, 0, Math.PI * 2);
  ctx.stroke();

  ctx.restore();
}

function drawHeartPixelQR(text, cx, cy, heartRadius, qrColor, qrBgColor, drawSolidBg = false) {
  // Dùng mức sửa lỗi L (7%) để ô QR to, thưa và camera điện thoại bắt cực nhanh từ màn hình
  const qr = qrcode(0, "L");
  qr.addData(text);
  qr.make();
  const moduleCount = qr.getModuleCount();

  // Trái tim pixel theo công thức hình tròn đôi + hình thoi xoay 45° của Panbap/HeartQR
  const r = heartRadius;
  const step = Math.max(3.8, (r * 2) / 64);
  const offsetCircle = r * 0.78;
  const topY = cy - r * 0.28;
  const diamondY = cy + r * 0.5;

  // Vùng QR chuẩn ISO/IEC 18004 (viền trắng quiet zone = đúng 4 module xung quanh)
  const targetBox = r * 1.88; // Tổng kích thước gồm cả quiet zone (nằm gọn trong trái tim)
  const totalModules = moduleCount + 8; // 4 module lề trắng mỗi bên
  const cell = Math.max(2, Math.floor((targetBox / totalModules) * 2) / 2);
  const qrSize = cell * moduleCount;
  const quiet = cell * 4;
  const qx = Math.round(cx - qrSize / 2);
  const qy = Math.round(cy - qrSize / 2 - r * 0.14);

  const boxLeft = qx - quiet;
  const boxTop = qy - quiet;
  const boxSize = qrSize + quiet * 2;

  const minX = cx - r * 1.9;
  const maxX = cx + r * 1.9;
  const minY = cy - r * 1.4;
  const maxY = cy + r * 1.9;

  if (drawSolidBg) {
    ctx.fillStyle = qrBgColor;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  // Hạt trái tim trang trí ngoài lề (dịu hơn để camera không bị nhiễu với 3 ô định vị QR)
  ctx.save();
  ctx.fillStyle = qrColor;
  ctx.globalAlpha = 0.72;
  for (let y = minY; y <= maxY; y += step) {
    for (let x = minX; x <= maxX; x += step) {
      const px = x + step / 2;
      const py = y + step / 2;

      // Không vẽ hạt trang trí đè vào vùng quiet zone của mã QR
      if (px >= boxLeft - 2 && px <= boxLeft + boxSize + 2 && py >= boxTop - 2 && py <= boxTop + boxSize + 2) {
        continue;
      }

      const inLeft = (px - (cx - offsetCircle)) ** 2 + (py - topY) ** 2 <= r * r;
      const inRight = (px - (cx + offsetCircle)) ** 2 + (py - topY) ** 2 <= r * r;

      const dx = px - cx;
      const dy = py - diamondY;
      const rotX = dx * Math.SQRT1_2 + dy * Math.SQRT1_2;
      const rotY = -dx * Math.SQRT1_2 + dy * Math.SQRT1_2;
      const inDiamond = Math.abs(rotX) < r * 1.02 && Math.abs(rotY) < r * 1.02;

      if ((inLeft || inRight || inDiamond) && seededRandom() < 0.44) {
        ctx.fillRect(x, y, step * 0.85, step * 0.85);
      }
    }
  }
  ctx.restore();

  // Nền trắng tinh dưới QR giúp độ tương phản tối đa khi quét qua camera
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, boxLeft, boxTop, boxSize, boxSize, 8);
  ctx.fill();

  // Vẽ các module QR sắc nét, không khe hở anti-aliasing
  ctx.fillStyle = qrColor;
  for (let row = 0; row < moduleCount; row++) {
    const ry = Math.floor(qy + row * cell);
    const rh = Math.ceil(qy + (row + 1) * cell) - ry;
    for (let col = 0; col < moduleCount; col++) {
      if (qr.isDark(row, col)) {
        const rx = Math.floor(qx + col * cell);
        const rw = Math.ceil(qx + (col + 1) * cell) - rx;
        ctx.fillRect(rx, ry, rw, rh);
      }
    }
  }
}

function renderCalendarCard(text, qrColor, bgColor) {
  const S = canvas.width; // 900
  const title = (titleInput.value || "Happy Birthday").trim();
  const subName = (nameInput.value || "").trim();
  const ribbon = (ribbonInput.value || "♥ Quét để mở bất ngờ ♥").trim();

  // 1. Nền pastel mây hồng ấm áp giống thiệp mở đầu video
  const bgGrad = ctx.createLinearGradient(0, 0, S, S);
  bgGrad.addColorStop(0, "#ffe4ec");
  bgGrad.addColorStop(0.5, bgColor);
  bgGrad.addColorStop(1, "#ffd2df");
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, S, S);

  // Ánh sáng bokeh mềm
  const bokehs = [
    [120, 140, 110], [770, 180, 130], [160, 760, 120], [740, 720, 110], [450, 90, 90]
  ];
  for (const [bx, by, br] of bokehs) {
    const bg = ctx.createRadialGradient(bx, by, 6, bx, by, br);
    bg.addColorStop(0, "rgba(255, 255, 255, 0.55)");
    bg.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bóng bay 2 bên
  drawBalloon(112, 225, 58, 72, "#ff9ebb", "#e63963", -0.14);
  drawBalloon(168, 310, 44, 54, "#ffc2d1", "#ff6f96", 0.08);
  drawBalloon(775, 210, 62, 78, "#ff99b8", "#e11d48", 0.16);
  drawBalloon(808, 325, 42, 52, "#ffd6e0", "#f47296", -0.08);

  // 2. Bóng và thân cuốn lịch bàn ở giữa
  const calX = 165;
  const calY = 128;
  const calW = 570;
  const calH = 630;

  // Tờ lịch lót hơi nghiêng phía sau
  ctx.save();
  ctx.translate(S / 2, calY + calH / 2);
  ctx.rotate(-0.032);
  ctx.fillStyle = "rgba(255, 255, 255, 0.86)";
  ctx.shadowColor = "rgba(155, 40, 72, 0.18)";
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 18;
  roundRect(ctx, -calW / 2, -calH / 2, calW, calH, 28);
  ctx.fill();
  ctx.restore();

  // Thân lịch chính
  ctx.save();
  ctx.shadowColor = "rgba(140, 32, 62, 0.24)";
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = "#fffdfd";
  roundRect(ctx, calX, calY, calW, calH, 28);
  ctx.fill();
  ctx.restore();

  // Đầu lịch màu đỏ hồng
  const headH = 196;
  const headGrad = ctx.createLinearGradient(calX, calY, calX, calY + headH);
  headGrad.addColorStop(0, "#ff5c7c");
  headGrad.addColorStop(1, qrColor);
  ctx.fillStyle = headGrad;
  roundRect(ctx, calX, calY, calW, headH, { tl: 28, tr: 28, br: 0, bl: 0 });
  ctx.fill();

  // Góc gấp giấy nhẹ phía dưới phải
  ctx.fillStyle = "#f2dfe5";
  ctx.beginPath();
  ctx.moveTo(calX + calW - 44, calY + calH);
  ctx.lineTo(calX + calW, calY + calH - 44);
  ctx.lineTo(calX + calW - 44, calY + calH - 44);
  ctx.closePath();
  ctx.fill();

  // 5 khoen xoắn kim loại trên đỉnh lịch
  for (let i = 0; i < 5; i++) {
    const rx = calX + 95 + i * 95;
    ctx.fillStyle = "rgba(70, 12, 26, 0.35)";
    ctx.beginPath();
    ctx.arc(rx, calY + 26, 11, 0, Math.PI * 2);
    ctx.fill();

    const ringGrad = ctx.createLinearGradient(rx - 10, calY - 26, rx + 10, calY + 26);
    ringGrad.addColorStop(0, "#ffe8cc");
    ringGrad.addColorStop(0.5, "#f5b971");
    ringGrad.addColorStop(1, "#c87d32");
    ctx.strokeStyle = ringGrad;
    ctx.lineWidth = 10;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(rx, calY - 22);
    ctx.lineTo(rx, calY + 24);
    ctx.stroke();
  }

  // Chữ "Happy Birthday" trên đầu lịch
  ctx.fillStyle = "#ffffff";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.shadowColor = "rgba(95, 10, 32, 0.28)";
  ctx.shadowBlur = 10;

  const words = title.split(/\s+/);
  if (words.length >= 2 && title.length > 10) {
    const mid = Math.ceil(words.length / 2);
    const l1 = words.slice(0, mid).join(" ");
    const l2 = words.slice(mid).join(" ");
    ctx.font = "700 66px 'Dancing Script', cursive";
    ctx.fillText(l1, S / 2, calY + 86);
    ctx.font = "700 72px 'Dancing Script', cursive";
    ctx.fillText(l2, S / 2, calY + 148);
  } else {
    ctx.font = "700 78px 'Dancing Script', cursive";
    ctx.fillText(title, S / 2, calY + 116);
  }
  ctx.shadowColor = "transparent";

  // 3. QR Code hình trái tim ở chính giữa tờ lịch (tăng nhẹ bán kính để ô QR rõ nét dễ quét)
  drawHeartPixelQR(text, S / 2, calY + headH + 206, 128, qrColor, "#ffffff", false);

  // Dòng tên nhỏ ở góc dưới lịch
  if (subName) {
    ctx.font = "700 28px 'Dancing Script', cursive";
    ctx.fillStyle = qrColor;
    ctx.globalAlpha = 0.86;
    ctx.textAlign = "center";
    ctx.fillText(subName, S / 2, calY + calH - 28);
    ctx.globalAlpha = 1;
  }

  // Hộp quà trang trí 2 góc dưới
  drawGiftBox(68, 660, 118, 102, "#ff7aa2", "#e11d48", -0.09);
  drawGiftBox(712, 672, 122, 98, "#ffa3be", qrColor, 0.08);
  drawGiftBox(662, 720, 74, 62, "#ffd1df", "#e11d48", -0.06);

  // 4. Dải ruy-băng "♥ Quét để mở bất ngờ ♥" phía dưới
  const ribW = 470;
  const ribH = 62;
  const ribX = (S - ribW) / 2;
  const ribY = 790;

  ctx.save();
  ctx.shadowColor = "rgba(155, 25, 58, 0.35)";
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  ctx.fillStyle = qrColor;
  roundRect(ctx, ribX, ribY, ribW, ribH, 999);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
  ctx.lineWidth = 2;
  roundRect(ctx, ribX + 5, ribY + 5, ribW - 10, ribH - 10, 999);
  ctx.stroke();

  ctx.fillStyle = "#ffffff";
  ctx.font = "700 26px 'Be Vietnam Pro', sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(ribbon, S / 2, ribY + ribH / 2 + 1);

  // Chấm kim tuyến trang trí rải rác
  const sparkleColors = ["#ffffff", "#ff5e9e", "#ffd166", "#ff9ebb"];
  for (let i = 0; i < 24; i++) {
    const sx = seededRandom() * S;
    const sy = seededRandom() * S;
    if (sx > calX - 10 && sx < calX + calW + 10 && sy > calY - 10 && sy < calY + calH + 10) continue;
    ctx.fillStyle = sparkleColors[i % sparkleColors.length];
    ctx.globalAlpha = 0.72;
    ctx.beginPath();
    ctx.arc(sx, sy, 3 + seededRandom() * 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function renderClassicHeart(text, qrColor, bgColor) {
  const S = canvas.width;
  ctx.clearRect(0, 0, S, S);
  if (useBgCheckbox.checked && bgImage.complete && bgImage.naturalWidth > 0) {
    ctx.drawImage(bgImage, 0, 0, S, S);
    drawHeartPixelQR(text, S / 2, S / 2 - 12, 215, qrColor, bgColor, false);
  } else {
    drawHeartPixelQR(text, S / 2, S / 2 - 12, 215, qrColor, bgColor, true);
  }
}

let currentSeed = 2026;
function render() {
  const text = urlInput.value.trim();
  if (!text) {
    errorEl.classList.remove("hidden");
    return;
  }
  errorEl.classList.add("hidden");
  if (localWarnEl) {
    const isLocal = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\])(?::|\/|$)/i.test(text) || /^file:\/\//i.test(text);
    localWarnEl.classList.toggle("hidden", !isLocal);
  }
  seed = currentSeed;

  const qrColor = colorInput.value || "#b81234";
  const bgColor = bgInput.value || "#fff5f7";

  if (mode === "calendar") {
    renderCalendarCard(text, qrColor, bgColor);
  } else {
    renderClassicHeart(text, qrColor, bgColor);
  }
}

modeTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    mode = tab.dataset.mode;
    modeTabs.forEach((t) => t.classList.toggle("active", t === tab));
    calendarFields.classList.toggle("hidden", mode !== "calendar");
    classicFields.classList.toggle("hidden", mode !== "classic");
    render();
  });
});

[urlInput, titleInput, nameInput, ribbonInput, colorInput, bgInput, useBgCheckbox].forEach((el) => {
  el.addEventListener("input", render);
  el.addEventListener("change", render);
});

btnRedraw.addEventListener("click", () => {
  currentSeed = Math.floor(Math.random() * 1000000);
  render();
});

btnDownload.addEventListener("click", () => {
  if (!urlInput.value.trim()) {
    errorEl.classList.remove("hidden");
    return;
  }
  render();
  const a = document.createElement("a");
  a.download = mode === "calendar" ? "happy-birthday-heart-qr.png" : "heart-qr.png";
  a.href = canvas.toDataURL("image/png");
  a.click();
});

// Tự điền URL trang index.html hiện tại khi vừa mở
(async function boot() {
  const defaultUrl = new URL("./index.html", window.location.href).href;
  urlInput.value = defaultUrl.startsWith("http")
    ? defaultUrl
    : "https://example.github.io/love-matrix-birthday/";

  try {
    await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1000))]);
  } catch {
    // ignore
  }
  render();
})();
