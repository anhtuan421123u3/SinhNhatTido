# Love Matrix Birthday ♥

Trang web quà tặng sinh nhật tĩnh (HTML/CSS/JS thuần + Three.js) được **clone và ghép** từ 3 repo mã nguồn mở trên GitHub theo đúng luồng 5 màn:

1. **Thiệp QR hình trái tim (`qr.html`)** — tạo mã QR trái tim & thiệp lịch *Happy Birthday* xuất ảnh PNG (dựa trên `Panbap/HeartQR`).
2. **Mưa chữ Matrix + Đếm ngược hạt LED (`3 → 2 → 1 → CHÚC MỪNG → SINH NHẬT → tên → YÊU EM NHIỀU ♥`)** — hỗ trợ xuống dòng `\n`, dấu tiếng Việt nét và biểu tượng `♥` vector (dựa trên `geniusinsanity/birthday-site`).
3. **Thiệp gập 3D lật mở** — bìa *you are my love*, chạm mở ra 2 trang gồm 2 ảnh polaroid bên trái và thư chúc viết tay cuộn mượt bên phải.
4. **Lưới ghép ảnh hình trái tim 9×8 (46 ô) + Carousel Polaroid** — chạm ảnh bất kỳ để mở trình xem thẻ polaroid 3D vuốt ngang/kéo chuột, nhấn nút `→` để qua vũ trụ 3D.
5. **Vũ trụ trái tim hạt 3D (Three.js)** — trái tim hạt 3D hồng đập nhịp đôi ở giữa, câu chúc phát sáng và ảnh kỷ niệm bo góc rơi chậm trong không gian 3D, kéo xoay 360° & chạm ảnh để phóng to (dựa trên `ThuongNT-ktpm/universe-and-you`).

## Cách chạy trên máy (Local)

Vì Cảnh 4 dùng ES Module (`Three.js`), hãy mở qua một HTTP server thay vì double-click trực tiếp `file://`:

- **Chạy nhanh bằng Node.js (khuyên dùng):**
  ```powershell
  npx serve .
  ```
- **Hoặc VS Code Live Server:** mở thư mục dự án → chuột phải `index.html` → **Open with Live Server**.
- **Hoặc Python (nếu đã cài):**
  ```powershell
  python -m http.server 8080
  ```
  Sau đó mở trình duyệt tại `http://localhost:8080` (và `http://localhost:8080/qr.html` để tạo thiệp QR).

> Mẹo: Có thể nhảy thẳng tới từng cảnh bằng cụm nút `1 2 3 4` góc trên phải hoặc URL hash (`#card`, `#heart`, `#galaxy`).

## Cách tùy chỉnh tên, lời chúc, ảnh & nhạc

1. **Đổi ảnh của bạn:** thay các file ảnh trong `assets/photos/` (`1.jpg` → `8.jpg`). *(8 ảnh sẵn có là ảnh demo từ repo `ThuongNT-ktpm/universe-and-you`.)*
2. **Đổi nhạc nền:** thay file `assets/music/cho-chut-mashup.mp3` *(hiện dùng 1 bản duy nhất: Chờ Chút x Nơi Này Có Anh)*.
3. **Đổi tên, chuỗi chữ, thư tay, lời chúc 3D:**
   - **Cách 1:** mở trực tiếp file `config.js` và sửa các mục trong `window.GIFT_CONFIG`.
   - **Cách 2:** nhấn nút **`⚙`** góc trên phải trên web để chỉnh trực tiếp, xem thử ngay, rồi bấm **Tải config.js** ghi đè lại file gốc.

## Cách đưa lên mạng (GitHub Pages miễn phí)

1. Tạo repository mới trên GitHub và upload toàn bộ thư mục này lên (hoặc `git push`).
2. Vào **Settings → Pages → Build and deployment → Source: Deploy from a branch (`main` / `/root`)**.
3. Sau khi có link `https://<ten-ban>.github.io/<ten-repo>/`, mở `https://<ten-ban>.github.io/<ten-repo>/qr.html`, kiểm tra link và bấm **Tải ảnh PNG** để gửi thiệp QR trái tim cho người nhận.

## Nguồn ghép nối

Xem chi tiết tại [CREDITS.md](./CREDITS.md).
