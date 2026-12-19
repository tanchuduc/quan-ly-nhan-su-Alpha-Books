# Hướng dẫn đóng gói & tái sử dụng Theme Theo Mùa (Alpha Books HRM)

## 1. Gói Theme Giáng sinh 2026 đã đóng gói
- **File lưu trữ dự phòng**: `ban-day-du/docs/theme-packs/xmas-2026-theme-pack.zip`
- **Manifest mô tả gói**: `ban-day-du/public/modules/theme/presets/xmas-2026.manifest.json`
- **Các file cốt lõi đang chạy trên hệ thống**:
  - `ban-day-du/src/theme-config.js` — Danh sách preset (`THEME_PRESET_META`), cấu hình mặc định & bộ tính lịch theo giờ Việt Nam (`UTC+7`).
  - `ban-day-du/public/modules/theme/theme-engine.js` — Runtime nạp CSS preset, ép chế độ sáng khi lễ hội bật & tự khôi phục Sáng/Tối khi tắt.
  - `ban-day-du/public/modules/theme/theme-admin.js` — Giao diện bật/tắt/hẹn lịch trong `/quan-tri` → **Cài đặt**.
  - `ban-day-du/public/modules/theme/presets/xmas-2026.css` — Bộ token màu & ghi đè CSS Đỏ – Trắng (giữ nguyên 100% bố cục gốc).
  - `ban-day-du/public/modules/theme/effects/` & `assets/` — Hiệu ứng tuyết rơi, dây đèn nhấp nháy và bộ ảnh/SVG Noel.

## 2. Cách dùng lại Theme Giáng sinh cho các năm sau
Không cần sửa code hay deploy lại:
1. Đăng nhập `/quan-tri` → **Cài đặt** → **Giao diện App Nhân viên theo mùa**.
2. Chọn Preset **Giáng sinh 2026 · Đỏ & Trắng**, đặt **Chế độ kích hoạt** là `Theo lịch (giờ VN)`, cập nhật **Từ ngày / Đến hết ngày** của năm mới và bấm **Lưu cấu hình giao diện**.

## 3. Quy chuẩn đóng gói khi thêm Theme mới (Sinh nhật Alpha Books, Tết Nguyên Đán...)
Mỗi theme mới chỉ cần thêm đúng 4 mảnh ghép độc lập:
1. Thêm 1 mục mới vào `THEME_PRESET_META` trong `src/theme-config.js` (ví dụ `alpha-birthday-2027`, `tet-2027`).
2. Tạo file CSS riêng `public/modules/theme/presets/<id>.css` (chỉ nhắm tới `:root[data-season="<id>"]`, giữ nguyên bố cục gốc của App Nhân viên).
3. Đặt bộ ảnh/SVG riêng trong `public/modules/theme/assets/<id>/` và (nếu có) hiệu ứng riêng trong `public/modules/theme/effects/` (ví dụ `confetti.js`, `petals.js`).
4. Khai báo metadata preset (ảnh Hero, lời chúc mặc định, hiệu ứng mặc định) trong bảng `PRESET_ASSETS` của `theme-engine.js` để Admin đổi preset 1 cú click là tự đổi trọn bộ hình ảnh + hiệu ứng.
