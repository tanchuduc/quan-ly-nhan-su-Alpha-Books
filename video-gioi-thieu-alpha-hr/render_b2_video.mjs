import fs from 'node:fs';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const SKILL_ROOT = 'F:/1. Vibe Coding/Video-AI/.agents/skills/directing-stickman-videos';
const require = createRequire(path.join(SKILL_ROOT, 'package.json'));
const { createCanvas, loadImage, GlobalFonts } = require('@napi-rs/canvas');

const kit = await import('file:///' + path.join(SKILL_ROOT, 'scripts/b-code-motion-kit.mjs').replace(/\\/g, '/'));
const {
  clamp, lerp, seg, kf,
  createWarmPaperGrain, drawB2CaptionPill,
  handArrow, drawCheckmark, drawStar, drawComicImpact, drawB2Stickman,
} = kit;

// Register Vietnamese-safe fonts
GlobalFonts.registerFromPath(path.join(SKILL_ROOT, 'assets/fonts/NotoSans.ttf'), 'Noto Sans');
GlobalFonts.registerFromPath(path.join(SKILL_ROOT, 'assets/fonts/Nunito.ttf'), 'NunitoVN');

const W = 1280;
const H = 720;
const FPS = 30;

const PROJECT_DIR = 'F:/1. Vibe Coding/Quản lý nhân sự Alpha Books/video-gioi-thieu-alpha-hr';
const BO_A_DIR = 'F:/1. Vibe Coding/Quản lý nhân sự Alpha Books/anh-gioi-thieu-alpha-hr/bo-a';
const BO_B_DIR = 'F:/1. Vibe Coding/Quản lý nhân sự Alpha Books/anh-gioi-thieu-alpha-hr/bo-b';
const LOGO_PATH = 'C:/Users/Admin/.gemini/antigravity/brain/59eaecbf-f8ed-4c84-b59a-a200a95f8b15/scratch/alpha_logo.png';

const isPreview = process.argv.includes('--preview');
const timings = JSON.parse(fs.readFileSync(path.join(PROJECT_DIR, 'audio/timings.json'), 'utf8'));
const shots = timings.shots;

// Map each of the 12 shots to its visual plan + real Bộ A/B images
const SCENE_META = [
  {
    tag: 'VẤN ĐỀ THƯỜNG GẶP',
    title: 'Quản trị rời rạc?',
    accent: '#C0392B',
    imgs: [],
    mode: 'chaos',
  },
  {
    tag: 'TỔNG QUAN HỆ THỐNG',
    title: 'Một nền tảng tập trung',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '01_Tong_quan_He_thong.png')],
    mode: 'single_right',
  },
  {
    tag: 'HỒ SƠ & HỢP ĐỒNG',
    title: 'Số hóa & nhắc hạn tự động',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '02_Ho_so_Hop_dong_Thu_viec.png')],
    mode: 'single_right',
  },
  {
    tag: 'CHẤM CÔNG ĐA ĐIỂM',
    title: 'Vân tay, Wi-Fi & Quét QR',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '03_Cham_cong_Nghi_phep.png'), path.join(BO_B_DIR, '01_Cai_app_Cham_cong.png')],
    mode: 'dual_right',
  },
  {
    tag: 'APP NHÂN VIÊN',
    title: '8 loại đơn & Duyệt 1 chạm',
    accent: '#E8621A',
    imgs: [path.join(BO_B_DIR, '02_Gui_don_Theo_doi_phep.png'), path.join(BO_B_DIR, '05_Duyet_don_Bo_phan_cua_toi.png')],
    mode: 'dual_right',
  },
  {
    tag: 'LƯƠNG & PHÚC LỢI',
    title: 'Tự động từ Công sang Lương',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '04_Luong_Tam_ung_Phuc_loi.png'), path.join(BO_B_DIR, '03_Cong_Luong_Ho_so_Tai_san.png')],
    mode: 'dual_right',
  },
  {
    tag: 'TUYỂN DỤNG & ĐÀO TẠO',
    title: 'Hội nhập & Phát triển đội ngũ',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '05_Tuyen_dung_Hoi_nhap_Dao_tao.png')],
    mode: 'single_right',
  },
  {
    tag: 'TÀI SẢN & CHI PHÍ',
    title: 'Minh bạch bàn giao & ngân sách',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '06_Thiet_bi_Tai_san_Chi_phi.png')],
    mode: 'single_right',
  },
  {
    tag: 'PHÂN TÍCH & TUÂN THỦ',
    title: 'Biểu đồ nhân sự & Pháp lý',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '07_Phan_tich_Nhan_su.png'), path.join(BO_A_DIR, '08_Suc_khoe_Ky_luat_Tuan_thu.png')],
    mode: 'dual_right',
  },
  {
    tag: 'ALPHA HUB',
    title: 'Văn hóa, Kudos & Gắn kết',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '10_Alpha_Hub_Gan_ket.png'), path.join(BO_B_DIR, '04_Hoc_tap_Alpha_Hub.png')],
    mode: 'highfive',
  },
  {
    tag: 'BẢO MẬT & SOP',
    title: 'Phân quyền chặt, báo cáo chuẩn',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '09_Van_ban_Thong_bao_Phan_quyen.png')],
    mode: 'single_right',
  },
  {
    tag: 'ALPHA BOOKS HRM',
    title: 'hr.alphabooks.vn',
    accent: '#E8621A',
    imgs: [path.join(BO_A_DIR, '01_Tong_quan_He_thong.png')],
    mode: 'cta',
  },
];

