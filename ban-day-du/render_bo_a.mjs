import fs from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';

const brain = 'C:\\Users\\Admin\\.gemini\\antigravity\\brain\\59eaecbf-f8ed-4c84-b59a-a200a95f8b15';
const scratch = path.join(brain, 'scratch');
const project = 'F:\\1. Vibe Coding\\Quản lý nhân sự Alpha Books';
const sharp = createRequire(path.join(project, 'ban-day-du', 'package.json'))('sharp');
const outDir = path.join(project, 'anh-gioi-thieu-alpha-hr', 'bo-a');
const workDir = process.env.ALPHA_BO_A_WORKDIR || scratch;
const edge = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const names = [
  '01_Tong_quan_He_thong.png',
  '02_Ho_so_Hop_dong_Thu_viec.png',
  '03_Cham_cong_Nghi_phep.png',
  '04_Luong_Tam_ung_Phuc_loi.png',
  '05_Tuyen_dung_Hoi_nhap_Dao_tao.png',
  '06_Thiet_bi_Tai_san_Chi_phi.png',
  '07_Phan_tich_Nhan_su.png',
  '08_Suc_khoe_Ky_luat_Tuan_thu.png',
  '09_Van_ban_Thong_bao_Phan_quyen.png',
  '10_Alpha_Hub_Gan_ket.png',
];
const shots = [
  { web: ['web_dash'], app: 'app_home' },
  { web: ['web_hd', 'web_dgtv'] },
  { web: ['web_cc'], app: 'app_cong' },
  { web: ['web_bl', 'web_tamung'], app: 'app_luong' },
  { web: ['web_dgtv'], app: 'app_hoc' },
  { web: ['web_taisan', 'web_hcp'], app: 'app_toi_ts' },
  { web: ['web_phantich', 'web_ccld'] },
  { web: ['web_ksk', 'web_dgtv'] },
  { web: ['web_phanquyen'], app: 'app_toi_vb' },
  { web: ['web_hub_feed', 'web_hub_kudos'], app: 'app_kudos' },
];

const escapeHtml = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const fileUrl = (p) => pathToFileURL(p).href;

