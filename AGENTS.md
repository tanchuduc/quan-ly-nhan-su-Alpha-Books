# Quy tắc bắt buộc của dự án (Alpha Books HRM)

Các quy tắc sau là **quy tắc cứng** — bắt buộc tuân thủ trong mọi lần phân tích, sửa lỗi, cập nhật và hợp nhất mã nguồn mà không cần người dùng nhắc lại.

## 1. Chỉ làm việc trên bản đầy đủ (`ban-day-du/`)
- **Tuyệt đối không** quan tâm, chỉnh sửa, audit hay đề xuất thay đổi cho **bản rút gọn** (`ban-rut-gon/`).
- Mọi tính năng, bản vá, kiểm thử và đóng gói đều chỉ áp dụng cho **bản đầy đủ** (`ban-day-du/`).

## 2. Tuyệt đối loại bỏ mọi thông tin/liên kết của QTT (Quản trị tử tế / Đốm)
- **Không bao giờ** để các thành phần của QTT / Đốm xuất hiện trên hệ thống Alpha Books, bao gồm:
  - Script/widget **"ủng hộ Đốm"**, popup mời cà phê, mã QR donate (`data-qtt-ungho`, `qtt-ungho`).
  - Modal/form **"Góp ý cho Đốm"**, gửi request ra `https://quantritute.com/api/feedback`, checkbox chính sách dữ liệu `quantritute.com/chinh-sach-du-lieu/`.
  - Cơ chế tự kiểm tra cập nhật từ `quantritute.com` (`UPD_URL` phải luôn để rỗng và `updOn()` luôn trả về `false`).
  - Các câu chữ hiển thị cho người dùng có nhắc tới `Đốm`, `Quản trị tử tế`, hoặc `quantritute.com` (trừ comment nội bộ hoặc mã kỹ thuật bắt buộc).
- Hệ thống chỉ sử dụng **Hòm thư Góp ý & Báo lỗi nội bộ** của Alpha Books (`/api/feedback` → bảng D1 nội bộ `gop_y`).

## 3. Bảo vệ cấu trúc migration D1 khi merge từ upstream
- Bản Alpha Books đã dùng riêng các số migration:
  - `MIGRATE_V9`: bảng `gop_y` (Hòm thư góp ý nội bộ)
  - `MIGRATE_V10`: `don.buoi` (đơn nghỉ nửa ngày)
  - `MIGRATE_V11`: `nv.pin_cap_at` (hết hạn PIN tạm sau 48h)
  - `MIGRATE_V12`: `dk_ca.cn`, `lich.cn` (xếp ca theo chi nhánh — từ upstream 1.0.7+)
- Mọi migration mới từ upstream hoặc nội bộ **bắt buộc** đánh số tiếp theo từ `V13` trở lên để không bị D1 production bỏ qua.