// Preload all images
const imgCache = new Map();
async function getImg(p) {
  if (!imgCache.has(p)) imgCache.set(p, await loadImage(p));
  return imgCache.get(p);
}

const logoImg = await getImg(LOGO_PATH);
for (const m of SCENE_META) {
  for (const p of m.imgs) await getImg(p);
}

// Pre-render clean warm paper background (#F4EFE4) with subtle organic grain
const paperCanvas = createCanvas(W, H);
{
  const pctx = paperCanvas.getContext('2d');
  pctx.fillStyle = '#F4EFE4';
  pctx.fillRect(0, 0, W, H);
  // Subtle warm paper speckles (deterministic)
  let seed = 2026;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  for (let i = 0; i < 2400; i++) {
    const x = rnd() * W, y = rnd() * H;
    pctx.fillStyle = rnd() > 0.5 ? 'rgba(130, 108, 82, 0.045)' : 'rgba(255, 255, 255, 0.14)';
    pctx.fillRect(x, y, 2, 2);
  }
}

function drawVNCaptionPill(ctx, text, cx = W / 2, cy = 664) {
  if (!text) return;
  ctx.save();
  ctx.font = '600 26px "Noto Sans"';
  const tw = ctx.measureText(text).width;
  const pw = Math.min(W - 80, tw + 44);
  const ph = 48;
  ctx.shadowColor = 'rgba(35, 28, 20, 0.12)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 4;
  ctx.fillStyle = '#FFFDF8';
  ctx.beginPath();
  ctx.roundRect(cx - pw / 2, cy - ph / 2, pw, ph, 24);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#DFD5C5';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.fillStyle = '#231F1D';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy + 1);
  ctx.restore();
}

// Helper: rounded card with shadow & crisp photo
function drawCardImage(ctx, img, x, y, w, h, alpha = 1, angle = 0) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(35, 28, 20, 0.16)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFFFF';
  const r = 16;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, r);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = '#DDD3C5';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.roundRect(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, r - 4);
  ctx.clip();
  ctx.drawImage(img, -w / 2 + 5, -h / 2 + 5, w - 10, h - 10);
  ctx.restore();
}

// Helper: semantic 1-line Vietnamese caption matching current time
function getActiveCaption(shot, globalT) {
  const words = shot.words || [];
  if (!words.length) return shot.caption;
  // Split shot.text into semantic chunks of ~8-10 words using real WordBoundary timestamps
  const maxWords = 9;
  const chunks = [];
  for (let i = 0; i < words.length; i += maxWords) {
    const slice = words.slice(i, i + maxWords);
    chunks.push({
      start: slice[0].start,
      end: words[Math.min(words.length - 1, i + maxWords)]?.start ?? shot.end,
      text: slice.map(w => w.word).join(' '),
    });
  }
  const active = chunks.find(c => globalT >= c.start && globalT < c.end) || chunks[chunks.length - 1];
  return active?.text || shot.caption;
}

