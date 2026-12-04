# TÀI LIỆU 01: GIỚI THIỆU & BÀN GIAO HỆ THỐNG QUẢN LÝ NHÂN SỰ ALPHA BOOKS

> **Phạm vi:** Tài liệu dành cho Ban Giám đốc, Trưởng phòng HCNS và nhân sự tiếp nhận quản trị hệ thống **Alpha HR**.  
> **Địa chỉ chính thức:** `https://hr.alphabooks.vn/`  
> **Đầu mối hỗ trợ:** Trần Thị Nga (`cb@alphabooks.vn` · `0966963759`) &amp; Chu Đức Tấn (`tan.chu@alphabooks.vn` · `0368410213`)

---

## 1. Mục tiêu và giá trị cốt lõi của hệ thống

Hệ thống **Alpha HR** được xây dựng nhằm chuẩn hóa và số hóa toàn bộ vòng đời nhân sự tại Alpha Books trên một nền tảng thống nhất, thay thế các thao tác rời rạc qua file Excel, đơn giấy và nhóm chat:

1. **Tập trung dữ liệu nhân sự (Single Source of Truth):** Quản lý thống nhất cơ cấu tổ chức, hồ sơ nhân viên, giấy tờ đầu vào, hợp đồng lao động, phụ lục và tài sản/thiết bị bàn giao.
2. **Minh bạch chấm công & đơn từ theo thời gian thực:** Nhân viên chấm công qua Wi-Fi văn phòng hoặc mã QR động, gửi đơn trực tuyến (nghỉ phép, đi muộn/về sớm, làm thêm/đổi ca, giải trình quên chấm), quản lý trực tiếp duyệt tức thì trên điện thoại hoặc máy tính.
3. **Chính xác hóa công – lương – BHXH:** Tự động tổng hợp công, hỗ trợ đối chiếu chéo giữa bảng lương, bảng chấm công và quyết định lương; phát hành phiếu lương bảo mật cho từng nhân sự; theo dõi đóng BHXH và đối chiếu mẫu C12.
4. **Kết nối xuyên suốt từ Tuyển dụng đến Đào tạo:** Số hóa từ nhu cầu tuyển dụng, cổng ứng tuyển công khai, lịch phỏng vấn, hành trình hội nhập nhân sự mới đến kho khóa học nội bộ và văn bản quy chế công ty.
5. **Chủ động kiểm soát & bảo mật dữ liệu:** Hệ thống chạy trên hạ tầng Cloudflare riêng của công ty (Worker + cơ sở dữ liệu D1), dữ liệu nằm trong quyền kiểm soát của Alpha Books, phân quyền chặt chẽ theo vai trò và bộ lọc bảo mật phía máy chủ.

---

## 2. Kiến trúc cổng truy cập & Bản đồ hệ thống

Hệ thống vận hành trên cùng một tên miền chính thức `https://hr.alphabooks.vn/`, chia thành các điểm truy cập theo từng nhóm người dùng:

| Đường dẫn | Tên gọi | Đối tượng sử dụng | Chức năng chính |
|---|---|---|---|
| **`https://hr.alphabooks.vn/`** | **Ứng dụng Nhân viên (PWA)** | Toàn thể CBNV & Quản lý trực tiếp | Chấm công Wi-Fi/QR, xem lịch & bảng công, xác nhận công, gửi/duyệt đơn, xem phiếu lương, học khóa nội bộ, đọc kho văn bản, xem hồ sơ & tài sản. |
| **`https://hr.alphabooks.vn/quan-tri`** | **Cổng Quản trị Nhân sự** | HCNS, Kế toán lương, Ban Giám đốc, Quản lý được phân quyền | Quản trị toàn diện 9 nhóm phân hệ: Tổng quan, Nhân sự, Chấm công, Lương & BHXH, Tuyển dụng, Hội nhập, Đào tạo, Cài đặt & Phân quyền. |
| **`https://hr.alphabooks.vn/quan-ly`** | **Trang Quản lý Máy chủ** | Admin kỹ thuật / HCNS phụ trách | Cài đặt máy chủ lần đầu, cấu hình dải IP Wi-Fi văn phòng, xem nhật ký từ chối chấm công, lấy mã kết nối máy chủ. |
| **`https://hr.alphabooks.vn/tram`** | **Trạm QR Chấm công** | Thiết bị đặt cố định tại Lễ tân / Văn phòng | Hiển thị mã QR chấm công tự động đổi mỗi 30 giây làm phương án dự phòng khi nhân viên không bắt được Wi-Fi công ty. |
| **`https://hr.alphabooks.vn/tuyen-dung`** | **Cổng Tuyển dụng Công khai** | Ứng viên bên ngoài | Hiển thị các vị trí đang tuyển được bật "Hiện trên cổng", cho phép ứng viên xem mô tả công việc và nộp CV trực tuyến. |
| **`https://hr.alphabooks.vn/qr-app.svg`** | **Mã QR mở App Nhân viên** | In dán tại bảng tin / bàn lễ tân | Mã QR trỏ trực tiếp về `https://hr.alphabooks.vn/` để nhân viên mới quét và cài App nhanh. |

