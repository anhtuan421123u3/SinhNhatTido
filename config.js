/**
 * ============================================================================
 *  CẤU HÌNH TRANG QUÀ TẶNG SINH NHẬT — LOVE MATRIX BIRTHDAY
 *  Chỉ cần sửa file này (và thay ảnh trong assets/photos/) là dùng được ngay!
 * ============================================================================
 */

window.GIFT_CONFIG = {
  // Tiêu đề tab trình duyệt
  pageTitle: "Chúc Mừng Sinh Nhật Hà Linh ♥",

  // Tên người nhận (dùng hiển thị mặc định trong chuỗi chữ)
  recipientName: "HÀ LINH",

  // --- CẢNH 1: MƯA CHỮ MATRIX & ĐẾM NGƯỢC HẠT ---
  matrixText: "HAPPY BIRTHDAY ",
  matrixColorPrimary: "#f7dce8",   // Màu cột chữ sáng (trắng hồng dịu)
  matrixColorSecondary: "#ff7eb3", // Màu cột chữ hồng pastel
  particleColor: "#ff2e88",        // Màu hạt LED chữ đếm ngược
  particleGlow: "#ff5ca8",         // Màu quầng sáng hạt LED

  // Chuỗi chữ hạt (dùng \n để xuống dòng, ♥ để vẽ trái tim nét)
  sequence: [
    { text: "3", duration: 1100, fast: true },
    { text: "2", duration: 1100, fast: true },
    { text: "1", duration: 1100, fast: true },
    { text: "CHÚC MỪNG", duration: 2050 },
    { text: "SINH NHẬT", duration: 2050 },
    { text: "HÀ LINH", duration: 2150 },
    { text: "YÊU EM\nNHIỀU ♥", duration: 2500 }
  ],

  // --- CẢNH 2: THIỆP GẬP 3D ---
  card: {
    coverTop: "you are",
    coverMiddle: "my",
    coverBottom: "love",
    tapHint: "Chạm để mở thiệp ♥",
    leftHeading: "For You",
    // 2 ảnh polaroid bên trang trái của thiệp
    leftPhotos: [
      "./assets/photos/1.jpg",
      "./assets/photos/2.jpg"
    ],
    letterTitle: "Happy Birthday, em bé của anh",
    letterBody: `Hôm nay là ngày đặc biệt nhất — ngày em bé của anh chính thức lớn thêm một tuổi rồi! Chúc em bé của anh luôn xinh xắn đáng yêu, ăn ngon, ngủ ngon, lúc nào cũng vui vẻ và đặc biệt là phải cười thật nhiều nhé!

Anh chúc em tuổi mới có thật nhiều niềm vui, học tập và công việc thuận lợi, luôn gặp những điều may mắn, và mọi ước mơ đều dần trở thành hiện thực.

Cảm ơn em vì đã xuất hiện, mang đến cho anh thật nhiều ấm áp và những khoảnh khắc bình yên nhất. Dù sau này có chuyện gì xảy ra, hãy nhớ là luôn có anh ở đây, sẵn sàng lắng nghe, che chở và yêu thương em mỗi ngày.

Chúc mừng sinh nhật em yêu! ♥`,
    letterSign: "— Thương em thật nhiều ♥"
  },

  // --- CẢNH 3: LƯỚI ẢNH TRÁI TIM & CAROUSEL POLAROID ---
  // Thay ảnh của bạn vào thư mục assets/photos/ (1.jpg, 2.jpg, ...) rồi cập nhật danh sách này
  photos: [
    { src: "./assets/photos/1.jpg", caption: "For You", sub: "Khoảnh khắc rạng rỡ nhất của em" },
    { src: "./assets/photos/2.jpg", caption: "For You", sub: "Nụ cười làm tan chảy mọi muộn phiền" },
    { src: "./assets/photos/3.jpg", caption: "For You", sub: "Ánh mắt dịu dàng anh thương nhất" },
    { src: "./assets/photos/4.jpg", caption: "For You", sub: "Tuổi mới luôn tỏa sáng em nhé" },
    { src: "./assets/photos/5.jpg", caption: "For You", sub: "Mỗi ngày bên em đều là ngày đặc biệt" },
    { src: "./assets/photos/6.jpg", caption: "For You", sub: "Công chúa nhỏ đáng yêu của anh" },
    { src: "./assets/photos/7.jpg", caption: "For You", sub: "Giữ mãi sự ngọt ngào này nhé" },
    { src: "./assets/photos/8.jpg", caption: "For You", sub: "Happy Birthday — Yêu em nhiều ♥" }
  ],

  // --- CẢNH 4: VŨ TRỤ TRÁI TIM 3D (THREE.JS) ---
  galaxy: {
    heartParticleCount: 8200,
    heartColors: ["#ff3b6b", "#ff5482", "#ff6f96", "#ff8fab", "#ffb3c6"],
    heartInnerColor: "#b8234b",
    // Các câu chúc phát sáng rơi chậm trong không gian 3D
    wishes: [
      "Chúc em sinh nhật thật vui",
      "Tuổi mới luôn xinh đẹp",
      "Mong em luôn hạnh phúc",
      "Chúc em mọi điều như ý",
      "Chúc em luôn được yêu thương",
      "Mãi bên nhau nhé ♥",
      "Yêu em thật nhiều",
      "Cười thật tươi mỗi ngày nha"
    ],
    floatingPhotoCount: 28,
    floatingWishCount: 38
  },

  // --- NHẠC NỀN ---
  music: {
    defaultTrack: "./assets/music/cho-chut-mashup.mp3",
    volume: 0.65,
    tracks: [
      { label: "Chờ Chút x Nơi Này Có Anh (Mashup)", src: "./assets/music/cho-chut-mashup.mp3" },
      { label: "Nhạc mặc định cũ (Lãng mạn 1)", src: "./assets/music/bgm.mp3" },
      { label: "Nhạc thay thế (Lãng mạn 2)", src: "./assets/music/alt.mp3" }
    ]
  }
};
