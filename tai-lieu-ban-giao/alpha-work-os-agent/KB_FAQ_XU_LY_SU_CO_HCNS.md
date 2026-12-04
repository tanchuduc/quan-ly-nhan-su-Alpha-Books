# FAQ & CẨM NANG XỬ LÝ TÌNH HUỐNG THỰC TẾ CHO HCNS (ALPHA HR)

Tài liệu này tổng hợp các câu hỏi phổ biến nhất của HCNS khi vận hành hệ thống Alpha HR (`https://hr.alphabooks.vn`).

---

## 1. Tài khoản, Mật khẩu & Mã PIN

### Hỏi: Nhân viên mới vào làm, cấp tài khoản App nhân viên như thế nào?
- Vào **Cổng Quản trị (`/quan-tri`)** $\rightarrow$ **Cài đặt hệ thống & Phân quyền** $\rightarrow$ **Ứng dụng nhân viên**.
- Bấm **Tạo tài khoản** (cho 1 người) hoặc **Cấp tài khoản cho N người chưa có** (hàng loạt).
- **Lưu ý cực kỳ quan trọng:** Mã PIN 6 số ngẫu nhiên **chỉ hiện MỘT LẦN duy nhất** ngay lúc tạo. HCNS phải bấm **In phiếu PIN** hoặc **Tải Excel** ngay tại hộp thoại đó để gửi riêng cho nhân viên, sau đó xóa file tạm trên máy tính.

### Hỏi: Nhân viên nhập sai PIN nhiều lần bị khóa hoặc quên PIN thì làm sao?
Vào `/quan-tri` $\rightarrow$ **Ứng dụng nhân viên**, tìm tên/Mã NV của người đó:
- Nếu bị **Khóa tạm** (do nhập sai PIN 5 lần): Bấm **Mở khóa ngay** $\rightarrow$ nhân viên đăng nhập lại bằng PIN cũ được ngay.
- Nếu **Quên PIN**: Bấm **Thông tin tài khoản** $\rightarrow$ **Đặt lại PIN** để hệ thống sinh PIN mới, rồi gửi riêng cho nhân viên.

### Hỏi: Nhân viên đã nghỉ việc thì khóa tài khoản ở đâu?
1. Vào **Danh sách nhân sự** $\rightarrow$ mở hồ sơ người đó $\rightarrow$ cập nhật **Trạng thái** thành Đã nghỉ việc, nhập **Ngày nghỉ việc** và **Lý do**.
2. Vào **Ứng dụng nhân viên** $\rightarrow$ lọc **Đã nghỉ việc còn mở** $\rightarrow$ bấm **Khóa N tài khoản người đã nghỉ việc** để thu hồi quyền đăng nhập ngay lập tức (dữ liệu lịch sử công, lương vẫn giữ nguyên).

### Hỏi: Cấp quyền cho nhân viên/quản lý vào trang `/quan-tri` như thế nào?
- Vào `/quan-tri` $\rightarrow$ **Phân quyền tài khoản** $\rightarrow$ tab **Tài khoản**.
- Chọn nhân sự, gán **Vai trò** (`Quản trị`, `Nhân sự`, `Kế toán lương`, `Giám đốc`, `Trưởng bộ phận`) và phạm vi **Công ty / Phòng ban** được xem.
- Đặt mật khẩu tối thiểu **8 ký tự (có cả chữ và số)**. Nhắc nhân sự dùng mật khẩu này cho cả App `/` và Cổng Quản trị `/quan-tri`.
- Có thể dùng nút **Xem thử theo vai trò** ở tab **Vai trò và quyền** để kiểm tra giao diện thực tế mà vai trò đó nhìn thấy.

---

## 2. Chấm công, Wi-Fi & Duyệt đơn

### Hỏi: Thứ tự ưu tiên Người duyệt đơn nghỉ phép / giải trình được tính ra sao?
Hệ thống áp dụng theo thứ tự ưu tiên từ cụ thể đến mặc định:
1. **Thiết lập riêng cho từng nhân sự** (nếu có cấu hình trong *Phân quyền tài khoản $\rightarrow$ Người duyệt đơn*).
2. **Thiết lập theo phòng ban**.
3. **Mặc định hệ thống:** Trưởng bộ phận / Quản lý trực tiếp $\rightarrow$ Giám đốc.
- Nếu gán **nhiều người cùng duyệt**, đơn hiện trên App của tất cả những người đó; **ai duyệt hoặc từ chối trước thì đơn chốt theo người đó**. Không ai tự duyệt được đơn của chính mình.