---

## 3. Toàn cảnh các phân hệ chức năng

### 3.1. Nhóm phân hệ dành cho Quản trị & HCNS (`/quan-tri`)

1. **Tổng quan & Điều hành:**
   - *Bảng điều hành:* Nhìn nhanh quân số, tình hình đi làm theo ngày/tháng, định biên còn trống và các sự kiện nhân sự sắp tới.
   - *Việc cần xử lý:* Tự động cảnh báo hợp đồng sắp hết hạn/đã hết hạn, thử việc sắp kết thúc, thiếu giấy tờ hồ sơ, sinh nhật, nhân sự đi muộn nhiều, tài sản đến hạn thu hồi/gia hạn.
   - *Sổ tay SOP chu kỳ:* Checklist vận hành theo 4 pha hàng tháng (Mùng 1–5 Chốt công & lập lương; 6–10 Chi & phát hành phiếu lương; 11–20 BHXH & thường nhật; 21–Cuối tháng Rà soát & sao lưu).
2. **Nhân sự, Tài sản & Truyền thông nội bộ:**
   - *Cơ cấu tổ chức:* Sơ đồ phòng ban, chức danh, trưởng bộ phận và định biên.
   - *Danh sách nhân sự, Hồ sơ nhân sự, Hợp đồng:* Quản lý thông tin lý lịch, theo dõi tình trạng nộp giấy tờ (Sơ yếu lý lịch, CV, CCCD, Bằng cấp, Giấy khám sức khỏe...), lập và theo dõi hợp đồng, phụ lục.
   - *Thiết bị, tài sản:* Quản lý tài sản vật lý (máy tính, thiết bị) và tài khoản phần mềm giao cho từng nhân sự, lịch sử bàn giao – thu hồi – gia hạn.
   - *Kho văn bản chung & Gửi thông báo nội bộ:* Ban hành nội quy, quy chế, biểu mẫu và gửi thông báo đẩy / popup tới toàn công ty, theo phòng ban hoặc từng cá nhân.
3. **Chấm công & Nghỉ phép:**
   - *Thiết lập chấm công:* Ký hiệu công, lịch nghỉ lễ/Tết dùng chung; quy định riêng cho Khối văn phòng và Khối sản xuất/vận hành (bao gồm lịch xếp ca).
   - *Chấm công Wi‑Fi:* Kết nối máy chủ chấm công, cấu hình IP Wi-Fi văn phòng, đồng bộ dữ liệu hai chiều với App nhân viên.
   - *Tổng hợp công & Nghỉ phép:* Tổng hợp công tháng, theo dõi quỹ phép năm và toàn bộ đơn từ phát sinh.
4. **Lương & Bảo hiểm xã hội:**
   - *Cơ cấu nhân sự & Thiết lập tính lương:* Thiết lập quỹ lương dự kiến, công thức tính lương, mức giảm trừ và tỷ lệ đóng BHXH.
   - *Bảng lương, Phiếu lương, Bảng chi lương:* Tính lương, chạy đối chiếu tự động công – lương – quyết định lương, phát hành phiếu lương lên App và xuất danh sách chi lương chuyển khoản/tiền mặt.
   - *Bảo hiểm xã hội:* Danh sách tham gia/tăng giảm/đổi mức đóng BHXH và đối chiếu thông báo C12.
5. **Tuyển dụng – Hội nhập – Đào tạo:**
   - *Tuyển dụng:* Nhu cầu tuyển dụng $\rightarrow$ Cổng tuyển dụng (`/tuyen-dung`) $\rightarrow$ Ngân hàng ứng viên $\rightarrow$ Lịch phỏng vấn $\rightarrow$ Kết quả phỏng vấn (chấm điểm, gửi thư mời và chuyển thẳng ứng viên trúng tuyển thành hồ sơ nhân sự).
   - *Hội nhập:* Thiết lập hành trình checklist theo vai trò (HCNS, Quản lý, IT, Người mới) và theo dõi tiến độ từng nhân sự mới.
   - *Đào tạo nội bộ:* Xây dựng Kho khóa học (bài đọc, video, tài liệu, bài kiểm tra trắc nghiệm/tự luận) và Theo dõi học tập của nhân viên.
6. **Cài đặt hệ thống & Quản trị:**
   - Nhập dữ liệu Excel, Xuất báo cáo chuyên sâu, Hẹn giờ gửi báo cáo định kỳ, Nhắc việc định kỳ, Quản lý tài khoản App nhân viên, Xử lý Hòm thư góp ý/báo lỗi, Phân quyền tài khoản, Cài đặt thương hiệu & Sao lưu dữ liệu.

