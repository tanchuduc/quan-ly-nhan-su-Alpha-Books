const DEF_URL = 'https://hr.alphabooks.vn/api/topcv/webhook';
let SCANNED = [];

const $ = s => document.querySelector(s);

function setStatus(msg, cls) {
  const el = $('#status');
  el.textContent = msg;
  el.className = 'st' + (cls ? ' ' + cls : '');
}

function updateSyncBtn() {
  const n = document.querySelectorAll('.cv-chk:checked').length;
  const btn = $('#btnSync');
  btn.textContent = `Đồng bộ sang Alpha Books (${n})`;
  btn.disabled = n === 0;
}

function esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
}

function renderList() {
  const box = $('#list');
  const title = $('#listTitle');
  const b10 = $('#btnTop10');
  const bAll = $('#btnAll');
  if (!SCANNED.length) {
    box.innerHTML = '';
    title.textContent = 'Không tìm thấy ứng viên nào trên trang';
    b10.style.display = 'none';
    bAll.style.display = 'none';
    updateSyncBtn();
    return;
  }
  title.textContent = `Tìm thấy ${SCANNED.length} ứng viên`;
  b10.style.display = SCANNED.length > 10 ? '' : 'none';
  bAll.style.display = '';
  box.innerHTML = SCANNED.map((c, idx) => `
    <label class="it">
      <input type="checkbox" class="cv-chk" data-i="${idx}" checked>
      <div class="it-b">
        <div class="it-n">
          <span>${esc(c.name || '(Chưa rõ tên)')}</span>
          <span class="tag ${c.cvUrl ? '' : 'no'}">${c.cvUrl ? 'Có CV' : 'Chỉ thông tin'}</span>
        </div>
        <div class="it-m">
          ${esc([c.phone, c.email, c.jobTitle || (c.jobId ? 'Mã tin ' + c.jobId : '')].filter(Boolean).join(' · ') || 'Lấy từ danh sách TopCV')}
        </div>
      </div>
    </label>
  `).join('');
  box.querySelectorAll('.cv-chk').forEach(cb => cb.addEventListener('change', updateSyncBtn));
  updateSyncBtn();
}