### Hỏi: Nhân viên báo đã chấm công trên điện thoại nhưng HCNS chưa thấy trên bảng công?
- Vào `/quan-tri` $\rightarrow$ **Chấm công Wi‑Fi** $\rightarrow$ bấm nút **Đồng bộ ngay** để kéo toàn bộ lượt chấm và đơn từ mới nhất từ máy chủ về bảng công.

### Hỏi: Công ty đổi nhà mạng / đổi IP Wi-Fi hoặc thêm chi nhánh mới thì cấu hình ở đâu?
- Truy cập **Trang Quản lý Máy chủ (`https://hr.alphabooks.vn/quan-ly`)**, đăng nhập bằng **Mã PIN quản lý máy chủ**.
- Vào tab **Thiết lập mạng Wi‑Fi** để thêm, sửa hoặc xóa dải IP Public của văn phòng.
- Nếu đặt **Trạm QR tại Lễ tân (`https://hr.alphabooks.vn/tram`)** kết nối đúng Wi-Fi công ty, Trạm QR cũng tự động phát hiện khi IP mạng bị thay đổi và làm mới mã QR mỗi **30 giây**.

### Hỏi: Nhân viên báo không chấm công được bằng Wi-Fi dù đang ở văn phòng?
Kiểm tra nhanh 3 điểm:
1. Điện thoại có đang tắt 4G/5G và kết nối đúng Wi-Fi văn phòng chưa (nếu bật 4G song song, máy có thể đi qua IP 4G).
2. Vào `/quan-ly` $\rightarrow$ tab **Tổng hợp lượt chấm & Bị từ chối** để xem lý do hệ thống chặn (sai IP, sai PIN, hay nghi vấn chấm hộ nhiều tài khoản trên 1 thiết bị).
3. Cho nhân viên quét mã tại **Trạm QR (`/tram`)** để chấm công dự phòng.

---

## 3. Tính lương, BHXH & Chu kỳ vận hành tháng

### Hỏi: Chu kỳ 4 pha công việc hàng tháng trong Sổ tay SOP là gì?
HCNS có thể mở mục **Sổ tay SOP chu kỳ** trong `/quan-tri` để theo dõi checklist:
- **Pha 1 (Mùng 1 – 5):** Chốt công & Lập bảng lương.
- **Pha 2 (Mùng 6 – 10):** Ký duyệt, Chi lương & Phát hành phiếu lương lên App.
- **Pha 3 (Mùng 11 – 20):** Báo tăng giảm BHXH, đối chiếu C12 & Quản trị thường nhật.
- **Pha 4 (Mùng 21 – Cuối tháng):** Đánh giá thử việc, rà soát công & Sao lưu dữ liệu.

### Hỏi: Làm sao phát hiện sai lệch giữa Bảng chấm công và Bảng lương?
- Tại mục **Bảng lương**, hệ thống có công cụ **Đối chiếu công – lương tự động**, tự gắn cờ cảnh báo nếu phát hiện người có tên trên bảng lương nhưng thiếu chấm công, lệch ngày công thực tế hoặc lệch giờ tăng ca so với bảng Tổng hợp công.

### Hỏi: Nhân viên có xem được phiếu lương của người khác không?
- Không. Chỉ sau khi HCNS bấm **Gửi / Phát hành phiếu lương** ở mục **Phiếu lương**, nhân viên mới thấy phiếu lương của **chính mình** trong tab **Lương** trên App và phải nhập mã PIN cá nhân để mở xem.

---

## 4. Sao lưu dữ liệu & Tìm tính năng nhanh

### Hỏi: Khi thanh menu bên trái ẩn bớt mục thì tìm tính năng ở đâu?
- Nhấn tổ hợp phím **`Ctrl + K`** (hoặc bấm biểu tượng kính lúp ở góc dưới thanh menu trái), gõ từ khóa như *"bảng lương"*, *"reset pin"*, *"hợp đồng"* để nhảy thẳng tới chức năng cần dùng, kể cả khi mục đó đang được ẩn khỏi menu.

### Hỏi: Khi nào bắt buộc phải sao lưu dữ liệu và sao lưu ở đâu?
- Vào `/quan-tri` $\rightarrow$ **Cài đặt** $\rightarrow$ **Dữ liệu & Sao lưu** $\rightarrow$ bấm **Sao lưu dữ liệu (.zip)**.
- **Bắt buộc thực hiện:** Định kỳ hàng tuần, **trước mỗi kỳ chốt lương** và **trước khi cập nhật phiên bản phần mềm mới**.
- File `.zip` chứa thông tin cá nhân và lương nhân sự, cần nén thêm mật khẩu chuẩn **AES-256** trước khi đưa lên Google Drive/OneDrive công ty.
