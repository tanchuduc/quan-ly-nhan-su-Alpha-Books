/* D1 database schema and migrations (keep migration numbers V2..V27 untouched!). */
import { FEED_MIGRATE_V14 } from '../modules/feed.js';
import { MILESTONES_MIGRATE_V15 } from '../modules/milestones.js';
import { SURVEY_MIGRATE_V16 } from '../modules/survey.js';
import { KUDOS_MIGRATE_V17 } from '../modules/kudos.js';
import { REWARDS_MIGRATE_V18, REWARDS_MIGRATE_V20 } from '../modules/rewards.js';
import { EVENTS_MIGRATE_V19 } from '../modules/events.js';

export const SCHEMA = [
  // 07/12/2026 (1.0.10, anh): XÓA ĐƠN THEO TỪNG NGƯỜI – mỗi tài khoản ẩn đơn khỏi danh sách của mình; người khác vẫn thấy (lưu vết). Đơn không bị xóa khỏi cơ sở dữ liệu.
  `CREATE TABLE IF NOT EXISTS an_don (ma TEXT NOT NULL, so TEXT NOT NULL, at INTEGER, PRIMARY KEY (ma, so))`,
  `CREATE TABLE IF NOT EXISTS cfg (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS nv (ma TEXT PRIMARY KEY, ten TEXT NOT NULL, pin TEXT, salt TEXT, active INTEGER DEFAULT 1, fail INTEGER DEFAULT 0, lock_until INTEGER DEFAULT 0, created INTEGER)`,
  `CREATE TABLE IF NOT EXISTS phien (tok TEXT PRIMARY KEY, vai TEXT NOT NULL, ma TEXT, created INTEGER, last INTEGER, tb TEXT)`,
  `CREATE TABLE IF NOT EXISTS ip_vp (ip TEXT PRIMARY KEY, nguon TEXT, first INTEGER, last INTEGER)`,
  `CREATE TABLE IF NOT EXISTS cham (id INTEGER PRIMARY KEY AUTOINCREMENT, ma TEXT NOT NULL, t INTEGER NOT NULL, loai TEXT NOT NULL, cach TEXT NOT NULL, ip TEXT, wifi INTEGER, tb TEXT, ghi TEXT, huy INTEGER DEFAULT 0, nguoi TEXT)`,
  `CREATE INDEX IF NOT EXISTS cham_t ON cham(t)`,
  `CREATE TABLE IF NOT EXISTS tu_choi (id INTEGER PRIMARY KEY AUTOINCREMENT, t INTEGER, ma TEXT, ip TEXT, ly_do TEXT, tb TEXT)`,
  `CREATE INDEX IF NOT EXISTS tu_choi_ip_t ON tu_choi(ip, t)`,
  /* 0.2: mã máy – mỗi trình duyệt một mã riêng (cookie qtt_may), đăng xuất không mất. Một máy dùng cho ≥ 2 nhân viên → cảnh báo chấm hộ */
  `CREATE TABLE IF NOT EXISTS may_nv (may TEXT NOT NULL, ma TEXT NOT NULL, nhan TEXT, first INTEGER, last INTEGER, so_dn INTEGER DEFAULT 0, so_cham INTEGER DEFAULT 0, PRIMARY KEY (may, ma))`,
  `CREATE TABLE IF NOT EXISTS may_bo_qua (may TEXT PRIMARY KEY, ghi TEXT, t INTEGER)`,
  /* 0.3.1: đơn nghỉ nhân viên gửi trên điện thoại; công tháng đã chốt gửi nhân viên xác nhận */
  `CREATE TABLE IF NOT EXISTS don (so TEXT PRIMARY KEY, ma TEXT NOT NULL, loai TEXT, tu TEXT, den TEXT, so_ngay REAL, ly_do TEXT, tao INTEGER, trang_thai TEXT, nguoi_duyet TEXT, ngay_duyet TEXT, ly_do_tc TEXT, nguon TEXT, cap_nhat INTEGER)`,
  `CREATE INDEX IF NOT EXISTS don_ma ON don(ma)`,
  `CREATE TABLE IF NOT EXISTS cong (ym TEXT NOT NULL, ma TEXT NOT NULL, du_lieu TEXT, chot INTEGER, nguoi TEXT, xn INTEGER DEFAULT 0, xn_at INTEGER, phan_hoi TEXT, PRIMARY KEY (ym, ma))`,
  /* 0.4.1: phiếu lương (bảng kê trả lương – BLLĐ Điều 95.3) gửi từ phần mềm; nhân viên hỏi lại từng dòng (hoi = JSON [{t, dong, nd, tl, tl_at, tl_by}]) */
  `CREATE TABLE IF NOT EXISTS phieu (ym TEXT NOT NULL, ma TEXT NOT NULL, du_lieu TEXT, chot TEXT, nguoi TEXT, gui INTEGER, xem_at INTEGER, hoi TEXT DEFAULT '[]', PRIMARY KEY (ym, ma))`,
  /* 0.4.2 (11/11): lịch xếp ca đã chốt + thông báo (phần mềm gửi lên) và lịch nhân viên tự đăng ký (khối sản xuất, vận hành) */
  `CREATE TABLE IF NOT EXISTS lich (ma TEXT NOT NULL, ngay TEXT NOT NULL, ca TEXT, ky TEXT, PRIMARY KEY (ma, ngay))`,
  `CREATE TABLE IF NOT EXISTS dk_ca (ma TEXT NOT NULL, ngay TEXT NOT NULL, ca TEXT, ky TEXT, t INTEGER, PRIMARY KEY (ma, ngay))`,
  /* 0.4.2 (11/11 14:57): mục "Tôi" – hồ sơ, hành trình, hợp đồng do phần mềm gửi lên; kho file (chỉ máy chủ riêng của đơn vị, ≤ 1,2 MB/file) */
  `CREATE TABLE IF NOT EXISTS ho_so (ma TEXT PRIMARY KEY, du_lieu TEXT, at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS kho_file (id TEXT PRIMARY KEY, ma TEXT NOT NULL, kho TEXT, ref TEXT, ten TEXT, loai TEXT, size INTEGER, at INTEGER, data TEXT)`,
  `CREATE INDEX IF NOT EXISTS kho_file_ma ON kho_file (ma)`,
  `CREATE TABLE IF NOT EXISTS anh (ma TEXT PRIMARY KEY, data TEXT, at INTEGER)`, // 11/11 15:32: ảnh đại diện nhân viên tự tải lên
  `CREATE TABLE IF NOT EXISTS bao_sai (ma TEXT, ngay TEXT, noi_dung TEXT, tao INTEGER, PRIMARY KEY (ma, ngay))`, // 11/11 17:54: nhân viên báo sai công từng ngày
  `CREATE TABLE IF NOT EXISTS hn_xong (ma TEXT NOT NULL, sid TEXT NOT NULL, x INTEGER DEFAULT 1, at INTEGER, PRIMARY KEY (ma, sid))`, // 12/11: người mới tự xác nhận việc hội nhập của mình trên app
  `CREATE TABLE IF NOT EXISTS dt_kq (ma TEXT NOT NULL, kh TEXT NOT NULL, du_lieu TEXT, at INTEGER, PRIMARY KEY (ma, kh))`, // 12/11 16:30: tiến độ học, bài làm khóa đào tạo nội bộ trên app
  `CREATE TABLE IF NOT EXISTS dt_enroll (ma TEXT NOT NULL, kh TEXT NOT NULL, at INTEGER, PRIMARY KEY (ma, kh))`, // tự đăng ký khóa học mở
  `CREATE TABLE IF NOT EXISTS dt_qa (id INTEGER PRIMARY KEY AUTOINCREMENT, kh TEXT NOT NULL, bai TEXT NOT NULL, parent INTEGER DEFAULT 0, ma TEXT NOT NULL, ten TEXT NOT NULL, qt INTEGER DEFAULT 0, nd TEXT NOT NULL, at INTEGER NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS dt_qa_kb ON dt_qa(kh, bai, at)`,
  /* 0.5.1 (13/11/2026): dữ liệu Phần mềm quản lý nhân sự toàn diện lưu trên máy chủ của đơn vị. Mỗi khóa (settings, units = danh sách công ty, unit:<id> = dữ liệu từng công ty, done, ndhist, kho:<id> = file kho) có số phiên bản để không ghi đè lẫn nhau;
     nội dung chia thành nhiều phần ≤ 400.000 ký tự (≤ 1,2 MB – dưới giới hạn kích thước 1 dòng của D1). */
  `CREATE TABLE IF NOT EXISTS qt_kv (k TEXT PRIMARY KEY, ver INTEGER NOT NULL, at INTEGER, nguoi TEXT, n INTEGER, z INTEGER DEFAULT 0, meta TEXT, size INTEGER)`,
  `CREATE TABLE IF NOT EXISTS qt_part (k TEXT NOT NULL, i INTEGER NOT NULL, v TEXT, PRIMARY KEY (k, i))`,
  // 20/11/2026 bản 1.0.3: nhật ký thao tác phía máy chủ (ghi dữ liệu, xóa, đồng bộ app, lần bị từ chối)
  `CREATE TABLE IF NOT EXISTS qt_log (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, ma TEXT, ten TEXT, hd TEXT, k TEXT, kq TEXT)`,
  `CREATE INDEX IF NOT EXISTS qt_log_at ON qt_log(at)`,
  // 16/11/2026 (góp ý người dùng): đơn xin đi muộn / về sớm – đơn vị bật/tắt ở Phần mềm quản lý nhân sự toàn diện; thông báo đẩy trên điện thoại
  `CREATE TABLE IF NOT EXISTS xin_muon (so TEXT PRIMARY KEY, ma TEXT NOT NULL, ngay TEXT NOT NULL, kieu TEXT NOT NULL, gio TEXT, phut INTEGER, ly_do TEXT, tao INTEGER, trang_thai TEXT, nguoi_duyet TEXT, duyet_ma TEXT, ngay_duyet TEXT, ly_do_tc TEXT, cap_nhat INTEGER)`,
  `CREATE INDEX IF NOT EXISTS xin_muon_ma ON xin_muon(ma, ngay)`,
  // 25/11/2026 (1.0.5, góp ý người dùng): giải trình quên chấm công kèm ảnh minh chứng – duyệt xong máy chủ thêm lượt chấm cach = 'gt'
  `CREATE TABLE IF NOT EXISTS giai_trinh (so TEXT PRIMARY KEY, ma TEXT NOT NULL, ngay TEXT NOT NULL, vao TEXT, ra TEXT, ly_do TEXT, anh INTEGER DEFAULT 0, tao INTEGER, trang_thai TEXT, nguoi_duyet TEXT, duyet_ma TEXT, ngay_duyet TEXT, ly_do_tc TEXT, cap_nhat INTEGER)`,
  `CREATE INDEX IF NOT EXISTS giai_trinh_ma ON giai_trinh(ma, ngay)`,
  `CREATE TABLE IF NOT EXISTS gt_anh (so TEXT NOT NULL, i INTEGER NOT NULL, loai TEXT, v TEXT, PRIMARY KEY (so, i))`,
  // 25/11/2026 (1.0.5): đơn làm thêm giờ (kieu 'lt'), đơn đổi ca (kieu 'dc')
  `CREATE TABLE IF NOT EXISTS don_khac (so TEXT PRIMARY KEY, kieu TEXT NOT NULL, ma TEXT NOT NULL, ngay TEXT NOT NULL, tu TEXT, den TEXT, gio REAL, ca_cu TEXT, ca_moi TEXT, ma_doi TEXT, doi_ok INTEGER, ly_do TEXT, tao INTEGER, trang_thai TEXT, nguoi_duyet TEXT, duyet_ma TEXT, ngay_duyet TEXT, ly_do_tc TEXT, cap_nhat INTEGER)`,
  `CREATE INDEX IF NOT EXISTS don_khac_ma ON don_khac(ma, ngay)`,
  `CREATE TABLE IF NOT EXISTS push_sub (ep TEXT PRIMARY KEY, ma TEXT NOT NULL, p256dh TEXT NOT NULL, auth TEXT NOT NULL, at INTEGER, may TEXT)`,
  `CREATE INDEX IF NOT EXISTS push_sub_ma ON push_sub(ma)`,
  // 16/11/2026 12:21 (anh): KHO THÔNG TIN CHUNG TOÀN CÔNG TY (nội quy, quy chế, KPI…) + THÔNG BÁO tới app nhân viên
  `CREATE TABLE IF NOT EXISTS vb (cty TEXT PRIMARY KEY, du_lieu TEXT, at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS vb_file (id TEXT PRIMARY KEY, cty TEXT, ten TEXT, loai TEXT, size INTEGER, n INTEGER, at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS vb_part (id TEXT NOT NULL, i INTEGER NOT NULL, v TEXT, PRIMARY KEY (id, i))`,
  `CREATE TABLE IF NOT EXISTS tb (id TEXT PRIMARY KEY, cty TEXT, tieu_de TEXT, noi_dung TEXT, anh TEXT, popup INTEGER DEFAULT 0, den TEXT, loai TEXT, ref TEXT, nguoi TEXT, n INTEGER, at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS tb_doc (ma TEXT NOT NULL, id TEXT NOT NULL, doc_at INTEGER, xoa INTEGER DEFAULT 0, PRIMARY KEY (ma, id))`,
  // 16/11/2026 13:29: GỬI BÁO CÁO ĐỊNH KỲ – danh sách báo cáo + ảnh chụp số liệu từ phần mềm (bc), nhật ký đã gửi (bc_gui), nội dung từng bản đã gửi (bc_nd)
  `CREATE TABLE IF NOT EXISTS bc (cty TEXT PRIMARY KEY, du_lieu TEXT, at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS bc_gui (id TEXT NOT NULL, ky TEXT NOT NULL, cty TEXT, at INTEGER, n INTEGER, PRIMARY KEY (id, ky))`,
  `CREATE TABLE IF NOT EXISTS bc_nd (id TEXT PRIMARY KEY, cty TEXT, du_lieu TEXT, at INTEGER)`,
  // 17/11/2026: CỔNG TUYỂN DỤNG CỦA CÔNG TY (cùng tên miền, /tuyen-dung/<tên rút gọn>) – chuyển từ máy chủ thử recruit.quantritute.com, không tự xóa sau 24 giờ
  `CREATE TABLE IF NOT EXISTS td_cong (tok TEXT PRIMARY KEY, key_hash TEXT NOT NULL, slug TEXT, ten TEXT, html TEXT, jobs TEXT, tao INTEGER, cap_nhat INTEGER)`,
  `CREATE TABLE IF NOT EXISTS td_anh (tok TEXT PRIMARY KEY, v TEXT, at INTEGER)`, // 20/11/2026: ảnh khi chia sẻ link cổng tuyển dụng (JPEG base64)
  `CREATE TABLE IF NOT EXISTS td_ho_so (ma TEXT PRIMARY KEY, tok TEXT NOT NULL, job TEXT, du_lieu TEXT, cv_ten TEXT, cv_loai TEXT, cv_size INTEGER, cv_parts INTEGER DEFAULT 0, ip TEXT, tao INTEGER)`,
  `CREATE INDEX IF NOT EXISTS td_ho_so_tok ON td_ho_so (tok, tao)`,
  `CREATE TABLE IF NOT EXISTS td_cv_part (ma TEXT NOT NULL, i INTEGER NOT NULL, data BLOB, PRIMARY KEY (ma, i))`,
  // Góp ý & Báo lỗi nội bộ (nhân viên & quản trị)
  `CREATE TABLE IF NOT EXISTS gop_y (id INTEGER PRIMARY KEY AUTOINCREMENT, ma TEXT, ten TEXT, phone TEXT, email TEXT, loai TEXT NOT NULL, noi_dung TEXT NOT NULL, trang TEXT, thiet_bi TEXT, ip TEXT, trang_thai TEXT DEFAULT 'moi', ghi_chu TEXT, tao INTEGER NOT NULL, cap_nhat INTEGER)`,
  `CREATE INDEX IF NOT EXISTS gop_y_tao ON gop_y(tao DESC)`,
  // 23/12/2026: giảm rows_read D1 (gói Free 5 triệu/ngày) – index cho các truy vấn lọc theo mã NV / thời gian đang quét cả bảng
  `CREATE INDEX IF NOT EXISTS cham_ma_t ON cham(ma, t)`,
  `CREATE INDEX IF NOT EXISTS cong_ma_ym ON cong(ma, ym)`,
  `CREATE INDEX IF NOT EXISTS tu_choi_t ON tu_choi(t)`,
  `CREATE INDEX IF NOT EXISTS phien_vai_ma ON phien(vai, ma)`,
  `CREATE INDEX IF NOT EXISTS tb_doc_id ON tb_doc(id)`
];
export const MIGRATE_V2 = ['ALTER TABLE cham ADD COLUMN may TEXT', 'ALTER TABLE phien ADD COLUMN may TEXT', 'ALTER TABLE tu_choi ADD COLUMN may TEXT'];
export const MIGRATE_V3 = ['ALTER TABLE nv ADD COLUMN pb TEXT', 'ALTER TABLE nv ADD COLUMN ncc INTEGER DEFAULT 0', 'ALTER TABLE nv ADD COLUMN nguon TEXT'];
export const MIGRATE_V5 = ['ALTER TABLE nv ADD COLUMN login_at INTEGER', 'ALTER TABLE nv ADD COLUMN pin_doi INTEGER']; // 12/11/2026: trang Ứng dụng nhân viên – đăng nhập lần cuối, nhân viên đã tự đổi PIN
export const MIGRATE_V4 = ['ALTER TABLE don ADD COLUMN duyet_ma TEXT', 'ALTER TABLE don ADD COLUMN ban_giao TEXT']; // 11/11 15:32: đơn – quản lý trực tiếp duyệt trên app, người nhận bàn giao
export const MIGRATE_V6 = ['ALTER TABLE nv ADD COLUMN qt TEXT', 'ALTER TABLE nv ADD COLUMN mk TEXT', 'ALTER TABLE nv ADD COLUMN mk_salt TEXT', 'ALTER TABLE nv ADD COLUMN mk_doi INTEGER']; // 13/11/2026: một tài khoản – quyền quản trị (qt = {r, t, sys}), mật khẩu, bắt đổi mật khẩu lần đầu
export const MIGRATE_V8 = ['ALTER TABLE ip_vp ADD COLUMN dd TEXT']; // 22/11/2026 (1.0.4): IP văn phòng gắn tên chi nhánh / địa điểm
export const MIGRATE_V7 = ['ALTER TABLE nv ADD COLUMN cty TEXT']; // 17/11/2026: nhiều công ty dùng chung một máy chủ – mỗi nhân viên thuộc công ty nào (trang quản lý lọc theo công ty)
export const MIGRATE_V9 = [
  `CREATE TABLE IF NOT EXISTS gop_y (id INTEGER PRIMARY KEY AUTOINCREMENT, ma TEXT, ten TEXT, phone TEXT, email TEXT, loai TEXT NOT NULL, noi_dung TEXT NOT NULL, trang TEXT, thiet_bi TEXT, ip TEXT, trang_thai TEXT DEFAULT 'moi', ghi_chu TEXT, tao INTEGER NOT NULL, cap_nhat INTEGER)`,
  `CREATE INDEX IF NOT EXISTS gop_y_tao ON gop_y(tao DESC)`
];
export const MIGRATE_V10 = ['ALTER TABLE don ADD COLUMN buoi TEXT']; // 01/12/2026 (1.0.6): đơn nghỉ nửa ngày – buoi = 'S' (sáng) | 'C' (chiều)
export const MIGRATE_V11 = ['ALTER TABLE nv ADD COLUMN pin_cap_at INTEGER']; // 11/12/2026: thời điểm cấp mã PIN tạm (hết hạn sau 48h nếu chưa đổi)
export const MIGRATE_V12 = ['ALTER TABLE dk_ca ADD COLUMN cn TEXT', 'ALTER TABLE lich ADD COLUMN cn TEXT']; // 02/12/2026 (upstream 1.0.7): ca theo chi nhánh – đăng ký nhiều chi nhánh {ca: [cn]}, đã chỉ định {ca: cn}
export const MIGRATE_V13 = ['ALTER TABLE nv ADD COLUMN mcc TEXT']; // 15/12/2026: Mã chấm công (User ID trên máy chấm công vân tay/khuôn mặt ZKTeco)
export const MIGRATE_V21 = [
  'ALTER TABLE don ADD COLUMN ke_hoach TEXT',
  'CREATE TABLE IF NOT EXISTS don_cc (so TEXT NOT NULL, ma TEXT NOT NULL, PRIMARY KEY (so, ma))',
  'CREATE INDEX IF NOT EXISTS don_cc_ma ON don_cc(ma)'
];
export const MIGRATE_V22 = [
  `CREATE TABLE IF NOT EXISTS mail_batch (id TEXT PRIMARY KEY, tao INTEGER NOT NULL, nguoi_ma TEXT, nguoi_ten TEXT, loai TEXT NOT NULL, tieu_de TEXT, cty TEXT, tong INTEGER NOT NULL DEFAULT 0, ok_n INTEGER NOT NULL DEFAULT 0, err_n INTEGER NOT NULL DEFAULT 0, skip_n INTEGER NOT NULL DEFAULT 0)`,
  `CREATE INDEX IF NOT EXISTS mail_batch_tao ON mail_batch(tao DESC)`,
  `CREATE TABLE IF NOT EXISTS mail_log (id INTEGER PRIMARY KEY AUTOINCREMENT, batch_id TEXT, tao INTEGER NOT NULL, nguoi_ma TEXT, nguoi_ten TEXT, loai TEXT NOT NULL, cty TEXT, emp_id TEXT, emp_name TEXT, to_email TEXT NOT NULL, subject TEXT, has_attach INTEGER DEFAULT 0, status TEXT NOT NULL, error_msg TEXT, resend_id TEXT, delivery_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS mail_log_tao ON mail_log(tao DESC)`,
  `CREATE INDEX IF NOT EXISTS mail_log_batch ON mail_log(batch_id, id)`,
  `CREATE INDEX IF NOT EXISTS mail_log_to ON mail_log(to_email)`
];
export const MIGRATE_V23 = ['ALTER TABLE mail_log ADD COLUMN from_email TEXT'];
export const MIGRATE_V24 = [
  `CREATE TABLE IF NOT EXISTS topcv_log (id INTEGER PRIMARY KEY AUTOINCREMENT, tao INTEGER NOT NULL, event TEXT, status TEXT NOT NULL, cand_id TEXT, name TEXT, email TEXT, phone TEXT, job_id TEXT, job_title TEXT, ma TEXT, err TEXT, raw TEXT)`,
  `CREATE INDEX IF NOT EXISTS topcv_log_tao ON topcv_log(tao DESC)`
];
export const MIGRATE_V25 = ['ALTER TABLE gop_y ADD COLUMN tra_loi TEXT', 'ALTER TABLE gop_y ADD COLUMN tra_loi_luc INTEGER']; // 22/12/2026: câu trả lời gửi cho nhân viên (tách khỏi ghi_chu nội bộ)
export const MIGRATE_V26 = [
  "ALTER TABLE bao_sai ADD COLUMN trang_thai TEXT DEFAULT 'Chờ duyệt'",
  'ALTER TABLE bao_sai ADD COLUMN nguoi_duyet TEXT',
  'ALTER TABLE bao_sai ADD COLUMN duyet_ma TEXT',
  'ALTER TABLE bao_sai ADD COLUMN ngay_duyet TEXT',
  'ALTER TABLE bao_sai ADD COLUMN ly_do_tc TEXT',
  'ALTER TABLE bao_sai ADD COLUMN cap_nhat INTEGER'
];
export const MIGRATE_V27 = ['don', 'xin_muon', 'giai_trinh', 'don_khac'].map(t => 'ALTER TABLE ' + t + ' ADD COLUMN duyet_boi TEXT').concat(['don', 'xin_muon', 'giai_trinh', 'don_khac'].map(t => 'CREATE INDEX IF NOT EXISTS ' + t + '_nduyet ON ' + t + '(ngay_duyet)'));
export const MIGRATE_V28 = [
  'ALTER TABLE anh ADD COLUMN r2_key TEXT',
  'ALTER TABLE gt_anh ADD COLUMN r2_key TEXT',
  'ALTER TABLE td_ho_so ADD COLUMN r2_key TEXT',
  'ALTER TABLE vb_file ADD COLUMN r2_key TEXT',
  'ALTER TABLE kho_file ADD COLUMN r2_key TEXT',
  'ALTER TABLE td_anh ADD COLUMN r2_key TEXT'
];
export let schemaOk = false;
export async function ensureSchema(db) {
  if (schemaOk) return;
  await db.batch(SCHEMA.map(s => db.prepare(s)));
  const v = await db.prepare("SELECT v FROM cfg WHERE k = 'schema_v'").first();
  const sv = v ? Number(v.v) : 0;
  if (sv < 6) {
    for (const sql of (sv < 2 ? MIGRATE_V2 : []).concat(sv < 3 ? MIGRATE_V3 : [], sv < 4 ? MIGRATE_V4 : [], sv < 5 ? MIGRATE_V5 : [], MIGRATE_V6)) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '6') ON CONFLICT(k) DO UPDATE SET v = '6'").run();
  }
  if ((v ? Number(v.v) : 0) < 7) {
    for (const sql of MIGRATE_V7) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '7') ON CONFLICT(k) DO UPDATE SET v = '7'").run();
  }
  if ((v ? Number(v.v) : 0) < 8) {
    for (const sql of MIGRATE_V8) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '8') ON CONFLICT(k) DO UPDATE SET v = '8'").run();
  }
  if ((v ? Number(v.v) : 0) < 9) {
    for (const sql of MIGRATE_V9) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '9') ON CONFLICT(k) DO UPDATE SET v = '9'").run();
  }
  if ((v ? Number(v.v) : 0) < 10) {
    for (const sql of MIGRATE_V10) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '10') ON CONFLICT(k) DO UPDATE SET v = '10'").run();
  }
  if ((v ? Number(v.v) : 0) < 11) {
    for (const sql of MIGRATE_V11) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '11') ON CONFLICT(k) DO UPDATE SET v = '11'").run();
  }
  if ((v ? Number(v.v) : 0) < 12) {
    for (const sql of MIGRATE_V12) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '12') ON CONFLICT(k) DO UPDATE SET v = '12'").run();
  }
  if ((v ? Number(v.v) : 0) < 13) {
    for (const sql of MIGRATE_V13) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '13') ON CONFLICT(k) DO UPDATE SET v = '13'").run();
  }
  if (sv < 14) {
    for (const sql of FEED_MIGRATE_V14) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '14') ON CONFLICT(k) DO UPDATE SET v = '14'").run();
  }
  if (sv < 15) {
    for (const sql of MILESTONES_MIGRATE_V15) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '15') ON CONFLICT(k) DO UPDATE SET v = '15'").run();
  }
  if (sv < 16) {
    for (const sql of SURVEY_MIGRATE_V16) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '16') ON CONFLICT(k) DO UPDATE SET v = '16'").run();
  }
  if (sv < 17) {
    for (const sql of KUDOS_MIGRATE_V17) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '17') ON CONFLICT(k) DO UPDATE SET v = '17'").run();
  }
  if (sv < 18) {
    for (const sql of REWARDS_MIGRATE_V18) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '18') ON CONFLICT(k) DO UPDATE SET v = '18'").run();
  }
  if (sv < 19) {
    for (const sql of EVENTS_MIGRATE_V19) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '19') ON CONFLICT(k) DO UPDATE SET v = '19'").run();
  }
  if (sv < 20) {
    for (const sql of REWARDS_MIGRATE_V20) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '20') ON CONFLICT(k) DO UPDATE SET v = '20'").run();
  }
  if (sv < 21) {
    for (const sql of MIGRATE_V21) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '21') ON CONFLICT(k) DO UPDATE SET v = '21'").run();
  }
  if (sv < 22) {
    for (const sql of MIGRATE_V22) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '22') ON CONFLICT(k) DO UPDATE SET v = '22'").run();
  }
  if (sv < 23) {
    for (const sql of MIGRATE_V23) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '23') ON CONFLICT(k) DO UPDATE SET v = '23'").run();
  }
  if (sv < 24) {
    for (const sql of MIGRATE_V24) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '24') ON CONFLICT(k) DO UPDATE SET v = '24'").run();
  }
  if (sv < 25) {
    for (const sql of MIGRATE_V25) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '25') ON CONFLICT(k) DO UPDATE SET v = '25'").run();
  }
  if (sv < 26) {
    for (const sql of MIGRATE_V26) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '26') ON CONFLICT(k) DO UPDATE SET v = '26'").run();
  }
  if (sv < 27) {
    for (const sql of MIGRATE_V27) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '27') ON CONFLICT(k) DO UPDATE SET v = '27'").run();
  }
  if (sv < 28) {
    for (const sql of MIGRATE_V28) { try { await db.prepare(sql).run(); } catch (e) { if (!/duplicate column|already exists/i.test(String(e && e.message))) throw e; } }
    await db.prepare("INSERT INTO cfg (k, v) VALUES ('schema_v', '28') ON CONFLICT(k) DO UPDATE SET v = '28'").run();
  }
  schemaOk = true;
}