// Chạy trong tab tuyendung.topcv.vn để đọc danh sách ứng viên từ Vue state hoặc DOM
function scanTopcvPage(fallbackJobId) {
  const out = [];
  const seen = new Set();
  const urlMatch = location.href.match(/(?:jobs|campaigns|tin-tuyen-dung|chien-dich)[^\d]*(\d{5,9})/i) || location.href.match(/\/(\d{6,9})(?:[/?#]|$)/);
  const pageJobId = (urlMatch && urlMatch[1]) || fallbackJobId || '';
  const h1 = document.querySelector('h1, h2, .job-title, .campaign-title, [class*="title"]');
  const pageJobTitle = h1 ? h1.textContent.trim().replace(/\s+/g, ' ').slice(0, 120) : '';

  const phoneRe = /(?:0|\+84)\d{8,10}/;
  const emailRe = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;

  // Helper: tìm object ứng viên trong Vue 2/3 component props/ctx gắn trên DOM element
  function extractFromVue(el) {
    const visited = new Set();
    const roots = [el];
    let cur = el;
    for (let k = 0; k < 3 && cur; k++) {
      if (cur.__vue__) roots.push(cur.__vue__);
      if (cur.__vueParentComponent) roots.push(cur.__vueParentComponent);
      cur = cur.parentElement;
    }
    const queue = roots.slice();
    let steps = 0;
    while (queue.length && steps < 40) {
      steps++;
      const obj = queue.shift();
      if (!obj || typeof obj !== 'object' || visited.has(obj)) continue;
      visited.add(obj);
      const name = obj.candidate_name || obj.fullname || obj.full_name || obj.name;
      const email = obj.candidate_email || obj.email;
      const phone = obj.candidate_phone || obj.phone || obj.phone_number || obj.mobile;
      const cvUrl = obj.download_url || obj.cv_url || obj.file_url || obj.pdf_url;
      if (name && (email || phone || cvUrl || obj.cv_id || obj.apply_id)) {
        return {
          name: String(name).trim(),
          email: email ? String(email).trim() : '',
          phone: phone ? String(phone).replace(/[^\d+]/g, '').replace(/^\+84/, '0') : '',
          cvUrl: cvUrl ? String(cvUrl).trim() : '',
          jobId: String(obj.job_id || obj.campaign_id || pageJobId || ''),
          jobTitle: String(obj.job_title || pageJobTitle || ''),
          candId: String(obj.candidate_id || obj.cv_id || obj.apply_id || obj.id || '')
        };
      }
      for (const key of ['props', 'data', 'setupState', 'ctx', 'item', 'row', 'cv', 'candidate', 'record']) {
        if (obj[key] && typeof obj[key] === 'object') queue.push(obj[key]);
      }
    }
    return null;
  }

  const rows = Array.from(document.querySelectorAll('table tbody tr, [class*="cv-item"], [class*="candidate-item"], .ant-table-row, .el-table__row'));
  for (const row of rows) {
    if (row.querySelector('input[type="checkbox"]') && row.closest('thead')) continue;
    const vueData = extractFromVue(row);
    const txt = (row.innerText || '').trim();
    if (!vueData && (!txt || txt.length < 4)) continue;

    const pm = txt.match(phoneRe);
    const em = txt.match(emailRe);
    const links = Array.from(row.querySelectorAll('a[href]')).map(a => ({ href: a.href, text: (a.innerText || '').trim() }));
    const cvLink = links.find(l => /cv|pdf|download|xem-cv|view-cv|detail/i.test(l.href + ' ' + l.text));

    let name = (vueData && vueData.name) || '';
    if (!name) {
      const nameEl = row.querySelector('a[href*="cv"], a[href*="candidate"], .name, [class*="name"] a, [class*="name"], strong, b');
      if (nameEl) name = (nameEl.innerText || '').trim().split('\n')[0].trim();
    }
    if (!name || emailRe.test(name) || phoneRe.test(name)) {
      const lines = txt.split('\n').map(s => s.trim()).filter(s =>
        s.length >= 3 &&
        s.length <= 60 &&
        !emailRe.test(s) &&
        !phoneRe.test(s) &&
        !/^(chưa xem|đã xem|tiếp nhận|phù hợp|ứng tuyển|trạng thái|xem cv|hành động|\d{1,2}\/\d{1,2}|[A-Z]{1,3}$)/i.test(s)
      );
      name = lines[0] || '';
    }
    name = name.replace(/\s+/g, ' ').slice(0, 80);
    const phone = (vueData && vueData.phone) || (pm ? pm[0].replace(/^\+84/, '0') : '');
    const email = (vueData && vueData.email) || (em ? em[0] : '');
    if (!name && !phone && !email) continue;

    const key = [name, phone, email].join('|');
    if (seen.has(key)) continue;
    seen.add(key);

    const jobMatch = txt.match(/#(\d{6,9})/);
    const jobLines = txt.split('\n').map(s => s.trim()).filter(s => /trưởng|nhân viên|chuyên viên|quản lý|kế toán|marketing|kinh doanh|sản xuất|kỹ sư|thiết kế/i.test(s));
    out.push({
      name: name || email || phone,
      phone,
      email,
      jobId: (vueData && vueData.jobId) || (jobMatch && jobMatch[1]) || pageJobId,
      jobTitle: (vueData && vueData.jobTitle) || jobLines[0] || pageJobTitle,
      cvUrl: (vueData && vueData.cvUrl) || (cvLink ? cvLink.href : ''),
      candId: (vueData && vueData.candId) || (cvLink && (cvLink.href.match(/(\d{6,12})/) || [])[1]) || ''
    });
  }
  return out;
}

async function fetchPdfBase64InTab(tabId, cvUrl) {
  if (!cvUrl) return null;
  try {
    const res = await chrome.scripting.executeScript({
      target: { tabId },
      func: async (url) => {
        try {
          const r = await fetch(url, { credentials: 'include' });
          if (!r.ok) return null;
          const ct = r.headers.get('content-type') || '';
          if (!/pdf|image|octet-stream/i.test(ct)) return null;
          const buf = await r.arrayBuffer();
          if (!buf.byteLength || buf.byteLength > 5 * 1024 * 1024) return null;
          const u8 = new Uint8Array(buf);
          let bin = '';
          for (let i = 0; i < u8.length; i += 0x8000) {
            bin += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
          }
          return btoa(bin);
        } catch (e) { return null; }
      },
      args: [cvUrl]
    });
    return res && res[0] ? res[0].result : null;
  } catch (e) {
    return null;
  }
}

async function doScan() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.url || !tab.url.includes('topcv.vn')) {
      setStatus('Hãy mở tab tuyendung.topcv.vn trước rồi bấm Quét CV.', 'err');
      return;
    }
    setStatus('Đang quét danh sách CV trên trang TopCV…');
    const fallbackJobId = $('#cfgJobId').value.trim();
    const res = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: scanTopcvPage,
      args: [fallbackJobId]
    });
    SCANNED = (res && res[0] && Array.isArray(res[0].result)) ? res[0].result : [];
    renderList();
    setStatus(
      SCANNED.length
        ? `Đã quét xong ${SCANNED.length} ứng viên. Bấm "Đồng bộ sang Alpha Books" để đẩy về hệ thống.`
        : 'Chưa thấy ứng viên nào trên trang này (hãy mở trang Quản lý CV có danh sách ứng viên).',
      SCANNED.length ? 'ok' : 'err'
    );
  } catch (e) {
    setStatus('Không quét được trang này: ' + (e && e.message ? e.message : e), 'err');
  }
}