### 3.2. Nhóm phân hệ dành cho Nhân viên & Quản lý trực tiếp (`/`)

- **Nhân viên:** Chấm công 1 chạm (Wi-Fi/QR), theo dõi lịch làm việc & bảng công chi tiết từng ngày, xác nhận công hoặc báo sai cuối tháng, tạo đơn trực tuyến (nghỉ phép, đi muộn/về sớm, làm thêm/đổi ca, giải trình quên chấm), xem tạm tính lương & phiếu lương hàng tháng, học khóa nội bộ, đọc Kho văn bản chung, tra cứu Sơ đồ tổ chức, Hồ sơ/Hợp đồng/Tài sản cá nhân và gửi Góp ý/Báo lỗi.
- **Quản lý trực tiếp / Trưởng bộ phận:** Duyệt hoặc từ chối đơn của nhân sự thuộc phạm vi phụ trách ngay trên tab **Đơn** hoặc mục **Bộ phận của tôi** (xem tình hình đi làm hôm nay, đơn chờ duyệt, bảng công tháng của nhóm).

---

## 4. Cơ chế Tài khoản, Phân quyền & Bảo mật

### 4.1. Nguyên tắc phân biệt 2 chế độ đăng nhập
Đây là điểm quan trọng nhất cần nắm khi bàn giao:
- **Nhân viên thông thường (chỉ dùng App `/`):** Đăng nhập bằng **Mã nhân viên + Mã PIN (6 số)**.
- **Nhân sự được cấp quyền vào Cổng Quản trị (`/quan-tri`):** Khi được gán vai trò ở mục `Cài đặt hệ thống -> Phân quyền tài khoản`, tài khoản đó **tự động chuyển sang dùng Mật khẩu (từ 8 ký tự, gồm chữ và số)** cho cả App `/` và Cổng Quản trị `/quan-tri` (không dùng mã PIN nữa). Trên App của họ xuất hiện thêm nút **Quản trị** để mở nhanh `/quan-tri`. Nếu thu hồi quyền quản trị, tài khoản quay lại dùng mã PIN.
- **Tài khoản Quản trị tối cao (`QUANTRI`):** Là tài khoản hệ thống khởi tạo từ `/quan-ly`, có toàn quyền cấu hình và quản lý phân quyền.

### 4.2. Các vai trò chuẩn trong hệ thống
Trong `Cài đặt hệ thống -> Phân quyền tài khoản`, hệ thống dựng sẵn 5 vai trò (có thể nhân bản hoặc tinh chỉnh chi tiết theo từng tài khoản):

| Vai trò | Phạm vi quyền mặc định | Quyền phê duyệt đặc thù |
|---|---|---|
| **Quản trị** | Toàn quyền trên toàn bộ hệ thống, quản lý tài khoản và phân quyền. | Toàn quyền |
| **Nhân sự** | Xem & sửa Hồ sơ, Hợp đồng, Chấm công, Nghỉ phép, Tuyển dụng, Hội nhập, Đào tạo, Tài sản, Văn bản. Không xem/sửa Bảng lương. | Duyệt công, nghỉ phép |
| **Kế toán lương** | Xem & sửa Cơ cấu nhân sự, Bảng lương, Phiếu lương, Chi lương, Thiết lập lương, BHXH. Chỉ xem Hồ sơ và Công. | Duyệt bảng lương |
| **Giám đốc** | Xem toàn bộ dữ liệu quản trị (trừ Cài đặt hệ thống sâu). Không nhập liệu thay. | Duyệt Cơ cấu nhân sự, Bảng lương, Công, Nghỉ phép |
| **Trưởng bộ phận** | Chỉ xem nhân sự thuộc phòng ban được gán: Bảng điều hành, Cơ cấu tổ chức, Danh sách nhân sự, Công, Nghỉ phép, Hội nhập, Học tập. Không thấy lương. | Duyệt đơn nghỉ / giải trình của nhân viên thuộc phòng ban (thiết lập ở tab *Người duyệt đơn*) |

