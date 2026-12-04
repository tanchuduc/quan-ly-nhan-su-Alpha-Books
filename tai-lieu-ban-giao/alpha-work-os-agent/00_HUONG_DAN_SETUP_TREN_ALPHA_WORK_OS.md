# HƯỚNG DẪN SETUP AGENT HỎI ĐÁP HCNS TRÊN ALPHA WORK OS (CẤP ĐỘ 1)

## Bước 1: Tạo Agent mới trên Alpha Work OS
1. Truy cập `https://workspace.alphabooks.vn/` bằng tài khoản quản trị.
2. Tạo một Agent / Assistant mới, đặt tên gợi ý: **`Trợ lý Alpha HR (HCNS)`**.
3. Mở file [`SYSTEM_PROMPT.md`](./SYSTEM_PROMPT.md), copy phần nội dung trong khung code và dán vào mục **System Prompt / Instructions** của Agent.

## Bước 2: Nạp bộ Tri thức (Knowledge Base)
Upload các file Markdown sau từ repo này vào phần **Knowledge / Tài liệu** của Agent:

### Nhóm bắt buộc (Nghiệp vụ HCNS & Nhân viên)
1. `tai-lieu-ban-giao/01_GIOI_THIEU_VA_BAN_GIAO_HE_THONG.md` — Tổng quan hệ thống, các đường dẫn, cơ chế phân quyền.
2. `tai-lieu-ban-giao/02_HUONG_DAN_QUAN_TRI_VA_HCNS.md` — Hướng dẫn chi tiết toàn bộ các module trong `/quan-tri`, `/quan-ly`, `/tram`.
3. `tai-lieu-ban-giao/03_CAM_NANG_NHAN_VIEN_VA_QUAN_LY.md` — Hướng dẫn thao tác trên App `/` của CBNV và Quản lý duyệt đơn.
4. `tai-lieu-ban-giao/04_BO_KIT_TRIEN_KHAI_GO_LIVE.md` — Checklist vận hành và bảng xử lý sự cố nhanh.
5. `tai-lieu-ban-giao/alpha-work-os-agent/KB_FAQ_XU_LY_SU_CO_HCNS.md` — Bộ câu hỏi thường gặp (FAQ) theo đúng ngôn ngữ hỏi của HCNS.

### Nhóm bổ sung (Khuyên nạp thêm)
6. `CAM_NANG_SU_DUNG_APP_ALPHA_BOOKS.md` — Cẩm nang chi tiết cài đặt PWA iPhone/Android & chấm công cho nhân viên.
7. `HUONG_DAN_BAO_MAT_VA_VAN_HANH.md` — Quy trình sao lưu, bảo mật AES-256 và xử lý sự cố vận hành.

## Bước 3: Kiểm thử nhanh 5 câu hỏi mẫu trước khi gửi link cho HCNS
Sau khi tạo xong Agent, hãy thử hỏi 5 câu sau để kiểm tra Agent trả lời đúng quy trình chưa:
1. *"Nhân viên báo quên mã PIN hoặc nhập sai bị khóa thì HCNS xử lý ở đâu?"*
2. *"Làm sao để cấp tài khoản app hàng loạt cho nhân viên mới?"*
3. *"Thứ tự ưu tiên người duyệt đơn nghỉ phép được hệ thống tính như thế nào?"*
4. *"Muốn đổi IP Wi-Fi văn phòng khi đổi nhà mạng thì vào đâu?"*
5. *"Trước khi chốt lương hàng tháng HCNS cần làm gì để tránh mất dữ liệu và sai công?"*

## Bước 4: Chia sẻ cho phòng HCNS
- Chia sẻ quyền truy cập Agent **`Trợ lý Alpha HR (HCNS)`** trên `https://workspace.alphabooks.vn/` cho các thành viên phòng HCNS / C&B.
- *(Tùy chọn nâng cao)* Nếu muốn đặt nút bấm **"Hỏi Trợ lý HCNS"** ngay góc màn hình `/quan-tri` của Alpha HR để HCNS bấm mở thẳng Agent này, có thể gắn link vào `ban-day-du/src/alpha-ux.js`.
