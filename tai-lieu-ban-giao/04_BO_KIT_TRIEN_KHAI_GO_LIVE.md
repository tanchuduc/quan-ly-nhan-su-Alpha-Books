# TÀI LIỆU 04: BỘ KIT TRIỂN KHAI & ĐÀO TẠO GO-LIVE

> **Mục đích:** Giúp Bộ phận HCNS (**Trần Thị Nga** – `cb@alphabooks.vn` · `0966963759` &amp; **Chu Đức Tấn** – `tan.chu@alphabooks.vn` · `0368410213`) chuẩn bị, truyền thông và đào tạo trơn tru khi chính thức đưa **Alpha HR** (`https://hr.alphabooks.vn/`) vào vận hành toàn công ty.

---

## 1. Checklist chuẩn bị 3 ngày trước Go-Live

- [ ] **Kiểm tra dữ liệu nền trên `/quan-tri`:**
  - Danh sách nhân sự đang làm việc (`Mã NV`, `Họ và tên`, `Phòng ban`, `Quản lý trực tiếp`, `Ngày vào làm`).
  - Cơ cấu tổ chức & **Mã NV trưởng bộ phận** của từng phòng ban.
  - Cấu hình **Người duyệt đơn** tại `Cài đặt hệ thống -> Phân quyền tài khoản -> tab Người duyệt đơn`.
- [ ] **Kiểm tra hạ tầng chấm công:**
  - Mở `https://hr.alphabooks.vn/tram` trên máy tính/tablet cố định tại Lễ tân để kích hoạt Trạm QR và tự nhận IP Wi-Fi văn phòng.
  - Test chấm công thử trên ít nhất 1 máy iPhone (Safari) và 1 máy Android (Chrome) qua Wi-Fi công ty và qua quét QR.
- [ ] **In ấn & chuẩn bị phát tài khoản:**
  - Tải và in mã QR mở App từ `https://hr.alphabooks.vn/qr-app.svg` dán tại cửa văn phòng / khu vực Lễ tân.
  - Vào `Cài đặt hệ thống -> Ứng dụng nhân viên` bấm **Cấp tài khoản**, chọn **In phiếu PIN** hoặc **Tải Excel** để phát riêng mã PIN ban đầu cho từng nhân viên (tuyệt đối không gửi chung mã PIN lên group chat công ty).
  - Với các tài khoản được phân quyền vào `/quan-tri` (HCNS, Kế toán, BGĐ, Trưởng bộ phận): gán vai trò tại `Phân quyền tài khoản` và bàn giao **Mật khẩu ban đầu** riêng cho từng người.

---

## 2. Mẫu Thông báo Go-Live gửi toàn công ty (Email / Zalo)

Bạn có thể sao chép và tùy chỉnh ngày áp dụng trước khi gửi:

```text
[ALPHA BOOKS] THÔNG BÁO CHÍNH THỨC ÁP DỤNG HỆ THỐNG NHÂN SỰ ALPHA HR

Kính gửi toàn thể Anh/Chị/Em Alpha Books,

Từ ngày [DD/MM/2026], Công ty chính thức đưa Hệ thống Quản lý Nhân sự Alpha HR vào vận hành để thuận tiện hơn trong việc chấm công, gửi/duyệt đơn từ và tra cứu bảng công – phiếu lương.

1. ĐỊA CHỈ TRUY CẬP CHÍNH THỨC:
- Ứng dụng Nhân viên & Quản lý: https://hr.alphabooks.vn/
(Có thể mở trên điện thoại và ghim ra màn hình chính theo hướng dẫn đính kèm)

2. THÔNG TIN ĐĂNG NHẬP:
- Tên đăng nhập: Mã nhân viên của Anh/Chị
- Mã PIN (6 số) / Mật khẩu ban đầu: Đã được Phòng HCNS gửi riêng cho từng cá nhân.
* Lưu ý: Sau khi đăng nhập lần đầu, Anh/Chị vui lòng vào mục "Cá nhân -> Đổi mã PIN" để bảo mật thông tin.

3. CÁC TÍNH NĂNG ÁP DỤNG NGAY:
- Chấm công vào/ra ca bằng Wi-Fi văn phòng (hoặc quét mã QR tại Lễ tân).
- Gửi đơn trực tuyến (nghỉ phép, đi muộn/về sớm, làm thêm/đổi ca, giải trình quên chấm).
- Xem bảng công tháng, xác nhận công, tra cứu phiếu lương bảo mật, đọc nội quy tại Kho văn bản chung.

4. ĐẦU MỐI HỖ TRỢ TRONG QUÁ TRÌNH SỬ DỤNG:
- Trần Thị Nga (HCNS): cb@alphabooks.vn | SĐT/Zalo: 0966963759
- Chu Đức Tấn: tan.chu@alphabooks.vn | SĐT/Zalo: 0368410213
- Hoặc gửi phản hồi trực tiếp trên App tại mục: Cá nhân -> Góp ý & Báo lỗi.

Trân trọng,
Phòng Hành chính Nhân sự Alpha Books.
```