### 4.3. Các lớp bảo mật đang áp dụng
1. **Lọc dữ liệu nhạy cảm phía máy chủ (Server-side Sanitization):** Khi tài khoản quản trị đăng nhập vào `/quan-tri`, máy chủ kiểm tra quyền hạn thực tế trước khi trả dữ liệu. Tài khoản không có quyền Lương bị loại bỏ hoàn toàn dữ liệu bảng lương, chi lương, công thức, mức lương và số tài khoản ngân hàng; tài khoản không có quyền Hồ sơ/Hợp đồng bị ẩn chi tiết hợp đồng và che số CCCD.
2. **Chống gian lận chấm công (Anti-Spoofing IP):** Hệ thống chỉ tin cậy IP thực từ hạ tầng Cloudflare (`cf-connecting-ip`), ngăn việc chỉnh sửa header mạng để giả lập IP Wi-Fi văn phòng.
3. **Chống dò quét PIN / Mật khẩu:** Nhập sai 5 lần liên tiếp sẽ khóa tạm tài khoản 15 phút; nhập sai quá 15 lần trong 10 phút từ cùng 1 IP sẽ tạm chặn IP 15 phút (`429 Too Many Requests`) và ghi vết vào nhật ký từ chối.
4. **Tự khóa màn hình quản trị:** Cổng `/quan-tri` hỗ trợ tự động khóa phiên sau thời gian không thao tác (mặc định 15 phút, chỉnh được trong Phân quyền tài khoản).
5. **Bí mật hệ thống (Secrets):** Token Telegram Bot và các biến nhạy cảm được lưu qua Cloudflare Secrets (`wrangler secret`), tách rời khỏi mã nguồn. Xem chi tiết tại [HUONG_DAN_BAO_MAT_VA_VAN_HANH.md](../HUONG_DAN_BAO_MAT_VA_VAN_HANH.md).

---

## 5. Danh mục & Biên bản Bàn giao Hệ thống

Trước khi chính thức vận hành, người bàn giao và người tiếp nhận kiểm tra và xác nhận đầy đủ các hạng mục sau:

### 5.1. Thông tin truy cập & Hạ tầng bàn giao
| Hạng mục | Giá trị / Đường dẫn | Người giữ / Tiếp nhận | Trạng thái |
|---|---|---|---|
| URL App Nhân viên | `https://hr.alphabooks.vn/` | Toàn thể CBNV / HCNS | `[ ] Đã kiểm tra` |
| URL Cổng Quản trị | `https://hr.alphabooks.vn/quan-tri` | HCNS, Kế toán, BGĐ | `[ ] Đã kiểm tra` |
| URL Quản lý Máy chủ | `https://hr.alphabooks.vn/quan-ly` | Admin / HCNS chính | `[ ] Đã kiểm tra` |
| URL Trạm QR Chấm công | `https://hr.alphabooks.vn/tram` | Lễ tân / Máy văn phòng | `[ ] Đã kiểm tra` |
| URL Cổng Tuyển dụng | `https://hr.alphabooks.vn/tuyen-dung` | HCNS Tuyển dụng | `[ ] Đã kiểm tra` |
| Tài khoản Quản trị gốc | Tên đăng nhập: `QUANTRI` | Trần Thị Nga / Admin | `[ ] Đã đổi mật khẩu riêng` |
| Mã PIN Quản lý (`/quan-ly` & `/tram`) | `[Bàn giao trực tiếp]` | Trần Thị Nga / Admin | `[ ] Đã bàn giao kín` |
| Tài khoản Cloudflare & GitHub | Email quản trị chung của công ty | IT / Admin | `[ ] Đã bàn giao quyền` |
| Telegram Bot thông báo (nếu dùng) | `TELEGRAM_BOT_TOKEN` & `TELEGRAM_CHAT_ID` | IT / Admin | `[ ] Đã xác nhận` |

### 5.2. Checklist nghiệm thu bàn giao nghiệp vụ
- [ ] Đã nạp đầy đủ danh sách nhân sự đang làm việc, cơ cấu phòng ban và người quản lý trực tiếp.
- [ ] Đã khai báo chính xác IP Wi-Fi văn phòng tại `/quan-ly` (hoặc kích hoạt `/tram` để tự nhận IP) và thử chấm công thực tế thành công.
- [ ] Đã thiết lập phân quyền tài khoản cho nhóm HCNS, Kế toán lương, Ban Giám đốc, Trưởng bộ phận.
- [ ] Đã thiết lập danh sách **Người duyệt đơn** cho từng phòng ban (và các trường hợp ngoại lệ).
- [ ] Đã cấu hình ký hiệu công, ngày nghỉ lễ, quy định đi muộn/về sớm và công thức lương/BHXH phù hợp với quy chế Alpha Books.
- [ ] Đã chạy thử 1 lượt **Tải bản sao lưu (`.zip`)** tại `Cài đặt hệ thống -> Cài đặt` và lưu vào kho lưu trữ an toàn có mật khẩu mã hóa.

---

**Xác nhận bàn giao:**

- **Đại diện Bên giao:** _________________________ · Ngày: ____/____/2026
- **Đại diện Tiếp nhận (HCNS):** Trần Thị Nga (`cb@alphabooks.vn`) · Ngày: ____/____/2026
- **Đại diện Tiếp nhận (IT/Admin):** _________________________ · Ngày: ____/____/2026
