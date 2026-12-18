import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';

const sharp = createRequire(import.meta.url)('sharp');
const project = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const scratch = 'C:\\Users\\Admin\\.gemini\\antigravity\\brain\\59eaecbf-f8ed-4c84-b59a-a200a95f8b15\\scratch';
const crops = path.join(scratch, 'crops');
const sources = path.join(scratch, 'shots_app');
const logo = path.join(scratch, 'alpha_logo.png');
const outDir = path.join(project, 'anh-gioi-thieu-alpha-hr', 'bo-b');
const edge = process.env.ALPHA_BO_B_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const slides = [
  {
    name: '01_Cai_app_Cham_cong.png',
    eyebrow: 'APP NHÂN VIÊN · BẮT ĐẦU NHANH',
    black: 'Cài App tiện lợi',
    orange: 'chấm công mỗi ngày',
    bullets: [
      'Đăng nhập nhanh bằng Mã nhân viên và mã PIN cá nhân.',
      'Ghim App ra màn hình chính điện thoại, dùng mượt như ứng dụng gốc.',
      'Chấm công Wi-Fi văn phòng hoặc quét QR trực tiếp ngay tại Trang chủ.',
      'Xem ngay ca làm việc hôm nay, giờ vào/ra và nhắc việc sắp tới.',
    ],
    phones: [['app_home', 'Trang chủ'], ['app_cong', 'Chấm công']],
  },
  {
    name: '02_Gui_don_Theo_doi_phep.png',
    eyebrow: 'APP NHÂN VIÊN · ĐƠN TỪ 1/4',
    black: 'Gửi 8 loại đơn',
    orange: 'theo dõi phép năm',
    bullets: [
      'Tạo nhanh đơn xin nghỉ phép (cả ngày/nửa ngày), làm việc Online.',
      'Hỗ trợ đi muộn/về sớm, quên chấm công, làm thêm giờ và đổi ca.',
      'Gửi trực tiếp đề xuất tạm ứng lương và đề xuất mua sắm trên App.',
      'Theo dõi quỹ phép năm còn lại và trạng thái duyệt theo thời gian thực.',
    ],
    phones: [['app_don', 'Đơn của tôi'], ['app_don_quick', 'Tạo đơn nhanh']],
  },
  {
    name: '03_Cong_Luong_Ho_so_Tai_san.png',
    eyebrow: 'APP NHÂN VIÊN · CÁ NHÂN 2/4',
    black: 'Minh bạch công, lương',
    orange: 'hồ sơ cá nhân',
    bullets: [
      'Tra cứu bảng công tạm tính từng ngày, giờ vào/ra và ngày công chuẩn.',
      'Nhận và xem phiếu lương bảo mật hàng tháng ngay khi kế toán phát hành.',
      'Theo dõi hợp đồng lao động, thâm niên và thiết bị/tài sản đang giữ.',
      'Truy cập Kho văn bản chung (nội quy, quy chế) và gửi góp ý/báo lỗi.',
    ],
    phones: [['app_luong', 'Phiếu lương'], ['app_toi_ts', 'Tài sản của tôi'], ['app_toi_vb', 'Kho văn bản']],
  },
  {
    name: '04_Hoc_tap_Alpha_Hub.png',
    eyebrow: 'APP NHÂN VIÊN · GẮN KẾT 3/4',
    black: 'Học tập phát triển',
    orange: 'gắn kết Alpha Hub',
    bullets: [
      'Học các khóa đào tạo nội bộ, làm bài kiểm tra và nhận chứng nhận.',
      'Theo dõi Bảng tin nội bộ, tham gia bình chọn và khảo sát nhân sự.',
      'Tra cứu Danh bạ đồng nghiệp và chúc mừng sinh nhật, thâm niên.',
      'Tặng Kudos & Alpha Coin ghi nhận đồng nghiệp để đổi quà, huy hiệu.',
    ],
    phones: [['app_hoc', 'Học tập'], ['app_kudos', 'Kudos'], ['app_feed', 'Bảng tin']],
  },
  {
    name: '05_Duyet_don_Bo_phan_cua_toi.png',
    eyebrow: 'DÀNH CHO QUẢN LÝ · 4/4',
    black: 'Duyệt đơn một chạm',
    orange: 'nắm gọn bộ phận',
    bullets: [
      'Nhận thông báo đẩy ngay khi nhân viên trong bộ phận gửi đơn mới.',
      'Duyệt hoặc từ chối đơn nghỉ, đi muộn, OT, tạm ứng ngay trên điện thoại.',
      'Xem sẵn quỹ phép năm còn lại của nhân viên ngay trên phiếu duyệt.',
      'Theo dõi nhanh tình hình đi làm, chuyên cần của phòng ban mọi lúc.',
    ],
    phones: [['app_don', 'Duyệt đơn'], ['app_toi_top', 'Bộ phận của tôi'], ['app_events', 'Thông báo']],
  },
];

