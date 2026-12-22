# Profile cards

README ở thư mục gốc là một chồng card SVG động, mọi thứ dựng từ ô vuông như đồ thị contribution của GitHub.
File `README.md` gốc và thư mục `profile/cards/` đều **do script tạo ra**, đừng sửa tay.

## Sửa nội dung

Chỉ sửa `profile/config.json`: tên, chức danh, nơi ở, màu nhấn (`accent.hue`), ảnh và vùng cắt (`photo.crop`, tọa độ theo điểm ảnh của ảnh gốc, `left` âm thì đệm đen; `photo.silhouette` chỉ để cắt bỏ phần áo; nền ảnh nên là nền đen đã tách), lịch sử "git log", công nghệ, dự án, liên kết.
Logo lấy từ `simple-icons` theo slug; slug nào không có thì dùng icon nét vẽ tay trong `profile/lib/icons.mjs` (hiện có `react-native`, `java`, `linkedin`, `mail`).

## Lệnh

| Lệnh | Việc |
|---|---|
| `npm ci` | Cài dependency (đã pin version) |
| `npm run fetch` | Lấy số liệu GitHub vào `profile/data/github.json`. Cần biến môi trường `GITHUB_TOKEN`; không có thì bỏ qua |
| `npm run render` | Vẽ card (light + dark) vào `profile/cards/` và ghi lại `README.md` |
| `npm run check` | Kiểm tra mọi SVG hợp lệ, không script, không file ngoài, README trỏ đúng file |
| `npm run preview` | Mở trang xem thử light/dark tại `http://localhost:4173` |

Chưa có dữ liệu thật thì các card số liệu dùng dữ liệu mẫu và có nhãn "Sample data".

## Tự động cập nhật

`.github/workflows/profile-cards.yml` chạy mỗi ngày, chạy tay, và khi push thay đổi trong `profile/` (trừ `profile/cards/`). Workflow fetch, render, check rồi commit nếu có thay đổi, dùng `GITHUB_TOKEN` có sẵn với quyền `contents: write`.

## Ghi chú kỹ thuật

- Mỗi card tự lặp vòng 10-14 giây: dựng, giữ nguyên, xóa, dựng lại, chỉ dùng CSS keyframes trong SVG. Trạng thái nghỉ (và khi bật `prefers-reduced-motion`) luôn là card hoàn chỉnh.
- JetBrains Mono được cắt còn đúng các chữ mỗi card dùng rồi nhúng base64 vào SVG.
- Số liệu streak và đồ thị tính trên 12 tháng gần nhất; số commit, PR, issue ở card Số liệu tính từ ngày tạo tài khoản.