async function doSync() {
  const url = ($('#cfgUrl').value || '').trim() || DEF_URL;
  const key = ($('#cfgKey').value || '').trim();
  if (!key) {
    $('#cfgBox').open = true;
    setStatus('Vui lòng nhập API Key trong phần Cài đặt kết nối.', 'err');
    return;
  }
  const chks = Array.from(document.querySelectorAll('.cv-chk:checked'));
  const items = chks.map(cb => SCANNED[+cb.getAttribute('data-i')]).filter(Boolean);
  if (!items.length) return;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  $('#btnSync').disabled = true;
  $('#btnScan').disabled = true;
  let ok = 0, err = 0;

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    setStatus(`Đang đồng bộ ${i + 1}/${items.length}: ${it.name}…`);
    let cvB64 = null;
    if (it.cvUrl && tab) {
      cvB64 = await fetchPdfBase64InTab(tab.id, it.cvUrl);
    }
    const payload = {
      event: 'extension.sync',
      candidate_id: it.candId || '',
      candidate_name: it.name,
      candidate_phone: it.phone,
      candidate_email: it.email,
      job_id: it.jobId || $('#cfgJobId').value.trim(),
      job_title: it.jobTitle,
      cv_url: it.cvUrl,
      cv_base64: cvB64 || ''
    };
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-api-key': key },
        body: JSON.stringify(payload)
      });
      const j = await r.json().catch(() => ({}));
      if (r.ok && j.ok) ok++; else err++;
    } catch (e) {
      err++;
    }
  }
  $('#btnSync').disabled = false;
  $('#btnScan').disabled = false;
  setStatus(`Hoàn tất: đã gửi ${ok}/${items.length} CV sang Alpha Books${err ? ` (${err} lỗi)` : ''}.`, err ? 'err' : 'ok');
}

async function saveCfg() {
  const data = {
    cfgUrl: ($('#cfgUrl').value || '').trim() || DEF_URL,
    cfgKey: ($('#cfgKey').value || '').trim(),
    cfgJobId: ($('#cfgJobId').value || '').trim()
  };
  try { localStorage.setItem('ab_tcv_cfg', JSON.stringify(data)); } catch (e) { }
  if (chrome && chrome.storage && chrome.storage.local) {
    await chrome.storage.local.set(data);
  }
  return data;
}

async function loadCfg() {
  let ls = {};
  try { ls = JSON.parse(localStorage.getItem('ab_tcv_cfg') || '{}') || {}; } catch (e) { ls = {}; }
  let cs = {};
  if (chrome && chrome.storage && chrome.storage.local) {
    cs = await chrome.storage.local.get(['cfgUrl', 'cfgKey', 'cfgJobId']);
  }
  return {
    cfgUrl: cs.cfgUrl || ls.cfgUrl || DEF_URL,
    cfgKey: cs.cfgKey || ls.cfgKey || '',
    cfgJobId: cs.cfgJobId || ls.cfgJobId || ''
  };
}

document.addEventListener('DOMContentLoaded', async () => {
  const saved = await loadCfg();
  $('#cfgUrl').value = saved.cfgUrl;
  $('#cfgKey').value = saved.cfgKey;
  $('#cfgJobId').value = saved.cfgJobId;
  if (!saved.cfgKey) $('#cfgBox').open = true;

  $('#btnSaveCfg').addEventListener('click', async () => {
    await saveCfg();
    $('#cfgBox').open = false;
    setStatus('Đã lưu cài đặt kết nối.', 'ok');
  });

  $('#btnScan').addEventListener('click', doScan);
  $('#btnSync').addEventListener('click', doSync);
  $('#btnTop10').addEventListener('click', () => {
    document.querySelectorAll('.cv-chk').forEach((cb, idx) => { cb.checked = idx < 10; });
    updateSyncBtn();
  });
  $('#btnAll').addEventListener('click', () => {
    const all = Array.from(document.querySelectorAll('.cv-chk'));
    const allOn = all.every(cb => cb.checked);
    all.forEach(cb => { cb.checked = !allOn; });
    updateSyncBtn();
  });

  // Tự động quét ngay khi mở popup trên TopCV
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (tab && tab.url && tab.url.includes('topcv.vn') && saved.cfgKey) {
    doScan();
  }
});
