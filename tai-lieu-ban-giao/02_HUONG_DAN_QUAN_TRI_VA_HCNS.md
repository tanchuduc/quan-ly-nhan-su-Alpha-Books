# TÀI LIỆU 02: HƯỚNG DẪN SỬ DỤNG CỔNG QUẢN TRỊ & HCNS

> **Đối tượng:** Chuyên viên HCNS, Kế toán lương (C&B), Quản trị viên hệ thống, Ban Giám đốc  
> **Cổng truy cập:** `https://hr.alphabooks.vn/quan-tri`  
> **Đầu mối hỗ trợ:** Trần Thị Nga (`cb@alphabooks.vn` · `0966963759`) &amp; Chu Đức Tấn (`tan.chu@alphabooks.vn` · `0368410213`)

---

## MỤC LỤC NHANH
1. [Đăng nhập & Làm quen giao diện Quản trị](#1-đăng-nhập--làm-quen-giao-diện-quản-trị)
2. [Nhóm Tổng quan (Điều hành & SOP)](#2-nhóm-tổng-quan)
3. [Nhóm Nhân sự, Tài sản & Truyền thông nội bộ](#3-nhóm-nhân-sự-tài-sản--truyền-thông-nội-bộ)
4. [Nhóm Chấm công & Nghỉ phép](#4-nhóm-chấm-công--nghỉ-phép)
5. [Nhóm Lương & Bảo hiểm xã hội](#5-nhóm-lương--bảo-hiểm-xã-hội)
6. [Nhóm Tuyển dụng, Hội nhập & Đào tạo nội bộ](#6-nhóm-tuyển-dụng-hội-nhập--đào-tạo-nội-bộ)
7. [Nhóm Cài đặt hệ thống & Phân quyền](#7-nhóm-cài-đặt-hệ-thống--phân-quyền)
8. [Trang Quản lý Máy chủ (`/quan-ly`) & Trạm QR (`/tram`)](#8-trang-quản-lý-máy-chủ-quan-ly--trạm-qr-tram)

---

## 1. Đăng nhập & Làm quen giao diện Quản trị

### 1.1. Hai cách mở Cổng Quản trị
- **Cách 1 (Trực tiếp):** Truy cập `https://hr.alphabooks.vn/quan-tri`, nhập **Mã nhân viên** (hoặc `QUANTRI` đối với tài khoản quản trị gốc) và **Mật khẩu** (từ 8 ký tự, gồm chữ và số).
- **Cách 2 (Từ App Nhân viên):** Khi đang đăng nhập tại `https://hr.alphabooks.vn/` bằng tài khoản đã được phân quyền quản trị, bấm vào mục **Quản trị** (ở thanh điều hướng trên máy tính hoặc trong tab **Cá nhân** trên điện thoại) để chuyển thẳng vào `/quan-tri` mà không phải nhập lại mật khẩu.

> **Lưu ý bảo mật:**
> - Nhập sai mật khẩu 5 lần liên tiếp sẽ bị **tạm khóa 15 phút**.
> - Nếu không thao tác trong thời gian quy định (mặc định **15 phút**), màn hình quản trị sẽ tự động khóa và yêu cầu đăng nhập lại.

### 1.2. Mẹo thao tác nhanh trên giao diện
- **Thanh tìm kiếm lệnh nhanh (`Ctrl + K`):** Bấm biểu tượng kính lúp ở góc dưới thanh menu trái (hoặc nhấn `Ctrl + K`) để nhảy tới bất kỳ tính năng nào chỉ bằng cách gõ tên (ví dụ: *"bảng lương"*, *"reset pin"*, *"hợp đồng"*).
- **Thanh điều hướng cây 2 tầng bên trái:** Bấm vào tên nhóm để thu gọn/mở rộng; nút **Thu gọn / Mở tất cả** giúp giữ màn hình gọn gàng.
- **Tài khoản bị giới hạn quyền:** Chỉ nhìn thấy các nhóm tính năng và công ty/phòng ban được gán trong *Phân quyền tài khoản*.

---

## 2. Nhóm Tổng quan

### 2.1. Bảng điều hành
- **Mục đích:** Nắm nhanh sức khỏe nhân sự trong ngày/tháng.
- **Cách dùng:**
  - Theo dõi các thẻ chỉ số nhân sự, vị trí còn trống theo định biên (bấm vào ô **Trống** để chuyển sang lập *Nhu cầu tuyển dụng*).
  - Xem **Lịch đi làm tháng**: Rê chuột vào từng ngày để biết nhân sự đi muộn, tăng ca, nghỉ phép, sinh nhật trong ngày đó.
  - Dùng các nút lối tắt đầu trang: **Xem việc cần xử lý**, **Nạp file tháng mới**, **Xuất báo cáo**.

### 2.2. Việc cần xử lý
- **Mục đích:** Gom toàn bộ cảnh báo tự động cần HCNS xử lý theo mức độ ưu tiên.
- **Các nhóm cảnh báo chính:** Hợp đồng sắp hết hạn / đã hết hạn, nhân sự chưa có hợp đồng, thử việc quá hạn, thiếu giấy tờ hồ sơ, sinh nhật sắp tới, đi muộn nhiều, tài sản đến hạn thu hồi / gia hạn, sai lệch công – lương.
- **Thao tác:** Bấm thẳng vào từng mục cảnh báo để hệ thống dẫn tới đúng hồ sơ hoặc trang cần xử lý.

### 2.3. Sổ tay SOP chu kỳ
- **Mục đích:** Checklist tác nghiệp chuẩn hàng tháng dành cho HCNS đã quen hệ thống, tự động nhận diện **Pha hiện tại** theo ngày trong tháng:
  - **Pha 1 (Mùng 1 – 5):** Chốt công & Lập bảng lương.
  - **Pha 2 (Mùng 6 – 10):** Ký duyệt, Chi lương & Phát hành phiếu lương.
  - **Pha 3 (Mùng 11 – 20):** Báo tăng giảm BHXH & Quản trị thường nhật.
  - **Pha 4 (Mùng 21 – Cuối tháng):** Đánh giá thử việc, Rà soát công & Sao lưu.
- **Nút hữu ích:** **In / Xuất PDF** để lưu hồ sơ và **Đặt lại checklist** khi sang tháng mới.

---

## 3. Nhóm Nhân sự, Tài sản & Truyền thông nội bộ

### 3.1. Cơ cấu tổ chức
- Quản lý danh sách **Phòng ban**, **Chức vụ**, **Trưởng bộ phận** và **Định biên** nhân sự.
- Bấm **+ Thêm phòng ban** để tạo bộ phận mới hoặc gán **Mã NV trưởng bộ phận** (dữ liệu này dùng làm người duyệt đơn mặc định cho phòng ban đó).
- Hiển thị sơ đồ cây trực quan toàn công ty.

### 3.2. Danh sách nhân sự
- **Mục đích:** Quản lý danh sách toàn bộ CBNV đang làm việc, thử việc, thai sản hoặc đã nghỉ việc.
- **Thao tác chính:**
  - Thêm mới nhân viên hoặc bấm vào tên nhân viên để mở **Hồ sơ chi tiết** (sửa thông tin cá nhân, chức danh, phòng ban, quản lý trực tiếp, tài khoản ngân hàng, thông tin BHXH, trạng thái làm việc).
  - Kiểm tra nhanh mức độ đủ hồ sơ và trạng thái tài khoản App của từng người ngay trên bảng.
  - Khi nhân sự nghỉ việc: cập nhật **Trạng thái**, **Ngày nghỉ việc**, **Lý do nghỉ việc**; sau đó sang mục **Ứng dụng nhân viên** để khóa tài khoản App.

### 3.3. Hồ sơ nhân sự
- Theo dõi tình trạng nộp giấy tờ đầu vào của từng nhân viên theo cột (*Sơ yếu lý lịch, CV, Bản sao CCCD, Bằng cấp/chứng chỉ, Giấy khám sức khỏe, Ảnh 3x4, Đơn xin việc...*).
- Ghi nhận theo từng ô: **Ngày nộp (`dd/mm/yyyy`)** hoặc đánh dấu **Không áp dụng**, đính kèm file scan lưu kho (các bản scan được gán đúng loại sẽ hiển thị lại cho chính nhân viên xem ở tab *Cá nhân -> Hồ sơ cá nhân* trên App).

### 3.4. Hợp đồng
- Quản lý toàn bộ **Hợp đồng lao động** (Thử việc, Xác định thời hạn, Không xác định thời hạn) và **Phụ lục hợp đồng**.
- Lưu số hợp đồng, ngày hiệu lực, ngày hết hạn, văn bản hợp đồng và file scan đã ký.
- Hệ thống tự đẩy nhắc việc lên **Việc cần xử lý** trước khi hợp đồng hoặc thời gian thử việc hết hạn.

### 3.5. Thiết bị, tài sản
- Quản lý 2 nhóm tài sản: **Thiết bị, đồ dùng** (laptop, màn hình, điện thoại, chìa khóa...) và **Phần mềm, tài khoản** (license phần mềm, ngày gia hạn).
- Thực hiện **Bàn giao** cho nhân viên, **Thu hồi** khi chuyển vị trí/nghỉ việc hoặc theo dõi lịch **Gia hạn** phần mềm. Tài sản đang giữ sẽ hiện trực tiếp trên App của nhân viên đó.

### 3.6. Kho văn bản chung
- **Mục đích:** Nơi đăng tải tài liệu chính thức cho toàn thể nhân viên đọc và tải trên App (*Nội quy, quy định; Quy chế lương, thưởng; KPI, đánh giá; Quy trình làm việc; Biểu mẫu; Thông báo chung*).
- **Thao tác:** Bấm **+ Thêm tài liệu** $\rightarrow$ Chọn nhóm, nhập tên, số hiệu, ngày ban hành, ngày hiệu lực, trạng thái (`Đang hiệu lực` / `Dự thảo` / `Hết hiệu lực`) và tải file đính kèm (PDF/ảnh).
- Khi đồng bộ lên máy chủ, nhân viên xem được ngay trong mục **Cá nhân $\rightarrow$ Kho văn bản chung** trên App.

### 3.7. Gửi thông báo nội bộ
- Gửi thông báo (kèm tùy chọn bật popup khi nhân viên mở App và thông báo đẩy) tới:
  - **Toàn công ty**, hoặc
  - **Theo phòng ban** được chọn, hoặc
  - **Từng cá nhân** (tìm theo tên/Mã NV).
- Có thể theo dõi lịch sử đã gửi và tỷ lệ nhân viên đã đọc thông báo.

---

## 4. Nhóm Chấm công & Nghỉ phép

### 4.1. Thiết lập chấm công (3 mục con)
1. **Thiết lập chung:** Quy định bộ **Ký hiệu chấm công** (ví dụ `X`, `X/2`, `P`, `KL`, `Ô`...) kèm hệ số công, loại công và **Lịch nghỉ lễ, Tết** dùng chung.
2. **Khối văn phòng:** Quy định giờ hành chính, khung ca làm việc, ngưỡng tính đi muộn/về sớm, quy tắc làm tròn và ngoại lệ tính công.
3. **Khối sản xuất, vận hành:** Thiết lập nhiều ca làm việc (màu ca, giờ ca, ca đêm) và quản lý **Lịch xếp ca** theo tuần/tháng (hỗ trợ cảnh báo vượt 48 giờ/tuần, thiếu ngày nghỉ tuần hoặc nghỉ chuyển ca chưa đủ 12 giờ).

### 4.2. Chấm công Wi‑Fi
- **Mục đích:** Cầu nối dữ liệu chấm công và đơn từ giữa App Nhân viên (`/`) với Cổng Quản trị (`/quan-tri`).
- **Thao tác thường dùng:**
  - Kiểm tra trạng thái kết nối máy chủ chấm công và xem bảng lượt chấm trong ngày.
  - Bấm **Đồng bộ ngay** khi cần lấy ngay các lượt chấm hoặc đơn từ mới từ điện thoại về bảng công (bình thường hệ thống tự đồng bộ định kỳ và sau mỗi thay đổi).

### 4.3. Tổng hợp công
- Chọn **Tháng** cần xem để tổng hợp toàn bộ ngày công thực tế, công chuẩn, số phút đi muộn/về sớm, giờ tăng ca và các ngày nghỉ theo từng nhân viên.
- Có thể nạp thêm dữ liệu từ file máy chấm công/Excel nếu cần đối chiếu.
- Khi chốt công tháng xong, dữ liệu công được gửi lên App để nhân viên **Xác nhận bảng công** hoặc **Báo sai** ngay trên từng ngày.

### 4.4. Nghỉ phép
- Theo dõi **Quỹ phép năm** của từng nhân viên (Tổng phép, Đã nghỉ, Chờ duyệt, Còn lại).
- Quản lý toàn bộ các loại đơn gửi từ App: **Nghỉ phép / Nghỉ việc riêng / Nghỉ ốm / Thai sản / Không lương**, **Đơn đi muộn / về sớm**, **Làm thêm / Đổi ca**, **Giải trình quên chấm**.
- HCNS có thể kiểm tra người duyệt, lý do từ chối hoặc xử lý trong trường hợp cần điều chỉnh.

---

## 5. Nhóm Lương & Bảo hiểm xã hội

### 5.1. Cơ cấu nhân sự & Thiết lập tính lương
- **Thiết lập tính lương:** Cấu hình công thức tính lương, các khoản phụ cấp, mức giảm trừ gia cảnh, ngưỡng cảnh báo sai lệch công–lương (`payDiffDays`, `payDiffOt`).
- **Cơ cấu nhân sự:** Theo dõi mức lương cơ bản, trợ cấp, lương hiệu suất, tỷ lệ BHXH công ty đóng và dự toán quỹ lương toàn công ty/từng phòng ban; trình duyệt chế độ lương trước khi áp dụng.

### 5.2. Bảng lương
- Tự động tính toán thu nhập, khấu trừ BHXH, Thuế TNCN, tạm ứng và **Thực lĩnh** theo tháng dựa trên dữ liệu Tổng hợp công và Cơ cấu nhân sự.
- **Công cụ Đối chiếu công – lương tự động:** Hệ thống tự gắn cờ cảnh báo nếu phát hiện người có trên bảng lương nhưng thiếu chấm công, lệch ngày công thực tế hoặc lệch giờ tăng ca so với bảng chấm công.

### 5.3. Phiếu lương
- Xem trước phiếu lương chi tiết của từng nhân sự sau khi chốt Bảng lương.
- Bấm **Gửi / Phát hành phiếu lương** để đẩy lên tab **Lương** trên App của từng nhân viên (nhân viên chỉ thấy phiếu lương của chính mình sau khi được phát hành và phải xác thực mở xem).

### 5.4. Bảng chi lương
- Tạo danh sách chi trả lương cuối kỳ, tách riêng nhóm **Chuyển khoản ngân hàng** (kèm số tài khoản, tên ngân hàng, số tiền) và **Tiền mặt** (mẫu ký nhận), hỗ trợ xuất file phục vụ lệnh chi kế toán.

### 5.5. Bảo hiểm xã hội (3 mục con)
1. **Danh sách đóng BH:** Tự động lọc danh sách lao động tham gia BHXH trong tháng, theo dõi biến động **Tăng mới / Giảm lao động / Thay đổi mức đóng** và tổng số tiền phần công ty – người lao động đóng.
2. **Đối chiếu C12:** Nạp/đối chiếu kết quả thông báo đóng BHXH (mẫu C12) từ cơ quan BHXH để phát hiện nhanh khoản lệch, nợ hoặc lãi chậm đóng.
3. **Thiết lập BHXH:** Khai báo mã đơn vị BHXH, cơ quan BHXH quản lý, mức lương cơ sở tham chiếu và tỷ lệ đóng từng quỹ (*Ốm đau thai sản, Hưu trí tử tuất, BHYT, BHTN, BHTNLĐ-BNN*).

---

## 6. Nhóm Tuyển dụng, Hội nhập & Đào tạo nội bộ

### 6.1. Tuyển dụng (5 mục con)
1. **Nhu cầu tuyển dụng:** Lập phiếu đề xuất vị trí cần tuyển (gắn với phòng ban còn trống định biên), lý do tuyển, số lượng, hạn cần người. Bật tùy chọn **Hiện trên cổng** để tự động đăng lên `/tuyen-dung`.
2. **Cổng tuyển dụng:** Xem trước giao diện trang tuyển dụng công khai (`https://hr.alphabooks.vn/tuyen-dung`), lấy link chia sẻ từng vị trí để đăng Facebook/Zalo/trang việc làm. Hồ sơ ứng viên nộp qua cổng này tự đổ về Ngân hàng ứng viên.
3. **Ngân hàng ứng viên:** Quản lý toàn bộ hồ sơ ứng viên, lọc theo nguồn/trạng thái, lưu CV (tối đa 5MB) và lịch sử trao đổi.
4. **Lịch phỏng vấn:** Xếp lịch hẹn phỏng vấn (trực tiếp, trực tuyến hoặc điện thoại), chọn người phỏng vấn và gửi thư mời phỏng vấn.
5. **Kết quả phỏng vấn:** Chấm điểm ứng viên theo bộ tiêu chí (Chuyên môn, Kinh nghiệm, Giao tiếp, Thái độ, Phù hợp văn hóa), soạn *Thư mời nhận việc* hoặc *Thư cảm ơn*. Khi ứng viên nhận việc, bấm **Chuyển thành nhân sự** để tự tạo hồ sơ bên *Danh sách nhân sự* và nối sang quy trình *Hội nhập*.

### 6.2. Hội nhập
1. **Thiết lập hành trình:** Xây dựng danh mục đầu việc chuẩn cho nhân sự mới theo các mốc thời gian (trước ngày nhận việc, ngày đầu tiên, tuần đầu, thử việc...), gán rõ người phụ trách từng việc (*HCNS, Quản lý trực tiếp, IT, Người mới*).
2. **Hội nhập nhân sự mới:** Theo dõi tiến độ hoàn thành từng bước của các nhân viên mới, phát hiện việc quá hạn để đôn đốc.

### 6.3. Đào tạo nội bộ
1. **Kho khóa học:** Tạo khóa học gồm nhiều chương/bài học (*Bài đọc, Tài liệu, Video*) và *Bài kiểm tra* (Trắc nghiệm 1 đáp án, Trắc nghiệm nhiều đáp án, Tự luận); giao khóa học theo phòng ban hoặc cá nhân kèm thời hạn hoàn thành.
2. **Theo dõi học tập:** Xem tỷ lệ hoàn thành của từng nhân viên, chấm bài tự luận (nếu có) và bấm **Lấy kết quả từ app** để cập nhật điểm mới nhất từ tab **Học** trên App nhân viên.

---

## 7. Nhóm Cài đặt hệ thống & Phân quyền

### 7.1. Nhập dữ liệu & Xuất báo cáo
- **Nhập dữ liệu:** Tải file mẫu Excel chuẩn hoặc nạp dữ liệu hàng loạt từ file Excel nhân sự, bảng công, máy chấm công.
- **Xuất báo cáo:** Xuất báo cáo theo kỳ (*Danh sách nhân sự, Tài sản, Hợp đồng, Tổng hợp công, Cơ cấu nhân sự, Bảng lương*) và báo cáo phân tích quản trị (*Biến động & tỷ lệ nghỉ việc, Chi phí quỹ lương, Chuyên cần & tăng ca, Nghỉ phép & vắng mặt, Cơ cấu lực lượng lao động*).

### 7.2. Gửi báo cáo định kỳ & Việc định kỳ
- **Gửi báo cáo định kỳ:** Cấu hình lịch gửi báo cáo tự động (Hàng ngày / Hàng tuần / Hàng tháng vào giờ cố định) tới chuông thông báo App của Giám đốc, Trưởng bộ phận hoặc các Mã NV được chọn (ví dụ: *Báo cáo chấm công 09:30 hằng ngày*, *Báo cáo quản trị tháng ngày mùng 5*).
- **Việc định kỳ:** Đặt lịch nhắc các đầu việc lặp lại hàng tháng cho HCNS (ví dụ: ngày 1 nhắc xác nhận công, ngày 3 chốt công, ngày 6 duyệt lương, ngày 8 gửi phiếu lương).

### 7.3. Ứng dụng nhân viên (Quản lý tài khoản & PIN hàng loạt)
Đây là màn hình HCNS dùng hằng ngày để hỗ trợ CBNV:
- **Kiểm tra link & mã QR App:** Sao chép đường dẫn `https://hr.alphabooks.vn/` hoặc tải/in mã QR (`/qr-app.svg`).
- **Cấp tài khoản mới:**
  - Cấp lẻ từng người bằng nút **Tạo tài khoản** hoặc bấm **Cấp tài khoản cho N người chưa có** để cấp hàng loạt.
  - **Rất quan trọng:** Hệ thống sinh mã **PIN 6 số ngẫu nhiên chỉ hiện MỘT LẦN** (máy chủ chỉ lưu dạng mã hóa). Hãy bấm **In phiếu PIN** hoặc **Tải Excel** ngay tại hộp thoại đó để phát riêng cho từng nhân viên, sau đó xóa file tạm khi đã phát xong.
- **Xử lý khi nhân viên quên PIN hoặc bị khóa:**
  - Nếu bị **Khóa tạm** do nhập sai PIN 5 lần: Bấm **Mở khóa ngay** để nhân viên đăng nhập lại mà không cần đổi PIN.
  - Nếu **Quên PIN**: Bấm **Thông tin tài khoản** $\rightarrow$ **Đặt lại PIN** để cấp PIN mới và gửi riêng cho nhân viên.
- **Khóa tài khoản người nghỉ việc:** Dùng bộ lọc **Đã nghỉ việc còn mở** và bấm **Khóa N tài khoản người đã nghỉ việc** để thu hồi quyền truy cập ngay lập tức (dữ liệu lịch sử công/lương vẫn được bảo toàn).

### 7.4. Hòm thư góp ý, báo lỗi
- Tiếp nhận toàn bộ phản hồi nhân viên gửi từ App (`Cá nhân -> Góp ý & Báo lỗi`).
- Cập nhật trạng thái xử lý (`Mới` $\rightarrow$ `Đang xử lý` $\rightarrow$ `Đã xử lý`), ghi chú phản hồi và lưu vết lịch sử người xử lý.

### 7.5. Phân quyền tài khoản (3 tab quan trọng)
1. **Tab Tài khoản:** Gán tài khoản nhân viên vào **Vai trò** phù hợp (`Quản trị`, `Nhân sự`, `Kế toán lương`, `Giám đốc`, `Trưởng bộ phận`), giới hạn phạm vi **Công ty** và **Phòng ban** được xem; có thể tinh chỉnh quyền chi tiết theo từng tính năng cho từng người.
   - *Lưu ý:* Khi cấp quyền cho một nhân viên vào đây, cần đặt mật khẩu tối thiểu 8 ký tự (có chữ và số) và nhắc họ dùng mật khẩu này cho cả App và Cổng Quản trị.
2. **Tab Vai trò và quyền:** Xem ma trận quyền (Không quyền / Chỉ xem / Xem & Sửa / Quyền duyệt) hoặc bấm **+ Thêm vai trò** để tạo vai trò riêng; dùng nút **Xem thử theo vai trò** để kiểm tra giao diện thực tế mà vai trò đó nhìn thấy.
3. **Tab Người duyệt đơn:** Thiết lập ai là người có quyền duyệt đơn nghỉ/giải trình cho từng **Phòng ban** hoặc **Chỉnh riêng cho từng nhân sự**.
   - Thứ tự ưu tiên áp dụng: *Thiết lập riêng cho nhân sự $\rightarrow$ Thiết lập của phòng ban $\rightarrow$ Mặc định (Trưởng bộ phận / Quản lý trực tiếp $\rightarrow$ Giám đốc)*.
   - Có thể chọn **nhiều người cùng có quyền duyệt**: đơn sẽ hiện trên App của tất cả những người này, **ai duyệt/từ chối trước thì đơn chốt theo quyết định của người đó**. Không ai tự duyệt được đơn của chính mình.

### 7.6. Cài đặt
- **Thương hiệu:** Tùy chỉnh tên hiển thị và logo Alpha Books trên cả trang Quản trị lẫn App nhân viên.
- **Ẩn/hiện mục trên thanh menu:** Tích chọn các module đang sử dụng để thanh menu trái gọn nhẹ (chức năng ẩn vẫn truy cập được qua `Ctrl + K`).
- **Dữ liệu & Sao lưu:**
  - Bấm **Sao lưu dữ liệu (.zip)** định kỳ hàng tuần và **bắt buộc trước mỗi kỳ chốt lương hoặc cập nhật phiên bản**.
  - Tuân thủ quy chuẩn nén mật khẩu **AES-256** trước khi đưa lên Google Drive/OneDrive công ty (xem thêm [HUONG_DAN_BAO_MAT_VA_VAN_HANH.md](../HUONG_DAN_BAO_MAT_VA_VAN_HANH.md)).
  - **Khôi phục từ bản sao lưu:** Dùng khi cần phục hồi dữ liệu từ file `.zip`.

---

## 8. Trang Quản lý Máy chủ (`/quan-ly`) & Trạm QR (`/tram`)

Hai đường dẫn này phục vụ cấu hình kỹ thuật mạng chấm công:

1. **Trang Quản lý Máy chủ (`https://hr.alphabooks.vn/quan-ly`):**
   - Đăng nhập bằng **Mã PIN quản lý máy chủ** (đã bàn giao riêng).
   - **Tab Thiết lập mạng Wi‑Fi:** Thêm, sửa hoặc xóa dải địa chỉ IP Public của Wi-Fi văn phòng Alpha Books (trường hợp công ty đổi nhà mạng hoặc mở thêm chi nhánh mới).
   - **Tab Tổng hợp lượt chấm & Bị từ chối:** Tra cứu nhanh lượt chấm thô theo thời gian thực và kiểm tra các lượt chấm/đăng nhập bị chặn (do sai IP, sai PIN hoặc nghi vấn chấm hộ nhiều tài khoản trên 1 thiết bị).
   - **Tab Cài đặt:** Tạo **Mã kết nối** (`QTT-…`) khi cần nối lại đồng bộ với cổng `/quan-tri`.
2. **Trang Trạm QR (`https://hr.alphabooks.vn/tram`):**
   - Mở trên một máy tính hoặc máy tính bảng đặt cố định tại quầy Lễ tân / cửa văn phòng (kết nối vào đúng Wi-Fi công ty).
   - Nhập Mã PIN quản lý một lần để kích hoạt.
   - Trạm thực hiện 2 nhiệm vụ song song: (1) Tự động phát hiện và cập nhật IP Wi-Fi nếu router nhà mạng đổi IP động; (2) Hiển thị mã QR tự động làm mới mỗi **30 giây** để nhân viên quét chấm công dự phòng.