function parsePlan(markdown) {
  const sections = markdown.split(/(?=^## \d{2} \/ 10\s)/m).filter((x) => /^## \d{2} \/ 10\s/.test(x));
  if (sections.length !== 10) throw new Error(`Expected 10 plan sections, found ${sections.length}`);
  return sections.map((section, index) => {
    const label = section.match(/^## (\d{2}) \/ 10\s*[—–-]\s*(.+)$/m);
    const title = section.match(/^\*\*Tiêu đề:\*\*\s*\*\*(.+?)\*\*\s*[·•]\s*\*\*(.+?)\*\*/m);
    const bullets = [...section.matchAll(/^- (.+)$/gm)].map((m) => m[1]);
    if (!label || Number(label[1]) !== index + 1 || !title || bullets.length !== 4) {
      throw new Error(`Malformed content in section ${index + 1}`);
    }
    return { label: label[2].trim(), black: title[1].trim(), orange: title[2].trim(), bullets };
  });
}

function browserFrame(src, kind, label = 'Trang quản trị') {
  return `<div class="browser ${kind}"><div class="browserTop"><span class="dots"><i></i><i></i><i></i></span><span class="address">hr.alphabooks.vn</span></div><img src="${fileUrl(src)}" alt="${escapeHtml(label)}"></div>`;
}

function phoneFrame(src) {
  return `<div class="phone"><div class="phoneLabel">App nhân viên</div><div class="phoneBody"><div class="notch"></div><img src="${fileUrl(src)}" alt="App nhân viên"></div></div>`;
}

function htmlFor(slide, index, assets, logo) {
  const layout = assets.web.length > 1 ? (assets.app ? 'triple' : 'double') : 'single';
  const mockups = `<div class="mockups ${layout}">
    ${browserFrame(assets.web[0], 'primary')}
    ${assets.web[1] ? browserFrame(assets.web[1], 'secondary') : ''}
    ${assets.app ? phoneFrame(assets.app) : ''}
  </div>`;
  return `<!doctype html><html lang="vi"><head><meta charset="UTF-8"><meta name="viewport" content="width=1080, initial-scale=1"><style>
    *{box-sizing:border-box} html,body{margin:0;width:1080px;height:1350px;overflow:hidden} body{font-family:Arial,"Segoe UI",sans-serif;background:#FAF7F2;color:#171E26;-webkit-font-smoothing:antialiased}
    .page{position:relative;width:1080px;height:1350px;overflow:hidden;padding:0 65px}
    header{position:absolute;top:55px;left:65px;right:65px;height:58px;display:flex;align-items:center;justify-content:space-between}
    .logo{width:210px;max-height:56px;object-fit:contain;object-position:left center}
    .pageNo{color:#5B6470;font-weight:700;font-size:23px;letter-spacing:2px}
    .eyebrow{position:absolute;top:137px;left:65px;color:#E8621A;font-size:17px;letter-spacing:1.7px;font-weight:800}
    h1{position:absolute;top:171px;left:65px;right:65px;margin:0;font-weight:800;font-size:51px;line-height:1.12;letter-spacing:-1.5px}
    h1 span{display:block} h1 .accent{color:#E8621A}
    .bullets{position:absolute;top:306px;left:65px;right:65px;display:grid;gap:11px}
    .bullet{height:57px;background:#FFF;border:1px solid #E9E2D8;border-radius:17px;display:flex;align-items:center;padding:0 19px;box-shadow:0 2px 4px rgba(42,38,31,.025)}
    .check{width:29px;height:29px;flex:none;background:#E8621A;color:#fff;border-radius:50%;display:grid;place-items:center;font-size:19px;font-weight:800;margin-right:17px;line-height:1}
    .bulletText{font-size:18px;font-weight:600;line-height:1.22;color:#17202B}
    .mockups{position:absolute;left:65px;right:65px;top:635px;height:540px}
    .browser{position:absolute;background:white;border:1px solid #E9E2D8;border-radius:17px;overflow:hidden;box-shadow:0 22px 42px rgba(54,44,32,.15)}
    .browserTop{height:34px;background:#FCFAF7;display:flex;align-items:center;padding:0 13px;gap:14px;border-bottom:1px solid #E9E2D8}
    .dots{display:flex;gap:5px}.dots i{width:8px;height:8px;border-radius:50%;background:#F2B8A0}.dots i:nth-child(2){background:#F3CF8A}.dots i:nth-child(3){background:#B5D7AE}
    .address{height:18px;line-height:18px;border-radius:5px;background:#F2EEE8;color:#8B8278;font-size:10px;flex:1;text-align:center}
    .browser img{display:block;width:100%;height:calc(100% - 34px);object-fit:cover;object-position:top left}
    .single .primary{left:0;top:60px;width:730px;height:465px}.single:has(.phone) .primary{width:735px}
    .double .primary{left:0;top:22px;width:710px;height:450px}.double .secondary{left:390px;top:206px;width:550px;height:315px}
    .triple .primary{left:0;top:55px;width:690px;height:430px}.triple .secondary{left:360px;top:266px;width:365px;height:245px}
    .phone{position:absolute;right:0;top:6px;width:235px;height:520px;filter:drop-shadow(0 21px 25px rgba(37,28,20,.19))}
    .triple .phone{right:0;top:8px}.phoneLabel{position:absolute;top:0;left:25px;border-radius:17px;background:#201B19;color:white;padding:8px 14px;font-size:14px;font-weight:700;z-index:2}
    .phoneBody{position:absolute;top:37px;left:0;width:235px;height:483px;border:7px solid #292622;border-radius:34px;background:#292622;overflow:hidden}
    .phoneBody img{display:block;width:100%;height:100%;object-fit:fill;border-radius:25px;background:#FFF}
    .notch{position:absolute;z-index:2;top:3px;left:72px;width:77px;height:14px;background:#292622;border-radius:0 0 10px 10px}
    footer{position:absolute;bottom:38px;left:65px;right:65px;border-top:1px solid #E2D9CE;padding-top:18px;display:flex;justify-content:space-between;align-items:center}
    footer .url{color:#E8621A;font-size:19px;font-weight:800}footer .brand{color:#5B6470;font-size:15px;font-weight:600}
  </style></head><body><div class="page">
    <header><img class="logo" src="${fileUrl(logo)}"><span class="pageNo">${String(index + 1).padStart(2, '0')} / 10</span></header>
    <div class="eyebrow">${escapeHtml(slide.label)}</div>
    <h1><span>${escapeHtml(slide.black)}</span><span class="accent">${escapeHtml(slide.orange)}</span></h1>
    <div class="bullets">${slide.bullets.map((b) => `<div class="bullet"><span class="check">✓</span><span class="bulletText">${escapeHtml(b)}</span></div>`).join('')}</div>
    ${mockups}
    <footer><span class="url">https://hr.alphabooks.vn/</span><span class="brand">Hệ thống Quản lý Nhân sự Alpha Books</span></footer>
  </div></body></html>`;
}

async function main() {
  const plan = parsePlan(await fs.readFile(path.join(brain, 'bo-a-ke-hoach-noi-dung.md'), 'utf8'));
  const logo = path.join(scratch, 'alpha_logo.png');
  const crops = path.join(workDir, 'crops');
  await fs.mkdir(crops, { recursive: true });
  await fs.mkdir(outDir, { recursive: true });
  await fs.mkdir(workDir, { recursive: true });
  const profile = await fs.mkdtemp(path.join(os.tmpdir(), 'alpha-bo-a-edge-'));
  try {
    for (let i = 0; i < 10; i++) {
      const spec = shots[i];
      const assets = { web: spec.web.map((n) => path.join(scratch, 'shots_web', `${n}.png`)), app: null };
      if (spec.app) {
        const source = path.join(scratch, 'shots_app', `${spec.app}.png`);
        const crop = path.join(crops, `${spec.app}_crop.png`);
        await sharp(source).extract({ left: 345, top: 32, width: 334, height: 678 }).png().toFile(crop);
        assets.app = crop;
      }
      const html = path.join(workDir, `bo-a-slide-${String(i + 1).padStart(2, '0')}.html`);
      const raw = path.join(workDir, `bo-a-slide-${String(i + 1).padStart(2, '0')}-edge.png`);
      await fs.writeFile(html, htmlFor(plan[i], i, assets, logo), 'utf8');
      const run = spawnSync(edge, [
        '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
        '--force-device-scale-factor=1', '--window-size=1080,1350',
        `--user-data-dir=${profile}`, `--screenshot=${raw}`, fileUrl(html),
      ], { encoding: 'utf8', timeout: 60000 });
      if (run.error || run.status !== 0) throw new Error(`Edge failed on slide ${i + 1}: ${run.error?.message || run.stderr}`);
      const meta = await sharp(raw).metadata();
      let image = sharp(raw);
      if (meta.width !== 1080 || meta.height !== 1350) {
        if (meta.width < 1080 || meta.height < 1350) throw new Error(`Edge viewport too small: ${meta.width}x${meta.height}`);
        image = image.extract({ left: 0, top: 0, width: 1080, height: 1350 });
      }
      const output = path.join(outDir, names[i]);
      await image.png().toFile(output);
      const check = await sharp(output).metadata();
      if (check.width !== 1080 || check.height !== 1350) throw new Error(`Wrong output dimensions: ${output}`);
      console.log(`${names[i]}: ${check.width}x${check.height}`);
    }
  } finally {
    await fs.rm(profile, { recursive: true, force: true });
  }
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