const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const fileUrl = (file) => pathToFileURL(file).href;

async function phoneImage(name) {
  const ready = path.join(crops, `${name}_crop.png`);
  try {
    await fs.access(ready);
    return fileUrl(ready);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  // The remaining source screenshots have the same 1024×738 phone position as Bộ A.
  const source = path.join(sources, `${name}.png`);
  const png = await sharp(source).extract({ left: 345, top: 32, width: 334, height: 678 }).png().toBuffer();
  return `data:image/png;base64,${png.toString('base64')}`;
}

function phoneFrame(src, label) {
  return `<div class="phone"><div class="phoneLabel">${escapeHtml(label)}</div><div class="phoneBody"><div class="notch"></div><img src="${src}" alt="${escapeHtml(label)}"></div></div>`;
}

function htmlFor(slide, index, phoneSrc) {
  const mockups = slide.phones.map(([name, label], position) => phoneFrame(phoneSrc[position], label)).join('');
  return `<!doctype html><html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, initial-scale=1"><style>
    *{box-sizing:border-box}html,body{margin:0;width:1080px;height:1350px;overflow:hidden}body{font-family:Arial,"Segoe UI",sans-serif;background:#FAF7F2;color:#171E26;-webkit-font-smoothing:antialiased}
    .page{position:relative;width:1080px;height:1350px;overflow:hidden}
    header{position:absolute;top:55px;left:65px;right:65px;height:58px;display:flex;align-items:center;justify-content:space-between}
    .logo{width:210px;max-height:56px;object-fit:contain;object-position:left center}.pageNo{color:#5B6470;font-weight:700;font-size:23px;letter-spacing:2px}
    .eyebrow{position:absolute;top:137px;left:65px;color:#E8621A;font-size:17px;letter-spacing:1.7px;font-weight:800}
    h1{position:absolute;top:171px;left:65px;right:65px;margin:0;font-weight:800;font-size:51px;line-height:1.12;letter-spacing:-1.5px}
    h1 span{display:block}h1 .accent{color:#E8621A}
    .bullets{position:absolute;top:306px;left:65px;right:65px;display:grid;gap:11px}
    .bullet{min-height:57px;background:#FFF;border:1px solid #E9E2D8;border-radius:17px;display:flex;align-items:center;padding:9px 19px;box-shadow:0 2px 4px rgba(42,38,31,.025)}
    .check{width:29px;height:29px;flex:none;background:#E8621A;color:#fff;border-radius:50%;display:grid;place-items:center;font-size:19px;font-weight:800;margin-right:17px;line-height:1}
    .bulletText{font-size:18px;font-weight:600;line-height:1.22;color:#17202B}
    .mockups{position:absolute;left:65px;right:65px;top:635px;height:560px}
    .phone{position:absolute;filter:drop-shadow(0 20px 24px rgba(37,28,20,.20))}
    .phoneLabel{position:absolute;top:0;left:50%;transform:translateX(-50%);white-space:nowrap;border-radius:17px;background:#201B19;color:#FFF;padding:8px 14px;font-size:14px;font-weight:700;z-index:3}
    .phoneBody{position:absolute;top:37px;left:0;width:100%;height:calc(100% - 37px);border:7px solid #292622;border-radius:34px;background:#292622;overflow:hidden}
    .phoneBody img{display:block;width:100%;height:100%;object-fit:fill;border-radius:25px;background:#FFF}
    .notch{position:absolute;z-index:2;top:3px;left:50%;transform:translateX(-50%);width:33%;height:14px;background:#292622;border-radius:0 0 10px 10px}
    .two .phone{width:280px;height:550px}.two .phone:first-child{left:205px;top:0;z-index:1}.two .phone:last-child{left:475px;top:14px;z-index:2}
    .three .phone{width:247px;height:500px}.three .phone:first-child{left:115px;top:44px;z-index:1}.three .phone:nth-child(2){left:351px;top:0;width:260px;height:550px;z-index:3}.three .phone:last-child{left:588px;top:44px;z-index:2}
    footer{position:absolute;bottom:38px;left:65px;right:65px;border-top:1px solid #E2D9CE;padding-top:18px;display:flex;justify-content:space-between;align-items:center}
    footer .url{color:#E8621A;font-size:19px;font-weight:800}footer .brand{color:#5B6470;font-size:15px;font-weight:600}
  </style></head><body><div class="page">
    <header><img class="logo" src="${fileUrl(logo)}" alt="Alpha Books"><span class="pageNo">${String(index + 1).padStart(2, '0')} / 05</span></header>
    <div class="eyebrow">${escapeHtml(slide.eyebrow)}</div>
    <h1><span>${escapeHtml(slide.black)}</span><span class="accent">${escapeHtml(slide.orange)}</span></h1>
    <div class="bullets">${slide.bullets.map((bullet) => `<div class="bullet"><span class="check">✓</span><span class="bulletText">${escapeHtml(bullet)}</span></div>`).join('')}</div>
    <div class="mockups ${slide.phones.length === 2 ? 'two' : 'three'}">${mockups}</div>
    <footer><span class="url">https://hr.alphabooks.vn/</span><span class="brand">Hệ thống Quản lý Nhân sự Alpha Books</span></footer>
  </div></body></html>`;
}

async function main() {
  await fs.access(logo);
  await fs.mkdir(outDir, { recursive: true });
  const workDir = await fs.mkdtemp(path.join(os.tmpdir(), 'alpha-bo-b-'));
  try {
    for (const [index, slide] of slides.entries()) {
      const phoneSrc = await Promise.all(slide.phones.map(([name]) => phoneImage(name)));
      const html = path.join(workDir, `slide-${index + 1}.html`);
      const raw = path.join(workDir, `slide-${index + 1}.png`);
      await fs.writeFile(html, htmlFor(slide, index, phoneSrc), 'utf8');
      const run = spawnSync(edge, [
        '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
        '--force-device-scale-factor=1', '--window-size=1080,1350',
        `--user-data-dir=${path.join(workDir, 'edge-profile')}`, `--screenshot=${raw}`, fileUrl(html),
      ], { encoding: 'utf8', timeout: 60000 });
      if (run.error || run.status !== 0) throw new Error(`Edge failed on slide ${index + 1}: ${run.error?.message || run.stderr}`);
      const meta = await sharp(raw).metadata();
      if (meta.width < 1080 || meta.height < 1350) throw new Error(`Edge viewport too small: ${meta.width}x${meta.height}`);
      const output = path.join(outDir, slide.name);
      const image = meta.width === 1080 && meta.height === 1350 ? sharp(raw) : sharp(raw).extract({ left: 0, top: 0, width: 1080, height: 1350 });
      await image.png().toFile(output);
      console.log(`${slide.name}: 1080x1350`);
    }
  } finally {
    await fs.rm(workDir, { recursive: true, force: true });
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
