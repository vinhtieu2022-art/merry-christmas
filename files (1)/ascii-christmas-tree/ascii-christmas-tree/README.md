# Cây thông Noel ASCII

Hiệu ứng: tuyết rơi → cây mọc lên → đế tròn → ngôi sao → dây ruy băng quấn → hộp quà rơi/nảy → châu bật ra lấp lánh.

## Chạy
Mở `index.html` bằng trình duyệt (double-click), hoặc:

    python3 -m http.server 8000   # rồi vào http://localhost:8000

Phím: `R` / click = chạy lại, `Space` = tạm dừng. Thêm `?t=12` vào URL để nhảy tới giây thứ 12.

## Cấu trúc
- `src/utils.js`  easing, random seed, hash
- `src/scene.js`  vẽ cảnh + TIMELINE (chỉnh thời gian từng hiệu ứng ở đây)
- `src/ascii.js`  đổi ảnh -> ký tự ASCII màu, vẽ tuyết
- `src/main.js`   vòng lặp, phím điều khiển