// Build sound mix (narration + subtle procedural SFX + warm ambient bed)
function buildAudioMix(targetDur, outWav) {
  const sfxInputs = [];
  const filterParts = ['[0:a]aresample=48000,volume=1.0[voice]'];
  let idx = 1;
  // Soft chime/pop at each shot transition inside targetDur
  for (let i = 0; i < shots.length; i++) {
    const st = shots[i].start;
    if (st >= targetDur - 0.3) break;
    const freq = i === 0 ? 520 : (i === shots.length - 1 ? 780 : 640);
    sfxInputs.push(`-f`, `lavfi`, `-t`, `0.12`, `-i`, `sine=frequency=${freq}:sample_rate=48000`);
    const ms = Math.round(st * 1000);
    filterParts.push(`[${idx}:a]afade=t=in:st=0:d=0.01,afade=t=out:st=0.03:d=0.09,volume=0.055,adelay=${ms}|${ms}[s${idx}]`);
    idx++;
  }
  // Gentle warm chord pad
  sfxInputs.push(`-f`, `lavfi`, `-t`, `${targetDur.toFixed(2)}`, `-i`, `sine=frequency=220:sample_rate=48000`);
  filterParts.push(`[${idx}:a]lowpass=f=450,volume=0.022,afade=t=in:st=0:d=0.6,afade=t=out:st=${Math.max(0, targetDur - 1.2).toFixed(2)}:d=1.2[pad]`);
  const mixInputs = ['[voice]', ...Array.from({ length: idx - 1 }, (_, k) => `[s${k + 1}]`), '[pad]'].join('');
  filterParts.push(`${mixInputs}amix=inputs=${idx + 1}:duration=first:normalize=0,alimiter=limit=0.95[out]`);

  execFileSync('ffmpeg', [
    '-v', 'error', '-y',
    '-t', targetDur.toFixed(3),
    '-i', path.join(PROJECT_DIR, 'audio/narration.wav'),
    ...sfxInputs,
    '-filter_complex', filterParts.join(';'),
    '-map', '[out]',
    '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le',
    outWav,
  ]);
}

const targetDuration = isPreview ? Math.min(22.5, shots[1].end) : timings.duration;
const totalFrames = Math.ceil(targetDuration * FPS);
const outDir = path.join(PROJECT_DIR, 'output');
fs.mkdirSync(outDir, { recursive: true });

const mixedWav = path.join(outDir, isPreview ? 'preview_mix.wav' : 'full_mix.wav');
buildAudioMix(targetDuration, mixedWav);

const outMp4 = path.join(outDir, isPreview ? 'alpha_books_hrm_preview_22s.mp4' : 'alpha_books_hrm_full_b2.mp4');

// Spawn FFmpeg with NVIDIA GPU h264_nvenc
const ff = spawn('ffmpeg', [
  '-v', 'error', '-y',
  '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
  '-i', mixedWav,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-threads', '0', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k', '-shortest',
  outMp4,
], { stdio: ['pipe', 'inherit', 'inherit'] });

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');

console.log(`Rendering ${isPreview ? 'PREVIEW (22s)' : 'FULL VIDEO'} (${totalFrames} frames) via NVIDIA h264_nvenc...`);
const tStart = Date.now();