---

## 3. Kịch bản buổi đào tạo thực hành (2 phiên)

### Phiên 1: Đào tạo chuyên sâu cho HCNS & Kế toán lương (45 phút)
1. **10 phút – Tổng quan & Phân quyền:** Phân biệt 2 cổng (`/quan-tri` và `/`), cơ chế PIN vs Mật khẩu, kiểm tra lại ma trận vai trò và bảng *Người duyệt đơn*.
2. **15 phút – Thực hành vòng đời Nhân sự & Chấm công:**
   - Thêm 1 nhân sự thử $\rightarrow$ cấp tài khoản App $\rightarrow$ reset PIN thử $\rightarrow$ khóa tài khoản.
   - Kiểm tra *Chấm công Wi-Fi* $\rightarrow$ bấm *Đồng bộ ngay* $\rightarrow$ xem *Tổng hợp công* và *Nghỉ phép*.
3. **15 phút – Thực hành Lương, BHXH & Văn bản:**
   - Chạy *Bảng lương* $\rightarrow$ kiểm tra cảnh báo *Đối chiếu công – lương* $\rightarrow$ phát hành *Phiếu lương*.
   - Đăng thử 1 văn bản vào *Kho văn bản chung* và gửi 1 thông báo qua *Gửi thông báo nội bộ*.
4. **5 phút – Kỷ luật vận hành:** Xem *Sổ tay SOP chu kỳ* (4 pha/tháng) và thực hành **Sao lưu dữ liệu (.zip)** trước khi chốt lương.

### Phiên 2: Hướng dẫn nhanh cho Trưởng bộ phận & Toàn thể CBNV (20 phút)
1. **5 phút – Cài App & Đổi PIN:** Toàn bộ nhân viên mở `https://hr.alphabooks.vn/`, ghim ra màn hình chính, đăng nhập và đổi PIN ngay tại chỗ.
2. **5 phút – Chấm công thử:** Bật Wi-Fi văn phòng, bấm **Chấm vào ca**; thử xử lý nếu máy nào báo `Ngoài mạng văn phòng` (tắt 4G, tắt VPN, tắt iCloud Private Relay).
3. **5 phút – Tạo đơn & Xem công/lương:** Thực hành mở tab **Đơn $\rightarrow$ + Tạo đơn**, xem tab **Công** và **Cá nhân** (Kho văn bản chung, Hồ sơ, Tài sản).
4. **5 phút – Dành riêng cho Quản lý trực tiếp:** Mở tab **Đơn** và mục **Bộ phận của tôi** để duyệt thử 1 đơn test và xem sĩ số hôm nay.

---

## 4. Bảng xử lý nhanh sự cố tuần đầu Go-Live (Dành cho HCNS)

| Tình huống nhân viên báo | Nguyên nhân thường gặp | Cách HCNS xử lý ngay |
|---|---|---|
| Báo **`Ngoài mạng văn phòng`** dù đang ở công ty | Máy dùng 4G/5G, bật VPN (1.1.1.1) hoặc iPhone bật *iCloud Private Relay*; hoặc IP router vừa đổi | Hướng dẫn tắt 4G/VPN/Private Relay rồi bấm *Kiểm tra lại mạng*. Nếu nhiều người cùng bị: mở `/tram` để cập nhật IP hoặc thêm IP tại `/quan-ly`. |
| Không đăng nhập được / Báo khóa 15 phút | Nhập sai PIN 5 lần liên tiếp hoặc quên PIN | Vào `/quan-tri -> Ứng dụng nhân viên`: bấm **Mở khóa ngay** (nếu khóa tạm) hoặc **Thông tin tài khoản $\rightarrow$ Đặt lại PIN**. |
| Quản lý báo đã có quyền quản trị nhưng đăng nhập bằng PIN không được | Tài khoản có quyền quản trị chuyển sang dùng **Mật khẩu (>= 8 ký tự)**, không dùng PIN | Nhắc dùng mật khẩu được cấp (hoặc đặt lại mật khẩu cho tài khoản đó trong *Phân quyền tài khoản*). |
| Nhân viên gửi đơn nhưng Quản lý không thấy | Chưa gán đúng *Quản lý trực tiếp* / *Trưởng bộ phận* hoặc sai cấu hình trong *Người duyệt đơn* | Kiểm tra tại `/quan-tri -> Phân quyền tài khoản -> tab Người duyệt đơn` theo phòng ban hoặc chỉnh riêng nhân sự đó. |
| Nhân viên mới chưa vào được App | Đã thêm ở *Danh sách nhân sự* nhưng chưa cấp tài khoản bên *Ứng dụng nhân viên* | Vào *Ứng dụng nhân viên* bấm **Tạo tài khoản** cho người đó và gửi mã PIN. |
| Nhân viên đã nghỉ việc vẫn còn vào được App | Đã đổi trạng thái nghỉ việc nhưng chưa khóa tài khoản App | Vào *Ứng dụng nhân viên* lọc tab **Đã nghỉ việc còn mở** $\rightarrow$ bấm **Khóa**. |