for (let f = 0; f < totalFrames; f++) {
  const t = f / FPS;
  const sIdx = Math.max(0, shots.findIndex(s => t >= s.start && t < s.end));
  const shot = shots[sIdx] || shots[shots.length - 1];
  const meta = SCENE_META[sIdx] || SCENE_META[0];
  const localT = t - shot.start;
  const shotDur = Math.max(0.5, shot.end - shot.start);

  // 1. Warm paper background
  ctx.drawImage(paperCanvas, 0, 0);

  // Soft warm accent wash on right
  const grad = ctx.createRadialGradient(920, 320, 40, 920, 320, 540);
  grad.addColorStop(0, 'rgba(232, 98, 26, 0.07)');
  grad.addColorStop(1, 'rgba(232, 98, 26, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Subtle Alpha Books logo top-right (multiply blends cream box into paper)
  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.globalAlpha = 0.92;
  ctx.drawImage(logoImg, W - 210, 22, 165, 45);
  ctx.restore();

  // 2. Top-left heading block
  const headIn = seg(localT, 0, 0.45);
  ctx.save();
  ctx.globalAlpha = headIn;
  ctx.fillStyle = meta.accent;
  ctx.font = '700 17px "Noto Sans"';
  ctx.fillText(meta.tag, 56, 58);

  ctx.fillStyle = '#231F1D';
  ctx.font = '800 38px NunitoVN';
  ctx.fillText(meta.title, 56, 102);

  // Hand-drawn underline under title
  const ulP = seg(localT, 0.15, 0.65);
  ctx.strokeStyle = meta.accent;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(56, 114);
  ctx.lineTo(56 + 260 * ulP, 112);
  ctx.stroke();
  ctx.restore();

  // 3. Main scene choreography (Stickman + Real Screenshots)
  const enter = seg(localT, 0.1, 0.65);
  const bob = Math.sin(localT * 3.2) * 3;
  const blink = (Math.floor(t * 1.1) % 5 === 0) && ((t % 0.9) < 0.12);

  if (meta.mode === 'chaos') {
    // Scene 1: Stressed stickman surrounded by floating Excel/paper slips + red X
    const papers = [
      { x: 560, y: 200, txt: 'Công.xlsx', rot: -0.14 },
      { x: 780, y: 175, txt: 'Lương_v3.xlsx', rot: 0.11 },
      { x: 640, y: 340, txt: 'Đơn nhóm chat', rot: 0.08 },
      { x: 920, y: 295, txt: 'Hợp đồng giấy', rot: -0.1 },
    ];
    for (let i = 0; i < papers.length; i++) {
      const p = papers[i];
      const pIn = seg(localT, 0.2 + i * 0.6, 0.6 + i * 0.6);
      const floatY = Math.sin(localT * 2.4 + i) * 7;
      ctx.save();
      ctx.globalAlpha = pIn;
      ctx.translate(p.x, p.y + floatY);
      ctx.rotate(p.rot);
      ctx.fillStyle = '#FFFDF8';
      ctx.strokeStyle = '#2B2622';
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.roundRect(-85, -34, 170, 68, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#2B2622';
      ctx.font = '700 18px "Noto Sans"';
      ctx.textAlign = 'center';
      ctx.fillText(p.txt, 0, 6);
      ctx.restore();
    }
    // Red cross after "Đã đến lúc"
    const crossP = seg(localT, 6.2, 7.0);
    if (crossP > 0) {
      drawComicImpact(ctx, 760, 290, crossP, 115, '#E8621A');
      ctx.save();
      ctx.strokeStyle = '#C0392B';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(540, 160); ctx.lineTo(540 + 440 * crossP, 160 + 250 * crossP);
      ctx.moveTo(980, 160); ctx.lineTo(980 - 440 * crossP, 160 + 250 * crossP);
      ctx.stroke();
      ctx.restore();
    }
    const isRelief = localT > 6.5;
    drawB2Stickman(ctx, {
      x: 270, footY: 575, scale: 1.38,
      gaze: 1, smile: isRelief, frown: !isRelief, blink,
      tiltHead: isRelief ? 0.04 : -0.08 + Math.sin(localT * 6) * 0.03,
      leftElbow: isRelief ? [-35, -135] : [-38, -170],
      leftHand: isRelief ? [-55, -175] : [-24, -205],
      rightElbow: isRelief ? [35, -135] : [38, -170],
      rightHand: isRelief ? [55, -175] : [24, -205],
    });
  } else if (meta.mode === 'single_right') {
    const img = await getImg(meta.imgs[0]);
    const cardW = 395, cardH = 493;
    const cardX = lerp(740, 680, enter);
    drawCardImage(ctx, img, cardX, 115 + bob * 0.4, cardW, cardH, enter, 0.01);

    const arrowP = seg(localT, 0.5, 1.1);
    handArrow(ctx, 410, 340, 520, 275, 650, 310, arrowP, '#E8621A', 3.2);
    drawCheckmark(ctx, 1110, 145, 34, seg(localT, 1.2, 1.7), '#2E7D57');

    drawB2Stickman(ctx, {
      x: 255, footY: 575, scale: 1.38,
      gaze: 1, smile: true, blink,
      walkPhase: localT * 3, walkAmp: localT < 0.7 ? 0.4 : 0,
      leftElbow: [-26, -112], leftHand: [-36, -80],
      rightElbow: [45, -148], rightHand: [95, -162 + bob],
    });
  } else if (meta.mode === 'dual_right') {
    const img1 = await getImg(meta.imgs[0]);
    const img2 = await getImg(meta.imgs[1]);
    const p1 = seg(localT, 0.1, 0.65);
    const p2 = seg(localT, 0.7, 1.35);
    drawCardImage(ctx, img1, lerp(580, 525, p1), 125 + bob * 0.3, 330, 412, p1, -0.025);
    drawCardImage(ctx, img2, lerp(920, 865, p2), 145 - bob * 0.3, 330, 412, p2, 0.025);
    handArrow(ctx, 375, 345, 445, 290, 510, 315, seg(localT, 0.4, 1.0), '#E8621A', 3);

    drawB2Stickman(ctx, {
      x: 225, footY: 575, scale: 1.34,
      gaze: 1, smile: true, blink,
      leftElbow: [-24, -112], leftHand: [-34, -82],
      rightElbow: [42, -145], rightHand: [88, -155 + bob],
    });
  } else if (meta.mode === 'highfive') {
    const img1 = await getImg(meta.imgs[0]);
    const img2 = await getImg(meta.imgs[1]);
    drawCardImage(ctx, img1, 560, 118, 315, 394, enter, -0.02);
    drawCardImage(ctx, img2, 895, 138, 315, 394, seg(localT, 0.5, 1.1), 0.025);
    // Two stickmen high-fiving on the left!
    const hf = Math.sin(localT * 3.5) * 6;
    drawB2Stickman(ctx, {
      x: 165, footY: 575, scale: 1.25, gaze: 1, smile: true, blink,
      leftElbow: [-22, -110], leftHand: [-32, -82],
      rightElbow: [40, -165], rightHand: [68, -210 + hf],
    });
    drawB2Stickman(ctx, {
      x: 345, footY: 575, scale: 1.25, gaze: -1, smile: true, blink,
      leftElbow: [-40, -165], leftHand: [-68, -210 + hf],
      rightElbow: [22, -110], rightHand: [32, -82],
    });
    drawStar(ctx, 255, 290 + hf, 18, 8, '#E8621A');
  } else if (meta.mode === 'cta') {
    const img = await getImg(meta.imgs[0]);
    drawCardImage(ctx, img, 690, 115 + bob * 0.3, 385, 480, enter, 0.015);
    drawCheckmark(ctx, 560, 260, 42, seg(localT, 0.3, 0.8), '#2E7D57');
    drawStar(ctx, 610, 180, 16, 7, '#E8621A');
    drawB2Stickman(ctx, {
      x: 270, footY: 575, scale: 1.4, gaze: 1, smile: true, blink,
      leftElbow: [-26, -115], leftHand: [-38, -82],
      rightElbow: [44, -155], rightHand: [84, -188 + bob],
    });
  }

  // 4. Semantic B2 caption pill at bottom (safe zone y=664)
  const capText = getActiveCaption(shot, t);
  drawVNCaptionPill(ctx, capText, W / 2, 664);

  // Write raw RGBA frame to ffmpeg
  const buf = Buffer.from(canvas.data());
  if (!ff.stdin.write(buf)) {
    await new Promise(resolve => ff.stdin.once('drain', resolve));
  }
}

ff.stdin.end();
await new Promise((resolve, reject) => {
  ff.on('close', code => code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}`)));
});

const elapsed = ((Date.now() - tStart) / 1000).toFixed(1);
console.log(JSON.stringify({ ok: true, output: outMp4, frames: totalFrames, duration: targetDuration, elapsedSec: elapsed }));
