
'use strict';
window.__APP_BOOT_STARTED = true;
var $ = function (s, r) { return (r || document).querySelector(s); };
var app = $('#app');
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function pwField(h, st) {
  return '<div class="pw-wrap"' + (st ? ' style="' + st + '"' : '') + '>' + h +
    '<button type="button" class="pw-eye" data-pw-tog aria-label="Hiện mật khẩu" aria-pressed="false" title="Hiện mật khẩu">' + ni('eye', 18) + '</button></div>';
}
document.addEventListener('click', function (e) {
  var b = e.target && e.target.closest && e.target.closest('[data-pw-tog]');
  if (!b) return;
  var w = b.closest('.pw-wrap'), inp = w && w.querySelector('input');
  if (!inp) return;
  var show = inp.type === 'password';
  inp.type = show ? 'text' : 'password';
  b.setAttribute('aria-pressed', show ? 'true' : 'false');
  b.setAttribute('aria-label', show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu');
  b.title = show ? 'Ẩn mật khẩu' : 'Hiện mật khẩu';
  b.innerHTML = ni(show ? 'eyeo' : 'eye', 18);
});
function pad(n) { return String(n).padStart(2, '0'); }
var VN = 7 * 3600e3;
function vp(t) { var d = new Date(t + VN); return { d: pad(d.getUTCDate()), m: pad(d.getUTCMonth() + 1), y: d.getUTCFullYear(), h: pad(d.getUTCHours()), mi: pad(d.getUTCMinutes()), s: pad(d.getUTCSeconds()), wd: d.getUTCDay() }; }
function fDate(t) { var q = vp(t); return q.d + '/' + q.m + '/' + q.y; }
function fTime(t) { var q = vp(t); return q.h + ':' + q.mi; }
function fTimeS(t) { var q = vp(t); return q.h + ':' + q.mi + ':' + q.s; }
var THU = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];
var CACH = { wifi: 'Wi-Fi', qr: 'QR', tay: 'Nhập tay', gt: 'Giải trình đã duyệt', may: 'Máy chấm công' };
function api(path, body, timeoutMs) {
  var ms = timeoutMs || (body === undefined ? 15000 : 25000);
  var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  var tid = ctrl ? setTimeout(function () { try { ctrl.abort(); } catch (e) { } }, ms) : null;
  var o = body === undefined
    ? { credentials: 'same-origin' }
    : { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
  if (ctrl) o.signal = ctrl.signal;
  return fetch(path, o).then(function (r) {
    if (tid) clearTimeout(tid);
    return r.json().catch(function () { return { ok: false, loi: 'Máy chủ trả lời không đúng (mã ' + r.status + ').' }; }).then(function (j) { j._status = r.status; return j; });
  }).catch(function (err) {
    if (tid) clearTimeout(tid);
    var isTimeout = err && err.name === 'AbortError';
    return { ok: false, loi: isTimeout ? 'Kết nối máy chủ quá lâu. Vui lòng kiểm tra Wi-Fi/mạng rồi bấm Thử lại.' : 'Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại.', _status: 0, _timeout: !!isTimeout };
  });
}
function hdr(sub, right) {
  var br = window.QTT_BR || {};
  return '<div class="top"><img src="' + esc(br.logo || '/icon.svg') + '" alt="Alpha Books"><div><div class="t1">' + esc(br.name || 'Alpha Books') + '</div><div class="t2">' + esc(sub || 'Better Knowledge, Better Success') + '</div></div><div class="sp"></div>' + (right || '') + '</div>';
}
function foot() { var br = window.QTT_BR || {}; return '<p class="faint small" style="text-align:center;margin-top:18px">' + (br.name ? esc(br.name) + ' · ' : '') + 'Tác giả: TanCD</p>'; }
/* ===== BẢN THỬ: thanh đầu trang + khung hướng dẫn từng bước ===== */
var DEMO = false, HRM = '/phan-mem'; // 08/11: Phần mềm quản lý nhân sự toàn diện bản xem trước chạy cùng máy chủ thử
function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
function demoBar(cur) {
  if (!DEMO) return '';
  var L = [['ql', '/quan-ly', '1. Trang quản lý'], ['nv', '/', '2. Trang nhân viên'], ['tram', '/tram', 'Mã QR (dự phòng)'], ['hr', HRM, 'Phần mềm nhân sự']]; // 08/11 anh: thiết lập ở Trang quản lý trước
  return '<div class="demo"><b>BẢN THỬ</b><span>dữ liệu mẫu hư cấu, dùng chung cho mọi người</span><span class="sp"></span>' + L.map(function (x) { return '<a href="' + x[1] + '"' + (x[0] === cur ? ' class="on"' : '') + '>' + x[2] + '</a>'; }).join('') + '</div>';
}
function guide(key, title, desc, steps) {
  if (!DEMO) return '';
  var min = ls('gd-' + key) === 'min';
  return '<div class="card gd' + (min ? ' min' : '') + '" id="gd-' + key + '"><div class="gh"><h3>' + title + '</h3><button class="btn sm" data-gd="' + key + '">' + (min ? 'Xem hướng dẫn' : 'Thu gọn') + '</button></div>' +
    '<p class="ds">' + desc + '</p><ol>' + steps.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol></div>';
}
function guideBind() {
  app.querySelectorAll('[data-gd]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-gd'), c = $('#gd-' + k), m = !c.classList.contains('min'); c.classList.toggle('min', m); b.textContent = m ? 'Xem hướng dẫn' : 'Thu gọn'; ls('gd-' + k, m ? 'min' : 'max'); }; });
}
var BC = { ym: '' };
var KH = { 'X': 'Đi làm', 'X/2': 'Nửa ngày', 'P': 'Phép năm', 'L': 'Lễ, tết', 'CT': 'Công tác', 'TB': 'Team building', 'TS': 'Thai sản', 'Ô': 'Ốm', 'KP': 'Nghỉ không phép', 'KL': 'Không lương', '?': 'Thiếu giờ chấm', '…': 'Đang trong ca' };
function calHtml(c) {
  var d = c.du_lieu || {}, ng = d.ngay || {}, y = +c.ym.slice(0, 4), m = +c.ym.slice(5, 7), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), w0 = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, cells = '', used = {};
  for (var i = 0; i < w0; i++) cells += '<span></span>';
  for (var k = 1; k <= n; k++) { var dd = (k < 10 ? '0' : '') + k, v = ng[dd] || '', wd = (w0 + k - 1) % 7; if (v) used[v] = 1; cells += '<span class="cd' + (wd > 4 ? ' we' : '') + (/^\?|KP|KL/.test(v) ? ' bad' : v === '…' ? ' now' : v && v !== 'X' ? ' oth' : '') + '"><i>' + k + '</i><b>' + esc(v) + '</b></span>'; }
  var st = d.tam ? '<span class="pill inf">Tạm tính – cập nhật ' + fTime(c.chot) + ' ' + fDate(c.chot) + '</span>' : c.xn === 1 ? '<span class="pill ok">Đã chốt · đã xác nhận</span>' : c.xn === 2 ? '<span class="pill no">Đã báo sai – chờ kế toán</span>' : '<span class="pill no">Đã chốt · chờ anh/chị xác nhận</span>';
  return '<div style="margin:8px 0">' + st + '</div><div class="kv"><div><span>Ngày công</span><b>' + (d.cong != null ? d.cong : '–') + '</b></div><div><span>Nghỉ phép, lễ</span><b>' + ((d.phep || 0) + (d.le || 0)) + '</b></div><div><span>Hưởng lương</span><b>' + (d.huong != null ? d.huong : '–') + '</b></div><div><span>Tăng ca</span><b>' + (d.tc || 0) + 'h</b></div></div>' +
    '<div class="cal"><span class="h">T2</span><span class="h">T3</span><span class="h">T4</span><span class="h">T5</span><span class="h">T6</span><span class="h">T7</span><span class="h">CN</span>' + cells + '</div>' +
    '<p class="hint">' + Object.keys(used).map(function (k) { return '<b>' + esc(k) + '</b> ' + (KH[k] || k); }).join(' · ') + '. Ô trống: ngày nghỉ hằng tuần' + (d.tam ? ' hoặc chưa tới' : '') + '.</p>';
}
function isMobile() { return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent); }
function money(n) { return (+n || 0).toLocaleString('vi-VN'); }
/* 0.4.1: phiếu lương (bảng kê trả lương – BLLĐ 2019 Điều 95.3) gửi từ Phần mềm quản lý nhân sự toàn diện; hỏi lại từng dòng */
function slipHtml(ph, pi) {
  var d = ph.du_lieu || {}, hoi = ph.hoi || [], G = { tn: 'I. Thu nhập', bh: 'II. Bảo hiểm bắt buộc trừ vào lương', tax: 'III. Thuế thu nhập cá nhân', kt: 'IV. Khấu trừ khác' }, tot = { tn: d.tn, bh: d.bh, tax: d.thue, kt: d.kt };
  var h = '<div class="card"><h3 style="font-size:16px;margin-bottom:2px">Phiếu lương tháng ' + ph.ym.slice(5) + '/' + ph.ym.slice(0, 4) + '</h3><p class="faint small" style="margin:0 0 8px">' + esc(d.cty || '') + ' · ' + esc(d.cong || '') + (d.han ? ' · hỏi lại trước ' + esc(d.han) : '') + '</p>' + (d.loi_nhan ? '<div class="msg" style="margin:0 0 8px;white-space:pre-wrap">' + esc(d.loi_nhan) + '</div>' : '') + '<table><tbody>'; // 10/11: lời nhắn kèm phiếu do quản lý soạn khi gửi
  ['tn', 'bh', 'tax', 'kt'].forEach(function (g) {
    var ls = (d.dong || []).filter(function (x) { return x.g === g; }); if (!ls.length) return;
    h += '<tr><td><b>' + G[g] + '</b></td><td style="text-align:right;white-space:nowrap"><b>' + money(tot[g]) + '</b></td></tr>';
    ls.forEach(function (x) {
      var q = hoi.filter(function (k) { return k.dong === x.t; });
      h += '<tr><td>' + esc(x.t) + (x.f ? '<div class="faint small">' + esc(x.f) + '</div>' : '') + q.map(function (k) { return '<div class="msg ' + (k.tl ? 'ok' : 'no') + '" style="margin:6px 0 0"><b>Bạn hỏi:</b> ' + esc(k.nd) + (k.tl ? '<br><b>Trả lời:</b> ' + esc(k.tl) : '<br><span class="small">Đang chờ kế toán trả lời</span>') + '</div>'; }).join('') +
        '<div><a href="#" class="small" data-ph="' + pi + '" data-dong="' + esc(x.t) + '">Hỏi lại dòng này</a></div></td><td style="text-align:right;white-space:nowrap">' + money(x.v) + '</td></tr>';
    });
  });
  return h + '<tr><td><b>Thực lĩnh</b></td><td style="text-align:right;white-space:nowrap"><b style="color:var(--accent-strong);font-size:17px">' + money(d.tl) + ' đ</b></td></tr></tbody></table>' + (d.chu ? '<p class="small faint" style="margin:8px 0 0">Bằng chữ: ' + esc(d.chu) + '</p>' : '') + '<div id="ph-f-' + pi + '"></div></div>';
}
// 30/11/2026 1.0.6 (anh): bấm thẻ Tạm tính → xem chi tiết các khoản theo Thiết lập tính lương và Cơ cấu nhân sự (phần mềm tính, gửi kèm bảng công tạm tính)
function ttHtml(o) {
  var d = o.t || {}, G = { tn: 'I. Thu nhập đến hôm nay', bh: 'II. Bảo hiểm bắt buộc (ước tính cả tháng)', tax: 'III. Thuế thu nhập cá nhân (ước tính)', kt: 'IV. Khấu trừ khác' }, tot = { tn: d.tn, bh: d.bh, tax: d.thue, kt: d.kt };
  var h = '<div class="card nvx-slip in"><p class="faint small" style="margin:0 0 8px">' + esc(d.cong || '') + (o.at ? ' · cập nhật ' + fTime(o.at) + ' ' + fDate(o.at) : '') + '</p><table><tbody>';
  ['tn', 'bh', 'tax', 'kt'].forEach(function (g) {
    var ls = (d.dong || []).filter(function (x) { return x.g === g; }); if (!ls.length) return;
    h += '<tr><td><b>' + G[g] + '</b></td><td style="text-align:right;white-space:nowrap"><b>' + money(tot[g]) + '</b></td></tr>';
    ls.forEach(function (x) { h += '<tr><td>' + esc(x.t) + (x.f ? '<div class="faint small">' + esc(x.f) + '</div>' : '') + '</td><td style="text-align:right;white-space:nowrap">' + money(x.v) + '</td></tr>'; });
  });
  if (d.bhWhy && !(d.dong || []).some(function (x) { return x.g === 'bh'; })) h += '<tr><td colspan="2" class="faint small">Không trừ bảo hiểm: ' + esc(d.bhWhy) + '</td></tr>';
  return h + '<tr><td><b>Thực lĩnh tạm tính</b></td><td style="text-align:right;white-space:nowrap"><b style="color:var(--accent-strong);font-size:17px">' + money(d.tl) + '&nbsp;đ</b></td></tr></tbody></table>' +
    '<p class="nvx-note" style="margin:10px 0 0">Số tạm tính theo bảng công đến hôm nay và mức lương, phụ cấp công ty đã thiết lập. Bảo hiểm, thuế tính theo số hiện tại nên thực lĩnh giữa tháng thấp hơn thực tế. Số chính thức theo phiếu lương sau khi kế toán chốt lương.</p></div>';
}
function vnD(iso) { return iso ? String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7) + '/' + String(iso).slice(0, 4) : '–'; }
function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent); }
function standalone() { return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true; }

/* ================= NHÂN VIÊN (/ và /q) ================= */
var qrToken = new URLSearchParams(location.search).get('t');
var qrPass = null, qrPassExp = 0, qrErr = '';
function hasPass() { return qrPass && Date.now() < qrPassExp; }
function loginView(st, note) {
  DEMO = !!st.demo;
  // 13/11/2026 16:04 anh: trang đăng nhập app nhân viên chỉ còn ô đăng nhập (bỏ tiêu đề, dải bản thử, hướng dẫn chấm công, mã QR)
  app.innerHTML = '<div class="wrap" style="padding-top:max(24px,8vh)">' +
    '<div class="card"><h2 style="font-size:20px">Đăng nhập</h2>' +
    (note ? '<div class="msg inf">' + esc(note) + '</div>' : '') +
    (DEMO ? '<label class="lbl">Chọn nhân sự mẫu để thử</label><div class="pick" id="pick"><div class="faint small">Đang tải danh sách…</div></div>' : '') +
    '<label class="lbl" for="ma">Mã nhân viên</label><input id="ma" type="text" autocapitalize="characters" autocomplete="username" placeholder="Mã do công ty cấp">' +
    '<label class="lbl" for="pin">Mã PIN hoặc mật khẩu</label>' + pwField('<input id="pin" type="password" autocomplete="current-password" placeholder="Do Admin cấp">') + // 13/11 (0.8.1): tài khoản có quyền quản trị đăng nhập bằng mật khẩu
    '<div style="margin-top:14px"><button class="btn pri full" id="go">Đăng nhập</button></div><div id="out"></div>' +
    '<p class="hint">Chỉ cần đăng nhập một lần trên điện thoại này.</p>' +
    (DEMO ? '<p class="hint demo-dl">Bản thử: dữ liệu anh/chị thao tác (lượt chấm, đơn từ…) lưu trên máy chủ chạy thử dùng chung, tự xóa sau 14 ngày. Không nhập dữ liệu thật.</p>' : '') + '</div>' + foot() + '</div>'; // 13/11 17:45 anh chốt (câu hỏi 3)
  function go() {
    var b = $('#go'); b.disabled = true;
    api('/api/dang-nhap', { ma: $('#ma').value, pin: $('#pin').value }).then(function (j) {
      b.disabled = false;
      if (j.ok) return boot(); $('#out').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>';
    });
  }
  $('#go').onclick = go; $('#pin').onkeydown = function (e) { if (e.key === 'Enter') go(); };
  guideBind();
  if (!DEMO) { $('#ma').focus(); return; }
  api('/api/demo/nv').then(function (j) {
    var pk = $('#pick'); if (!pk) return; if (!j.ok) { pk.innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; }
    pk.innerHTML = j.cty.map(function (c) { return '<div class="h">' + esc(c.ten) + '</div>' + c.ds.map(function (e) { return '<button type="button" data-ma="' + esc(e.ma) + '"><b>' + esc(e.ten) + '</b><small>' + esc(e.ma + ' · ' + (e.cd || e.pb || '')) + '</small></button>'; }).join(''); }).join('');
    pk.querySelectorAll('[data-ma]').forEach(function (b) { b.onclick = function () { pk.querySelectorAll('.on').forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on'); $('#ma').value = b.getAttribute('data-ma'); $('#pin').value = j.pin; $('#go').focus(); }; });
  });
}
/* ----- 0.4.2 (11/11): lịch làm khối sản xuất – xem lịch đã chốt, đăng ký ca khi đơn vị mở đăng ký ----- */
var LW = { off: 0, k: 0 }, DKS = null;
function lAdd(iso, k) { var d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + k * 864e5); return d.toISOString().slice(0, 10); }
function lDow(iso) { return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))).getUTCDay(); }
function lMon(iso) { var w = lDow(iso); return lAdd(iso, w === 0 ? -6 : 1 - w); }
var LDOW = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
function lDM(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7); }
function lMin(t) { var m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? +m[1] * 60 + +m[2] : null; }
function lParts(L, code) { if (!code) return []; var kh = L.kh.filter(function (x) { return x.k === code; })[0]; if (kh) return [{ kh: 1, id: kh.k === 'N' ? 'Nghỉ' : kh.k, ten: kh.t, mau: kh.mau }]; return String(code).split('+').map(function (id) { return L.ca.filter(function (x) { return x.id === id; })[0] || { id: id, ten: 'Ca ' + id, mau: '#64748b' }; }); }
function lClean(t) { return String(t || '').replace(/\s*\(?\b\d{3,4}(\s*[-–]\s*\d{3,4})?\)?\s*$/, '').trim(); }
function lShort(x) { if (x.kh) return x.id; var t = lClean(x.ten).replace(/^ca\s+/i, '').trim(); t = t ? t.charAt(0).toUpperCase() + t.slice(1) : ''; return t && t.length <= 12 ? t : x.id; }
/* 12/11/2026: ca yêu cầu có mặt sớm (som phút, som_ngay = các thứ áp dụng, rỗng = mọi ngày) · ca văn phòng có giờ riêng theo thứ (ca.ngay) */
function lM2(m) { m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
function lThu(d) { return +d === 0 ? 'CN' : 'T' + (+d + 1); }
function lSom(x, dow) { var p = +(x && x.som) || 0; if (!p) return 0; var n = x.som_ngay; return !n || !n.length || n.map(Number).indexOf(+dow) >= 0 ? p : 0; }
function lSomT(x, dow) { var p = lSom(x, dow), a = lMin(x.vao); return p && a !== null ? 'Có mặt trước ' + p + ' phút (từ ' + lM2(a - p) + ')' : ''; }
function lSomAll(x) { var p = +(x && x.som) || 0; if (!p) return ''; var n = x.som_ngay; return ' · có mặt trước ' + p + ' phút' + (n && n.length && n.length < 7 ? ' (' + n.map(lThu).join(', ') + ')' : ''); }
function vpCa(ca, wd) { var g = ca.ngay && ca.ngay[wd]; return { ten: ca.ten, vao: g ? g.vao : ca.vao, ra: g ? g.ra : ca.ra, som: lSom(ca, wd) }; }
function vpCaT(ca, wd) { var o = vpCa(ca, wd), a = lMin(o.vao); return o.ten + ' ' + o.vao + '–' + o.ra + (o.som && a !== null ? ' (có mặt ' + lM2(a - o.som) + ')' : ''); }
function vpExtra(ca) { var t = []; if (ca.ngay) Object.keys(ca.ngay).forEach(function (d) { var g = ca.ngay[d]; t.push(lThu(d) + ': ' + g.vao + '–' + g.ra); }); var p = +ca.som || 0; if (p) t.push('Có mặt trước ' + p + ' phút' + (ca.som_ngay && ca.som_ngay.length && ca.som_ngay.length < 7 ? ' (' + ca.som_ngay.map(lThu).join(', ') + ')' : '')); return t; }
function lHm(t) { return String(t || '').replace(/:00$/, 'h').replace(':', 'h'); }
function lChips(L, code) { var ps = lParts(L, code); return ps.length ? ps.map(function (x) { return '<span class="lp" style="--c:' + x.mau + '"><b>' + esc(lShort(x)) + '</b>' + (x.kh ? esc(x.ten) : esc((x.vao || '') + '–' + (x.ra || ''))) + '</span>'; }).join('') : '<span class="faint small">Chưa có lịch</span>'; }
function lGio(L, code) { return lParts(L, code).reduce(function (t, x) { return t + (+x.gio || 0); }, 0); }
function lConf(L, ids) { // 2 ca trùng giờ trong cùng ngày
  var seg = ids.map(function (id) { var x = L.ca.filter(function (c) { return c.id === id; })[0]; if (!x) return null; var a = lMin(x.vao), b = lMin(x.ra); if (a === null || b === null) return null; if (b <= a) b += 1440; return [a, b, id]; }).filter(Boolean).sort(function (p, q) { return p[0] - q[0]; });
  for (var i = 1; i < seg.length; i++) if (seg[i][0] < seg[i - 1][1]) return seg[i - 1][2] + ' và ' + seg[i][2] + ' trùng giờ'; return '';
}
function lichHtml(st) {
  var L = st.lich; if (!L) return ''; var t0 = L.hom_nay, mo = lMon(t0), a = lAdd(mo, 7 * LW.off), D = {}, h = '';
  L.d.forEach(function (r) { D[r.ngay] = r.ca; });
  var days = []; for (var i = 0; i < 7; i++) days.push(lAdd(a, i));
  var tot = days.reduce(function (t, d) { return t + lGio(L, D[d]); }, 0), nCa = days.reduce(function (t, d) { return t + lParts(L, D[d]).filter(function (x) { return !x.kh; }).length; }, 0);
  h += '<div class="card" id="lich"><div class="row" style="justify-content:space-between;align-items:center"><h3 style="font-size:16px;margin:0">Lịch làm của bạn</h3><span class="faint small">lịch đã chốt</span></div>' +
    '<div class="lnav"><button class="btn sm" data-lw="-1" aria-label="Tuần trước">‹</button><b>' + (LW.off === 0 ? 'Tuần này · ' : '') + lDM(a) + ' – ' + lDM(lAdd(a, 6)) + '</b><button class="btn sm" data-lw="1" aria-label="Tuần sau">›</button></div>' +
    '<div class="lweek">' + days.map(function (d) { return '<div class="lrow' + (d === t0 ? ' now' : '') + (lDow(d) === 0 ? ' su' : '') + '"><span class="ld"><b>' + LDOW[lDow(d)] + '</b>' + lDM(d) + '</span><span class="lc">' + lChips(L, D[d]) + '</span></div>'; }).join('') + '</div>' +
    (DEMO ? '<p class="hint"><b>Bản thử:</b> lịch do Phần mềm nhân sự (dữ liệu mẫu) gửi lên khi bấm <b>Thông báo lịch tới app nhân viên</b>. Muốn thử đăng ký ca: trong phần mềm vào Khối sản xuất → Thiết lập ca → Cách xếp: <b>Nhân viên đăng ký</b>.</p>' : '') + '<p class="hint">' + (nCa ? nCa + ' ca · ' + (Math.round(tot * 10) / 10) + ' giờ dự kiến trong tuần. ' : '') + 'Lịch do quản lý xếp và khóa; cần đổi ca hãy báo quản lý trước.</p></div>';
  if (L.mo && L.mo.length) {
    if (LW.k >= L.mo.length) LW.k = 0; var K = L.mo[LW.k], DK = {}; L.dk.forEach(function (r) { DK[r.ngay] = r.ca; });
    if (!DKS || DKS.key !== K.key) { DKS = { key: K.key, d: {}, c: {} }; for (var d = K.a; d <= K.b; d = lAdd(d, 1)) DKS.d[d] = DK[d] || ''; } DKS.c = DKS.c || {};
    var sent = L.dk.filter(function (r) { return r.ngay >= K.a && r.ngay <= K.b; }), lastT = sent.reduce(function (t, r) { return Math.max(t, r.t || 0); }, 0);
    var main = L.kh.filter(function (x) { return x.chinh; });
    h += '<div class="card hl" id="dkca"><h3 style="font-size:16px;margin-bottom:4px">Đăng ký lịch làm ' + esc(K.ten || (lDM(K.a) + ' – ' + lDM(K.b))) + '</h3>' +
      '<p class="muted small" style="margin:0">Hạn đăng ký: <b>' + lDM(K.han) + '</b>. Chọn ca cho từng ngày (bấm nhiều ca nếu làm nhiều ca trong ngày), hoặc Nghỉ / nghỉ phép. Quản lý duyệt, điều chỉnh rồi khóa lịch.</p>' +
      (L.mo.length > 1 ? '<div class="chips">' + L.mo.map(function (k, i) { return '<button class="chip' + (i === LW.k ? ' on' : '') + '" data-lk="' + i + '">' + lDM(k.a) + ' – ' + lDM(k.b) + '</button>'; }).join('') + '</div>' : '') +
      (L.ca = L.ca.slice().sort(function (p1, q1) { return lMin(p1.vao) - lMin(q1.vao); }), '') + '<div class="lreg">' + Object.keys(DKS.d).sort().map(function (d) {
        var v = DKS.d[d], ids = v && !L.kh.some(function (x) { return x.k === v; }) ? v.split('+') : [], cf = lConf(L, ids);
        return '<div class="lrr' + (cf ? ' cf' : '') + '"><span class="ld"><b>' + LDOW[lDow(d)] + '</b>' + lDM(d) + '</span><span class="lopts">' +
          L.ca.map(function (x) { return '<button type="button" class="lo' + (ids.indexOf(x.id) >= 0 ? ' on' : '') + '" style="--c:' + x.mau + '" data-dk="' + d + '|' + esc(x.id) + '" title="' + esc(x.ten + ' ' + x.vao + '–' + x.ra) + '"><b>' + esc(lShort(x)) + '</b><small>' + esc(lHm(x.vao) + '–' + lHm(x.ra)) + '</small></button>'; }).join('') + '</span><span class="lkhs">' +
          main.map(function (x) { return '<button type="button" class="lo kh' + (v === x.k ? ' on' : '') + '" style="--c:' + x.mau + '" data-dk="' + d + '|' + esc(x.k) + '" title="' + esc(x.t) + '">' + esc(({ N: 'Nghỉ', P: 'Phép năm', KL: 'Không lương' })[x.k] || x.k) + '</button>'; }).join('') +
          '</span>' + (cf ? '<span class="lcf">' + esc(cf) + '</span>' : '') + '</div>';
      }).join('') + '</div>' +
      '<div class="lleg">' + L.ca.map(function (x) { return '<span><i style="background:' + x.mau + '"></i><b>' + esc(x.ten || x.id) + '</b> ' + esc(x.vao + '–' + x.ra + lSomAll(x)) + ' <em>(mã ' + esc(x.id) + ')</em></span>'; }).join('') + '</div>' +
      '<button class="btn pri full" id="dk-go" style="margin-top:12px">Gửi đăng ký</button><div id="dk-res">' + (lastT ? '<p class="hint">Đã gửi lúc ' + fTime(lastT) + ' ' + fDate(lastT) + ' · gửi lại sẽ thay đăng ký cũ.</p>' : '') + '</div></div>';
  }
  return h;
}
/* ===== 12/11/2026 17:55 – LỊCH: lịch tháng + Đăng ký lịch (bảng đăng ký kiểu xếp lịch bên phần mềm: chọn ca làm "cọ" rồi chạm ngày, hoặc chạm ngày để chọn ca) ===== */
var LK = { k: 0, br: '', pd: '' };
function lTiny(x) { if (x.kh) return x.id === 'Nghỉ' ? 'Nghỉ' : x.id; var t = lShort(x); return t.length <= 6 ? t : x.id; }
function lkKh(L, v) { return !!v && L.kh.some(function (x) { return x.k === v; }); }
function lkIds(L, v) { return v && !lkKh(L, v) ? v.split('+') : []; }
function lkSort(L, ids) { return L.ca.filter(function (x) { return ids.indexOf(x.id) >= 0; }).sort(function (p, q) { return lMin(p.vao) - lMin(q.vao); }).map(function (x) { return x.id; }).join('+'); }
function lkKy(L) { if (LK.k >= L.mo.length) LK.k = 0; var K = L.mo[LK.k], DK = {}, DC = {}; L.dk.forEach(function (r) { DK[r.ngay] = r.ca; if (r.cn) DC[r.ngay] = r.cn; }); if (!DKS || DKS.key !== K.key) { DKS = { key: K.key, d: {}, c: {} }; for (var d = K.a; d <= K.b; d = lAdd(d, 1)) { DKS.d[d] = DK[d] || ''; if (DC[d]) DKS.c[d] = DC[d]; } } DKS.c = DKS.c || {}; return K; }
function lkStat(L) { var ds = Object.keys(DKS.d), f = ds.filter(function (d) { return DKS.d[d]; }), ca = 0, g = 0; f.forEach(function (d) { var ps = lParts(L, DKS.d[d]); ca += ps.filter(function (x) { return !x.kh; }).length; g += lGio(L, DKS.d[d]); }); return { n: ds.length, f: f.length, ca: ca, g: Math.round(g * 10) / 10 }; }
var LKKH = { N: 'Nghỉ', P: 'Phép năm', KL: 'Không lương' };
/* 02/12/2026 1.0.7: ca theo chi nhánh – ca có thể chỉ có vào một số thứ (dow), ở một số chi nhánh (cn); đăng ký chọn nhiều chi nhánh có thể làm */
function lCn(L) { return (L && L.cn) || []; }
function lCnName(L, id) { var b = lCn(L).filter(function (x) { return x.id === id; })[0]; return b ? b.ten : id; }
function lCaOk(L, id, iso) { var x = L.ca.filter(function (c) { return c.id === id; })[0]; return !x || !x.dow || !x.dow.length || x.dow.indexOf(lDow(iso)) >= 0; }
function lCaCn(L, id) { var x = L.ca.filter(function (c) { return c.id === id; })[0], all = lCn(L).map(function (b) { return b.id; }); return x && x.cn && x.cn.length ? all.filter(function (b) { return x.cn.indexOf(b) >= 0; }) : all; }
function lCnAb(L, C) { var ids = []; Object.keys(C || {}).forEach(function (k) { if (ids.indexOf(C[k]) < 0) ids.push(C[k]); }); return ids.map(function (id) { var t = lCnName(L, id).replace(/^(chi nhánh|cửa hàng|kho|xưởng|cơ sở|cs)\s+/i, ''); return t.length > 9 ? t.slice(0, 8) + '…' : t; }).join(', '); }
function lCan(L, iso, id, bid) { var v = (((L.can || {})[iso] || {})[id] || {})[bid]; return v || null; }
function lCanTxt(L, iso, id, bid) { var v = lCan(L, iso, id, bid); if (!v) return ''; return v[1] >= v[0] ? 'đủ đăng ký' : 'cần ' + v[0] + ' · ' + v[1] + ' đăng ký'; }
function lCanThieu(L, iso, id) { return lCaCn(L, id).some(function (b) { var v = lCan(L, iso, id, b); return v && v[1] < v[0]; }); }
function lkCnDef(L, id) { var al = lCaCn(L, id), pick = (LK.cnb || []).filter(function (b) { return al.indexOf(b) >= 0; }); return pick.length ? pick : al; }
function lkCnFix(L, d) { var v = DKS.d[d] || '', ids = lkIds(L, v), C = DKS.c[d] || {}, o = {}; if (!lCn(L).length) { delete DKS.c[d]; return; } ids.forEach(function (id) { var al = lCaCn(L, id), cur = (C[id] || []).filter(function (b) { return al.indexOf(b) >= 0; }); o[id] = cur.length ? cur : lkCnDef(L, id); }); if (ids.length) DKS.c[d] = o; else delete DKS.c[d]; }
function lkBanner(st) {
  var L = st.lich, K = lkKy(L), s = lkStat(L), sent = L.dk.some(function (r) { return r.ngay >= K.a && r.ngay <= K.b; }), t0 = L.hom_nay, left = Math.round((Date.UTC(+K.han.slice(0, 4), +K.han.slice(5, 7) - 1, +K.han.slice(8, 10)) - Date.UTC(+t0.slice(0, 4), +t0.slice(5, 7) - 1, +t0.slice(8, 10))) / 864e5);
  return '<button type="button" class="lk-ban" id="lk-open"><span class="ic">' + ni('lich', 22) + '</span><span class="tx"><b>Đăng ký lịch ' + esc(K.ten || (lDM(K.a) + ' – ' + lDM(K.b))) + '</b><small>' + lDM(K.a) + ' – ' + lDM(K.b) + ' · hạn ' + lDM(K.han) + (left >= 0 ? ' (' + (left ? 'còn ' + left + ' ngày' : 'hôm nay') + ')' : '') + '</small>' +
    '<span class="bar"><i style="width:' + Math.round(s.f / Math.max(1, s.n) * 100) + '%"></i></span><em>' + (sent ? 'Đã gửi · ' : '') + s.f + '/' + s.n + ' ngày đã chọn</em></span><span class="go">' + (sent ? 'Sửa' : 'Đăng ký') + ni('go', 16) + '</span></button>' +
    (L.mo.length > 1 ? '<div class="chips lk-kys">' + L.mo.map(function (k, i) { return '<button class="chip' + (i === LK.k ? ' on' : '') + '" data-lkk="' + i + '">' + lDM(k.a) + ' – ' + lDM(k.b) + '</button>'; }).join('') + '</div>' : '');
}
function lkCell(L, v, big, cnTxt) {
  var ps = lParts(L, v); if (!ps.length) return ''; if (cnTxt) return lkCell(L, v, big) + '<small class="lcn">' + esc(cnTxt) + '</small>';
  if (ps[0].kh) return '<span class="lx k" style="--c:' + ps[0].mau + '"><i>' + esc(big ? (LKKH[v] || ps[0].id) : lTiny(ps[0])) + '</i></span>';
  return '<span class="lx">' + (ps.length > 2 && !big ? '<i style="--c:' + ps[0].mau + '">' + ps.length + ' ca</i>' : ps.map(function (x) { return '<i style="--c:' + x.mau + '">' + esc(big ? lShort(x) : lTiny(x)) + '</i>'; }).join('')) + '</span>';
}
function lkBody(st) {
  var L = st.lich, K = lkKy(L), s = lkStat(L), last = L.dk.filter(function (r) { return r.ngay >= K.a && r.ngay <= K.b; }).reduce(function (t, r) { return Math.max(t, r.t || 0); }, 0);
  if (!LK.cnb) LK.cnb = lCn(L).map(function (b) { return b.id; });
  L.ca = L.ca.slice().sort(function (p, q) { return lMin(p.vao) - lMin(q.vao); });
  var main = L.kh.filter(function (x) { return x.chinh; }), a = lMon(K.a), e = lAdd(lMon(K.b), 6), h = '';
  var kt = String(K.ten || '').replace(/^kỳ\s*/i, '') || (lDM(K.a) + ' – ' + lDM(K.b));
  h += '<div class="lk-top"><div class="lk-k"><small>Kỳ đăng ký</small><b>' + esc(kt) + '</b><span>' + lDM(K.a) + ' – ' + lDM(K.b) + ' · hạn ' + lDM(K.han) + '</span></div></div>' +
    '<div class="lk-st"><span><b>' + s.f + '<em>/' + s.n + '</em></b>ngày đã chọn</span><span><b>' + s.ca + '</b>ca</span><span><b>' + String(s.g).replace('.', ',') + '</b>giờ</span></div>';
  if (L.mo.length > 1) h += '<div class="chips">' + L.mo.map(function (k, i) { return '<button class="chip' + (i === LK.k ? ' on' : '') + '" data-lkk="' + i + '">' + lDM(k.a) + ' – ' + lDM(k.b) + '</button>'; }).join('') + '</div>';
  h += '<div class="lk-br"><div class="lk-lbl">Chọn ca rồi chạm vào ngày</div><div class="lk-bc">' + L.ca.map(function (x) { return '<button type="button" class="lb' + (LK.br === x.id ? ' on' : '') + '" style="--c:' + x.mau + '" data-lkb="' + esc(x.id) + '"' + (+x.som ? ' title="' + esc(lSomAll(x).slice(3)) + '"' : '') + '><b>' + esc(lShort(x)) + '</b><small>' + esc(lHm(x.vao) + '–' + lHm(x.ra)) + (+x.som ? ' · sớm ' + x.som + 'p' : '') + '</small></button>'; }).join('') + '</div><div class="lk-bk">' +
    main.map(function (x) { return '<button type="button" class="lb kh' + (LK.br === x.k ? ' on' : '') + '" style="--c:' + x.mau + '" data-lkb="' + esc(x.k) + '"><b>' + esc(LKKH[x.k] || x.k) + '</b></button>'; }).join('') +
    '<button type="button" class="lb er' + (LK.br === '-' ? ' on' : '') + '" data-lkb="-"><b>' + ni('x', 13) + 'Xóa</b></button></div>' +
    (lCn(L).length ? '<div class="lk-lbl" style="margin-top:8px">Chi nhánh có thể làm <small>(áp cho ca chạm vào ngày; chạm ngày để chọn riêng)</small></div><div class="lk-cnb">' + lCn(L).map(function (b) { var on = (LK.cnb || []).indexOf(b.id) >= 0; return '<button type="button" class="cnb' + (on ? ' on' : '') + '" data-lkcn="' + esc(b.id) + '" aria-pressed="' + on + '">' + ni('check', 12) + esc(b.ten) + '</button>'; }).join('') + '</div>' : '') + '</div>';
  h += '<div class="lk-cal"><span class="w">T2</span><span class="w">T3</span><span class="w">T4</span><span class="w">T5</span><span class="w">T6</span><span class="w">T7</span><span class="w su">CN</span>';
  for (var d = a; d <= e; d = lAdd(d, 1)) {
    if (d < K.a || d > K.b) { h += '<span class="c out"><span class="n">' + (+d.slice(8)) + '</span></span>'; continue; }
    var v = DKS.d[d] || '', cf = lConf(L, lkIds(L, v));
    var cnT = L.can && L.can[d] && L.ca.some(function (x) { return lCaOk(L, x.id, d) && lCanThieu(L, d, x.id); });
    var cnN = lCn(L).length && DKS.c[d] ? Object.keys(DKS.c[d]).reduce(function (o, k) { (DKS.c[d][k] || []).forEach(function (b) { if (o.indexOf(b) < 0) o.push(b); }); return o; }, []).length : 0;
    h += '<button type="button" class="c' + (v ? ' set' : '') + (cf ? ' cf' : '') + (LK.pd === d ? ' pk' : '') + (lDow(d) === 0 ? ' su' : '') + '" data-lkd="' + d + '"' + (cnT ? ' data-can="1" title="Có ca cần thêm người"' : '') + '><span class="n">' + (+d.slice(8)) + (d.slice(8) === '01' || d === K.a ? '<small>/' + (+d.slice(5, 7)) + '</small>' : '') + '</span>' + lkCell(L, v, false, cnN ? cnN + ' nơi' : '') + '</button>';
  }
  h += '</div>';
  if (L.can && Object.keys(L.can).some(function (d) { return d >= K.a && d <= K.b && L.ca.some(function (x) { return lCaOk(L, x.id, d) && lCanThieu(L, d, x.id); }); })) h += '<div class="can-lg"><i></i>Ngày có ca chi nhánh còn cần thêm người – chạm ngày để xem</div>';
  var bad = Object.keys(DKS.d).filter(function (x) { return lConf(L, lkIds(L, DKS.d[x])); });
  if (bad.length) h += '<div class="msg err" style="margin-top:8px">' + bad.map(function (x) { return LDOW[lDow(x)] + ' ' + lDM(x) + ': ' + esc(lConf(L, lkIds(L, DKS.d[x]))); }).join('<br>') + '</div>';
  h += '<div class="lk-tools">' + (LK.br && LK.br !== '-' ? '<button type="button" class="btn sm" data-lkt="fill">Điền ngày trống bằng ' + esc(lkKh(L, LK.br) ? LKKH[LK.br] || LK.br : lShort(L.ca.filter(function (x) { return x.id === LK.br; })[0] || { id: LK.br })) + '</button>' : '') +
    (lAdd(K.a, 7) <= K.b ? '<button type="button" class="btn sm" data-lkt="copy">Chép tuần đầu cho cả kỳ</button>' : '') + (s.f ? '<button type="button" class="btn sm" data-lkt="clr">Xóa hết</button>' : '') + '</div>';
  h += '<div class="lk-foot"><button type="button" class="btn pri full" id="lk-go">' + (last ? 'Gửi lại đăng ký' : 'Gửi đăng ký') + ' · ' + s.f + '/' + s.n + ' ngày</button>' + (last ? '<small>Đã gửi lúc ' + fTime(last) + ' ' + fDate(last) + '</small>' : '') + '<div id="lk-res"></div></div>';
  return h;
}
function lkBind(st, closeSheet) {
  var L = st.lich, b = $('#sh-b'); if (!b || !L) return;
  var redraw = function () { var pn = $('.nvx-sheet .pn'), y = pn ? pn.scrollTop : 0; b.innerHTML = lkBody(st); lkBind(st, closeSheet); if (pn) pn.scrollTop = y; var ban = $('#lk-open'); if (ban) { var t = document.createElement('div'); t.innerHTML = lkBanner(st); ban.innerHTML = t.firstChild.innerHTML; } };
  var err = function (m) { var r = $('#lk-res'); if (r) r.innerHTML = '<div class="msg err">' + esc(m) + '</div>'; };
  var put = function (d, br) {
    var v = DKS.d[d] || '';
    if (br === '-') { DKS.d[d] = ''; return true; }
    if (lkKh(L, br)) { DKS.d[d] = v === br ? '' : br; delete DKS.c[d]; return true; }
    var ids = lkIds(L, v), i = ids.indexOf(br); if (i < 0 && !lCaOk(L, br, d)) { err(lDM(d) + ': ca ' + br + ' không có vào ' + LDOW[lDow(d)] + '.'); return false; } if (i >= 0) ids.splice(i, 1); else ids.push(br);
    var cf = lConf(L, ids); if (cf) { err(lDM(d) + ': ' + cf.replace(/(\S+) và (\S+)/, function (m0, p, q) { var f = function (id) { var x = L.ca.filter(function (c) { return c.id === id; })[0]; return x ? lShort(x) : id; }; return f(p) + ' và ' + f(q); }) + ' – không thêm được.'); return false; }
    DKS.d[d] = lkSort(L, ids); if (DKS.c[d] && i >= 0) delete DKS.c[d][br]; lkCnFix(L, d); return true;
  };
  b.querySelectorAll('[data-lkk]').forEach(function (x) { x.onclick = function () { LK.k = +x.getAttribute('data-lkk'); DKS = null; LK.pd = ''; redraw(); }; });
  b.querySelectorAll('[data-lkb]').forEach(function (x) { x.onclick = function () { var v = x.getAttribute('data-lkb'); LK.br = LK.br === v ? '' : v; LK.pd = ''; redraw(); }; });
  b.querySelectorAll('[data-lkcn]').forEach(function (x) { x.onclick = function () { var id = x.getAttribute('data-lkcn'), a = LK.cnb = LK.cnb || [], k = a.indexOf(id); if (k >= 0) a.splice(k, 1); else a.push(id); redraw(); }; });
  b.querySelectorAll('[data-lkd]').forEach(function (x) { x.onclick = function () { var d = x.getAttribute('data-lkd'); if (LK.br) { if (put(d, LK.br)) redraw(); } else { LK.pd = d; redraw(); } }; });
  b.querySelectorAll('[data-lkt]').forEach(function (x) { x.onclick = function () {
    var t = x.getAttribute('data-lkt'), ds = Object.keys(DKS.d).sort();
    if (t === 'fill') ds.forEach(function (d) { if (!DKS.d[d]) put(d, LK.br); });
    if (t === 'clr') ds.forEach(function (d) { DKS.d[d] = ''; delete DKS.c[d]; });
    if (t === 'copy') { var w = {}, wc = {}; ds.slice(0, 7).forEach(function (d) { w[lDow(d)] = DKS.d[d]; wc[lDow(d)] = DKS.c[d] ? JSON.parse(JSON.stringify(DKS.c[d])) : null; }); ds.slice(7).forEach(function (d) { if (w[lDow(d)] !== undefined) { DKS.d[d] = w[lDow(d)]; if (wc[lDow(d)]) DKS.c[d] = JSON.parse(JSON.stringify(wc[lDow(d)])); else delete DKS.c[d]; } }); }
    LK.pd = ''; redraw();
  }; });
  var old = document.querySelector('.lk-ov'); if (old) old.remove();
  if (LK.pd && DKS.d[LK.pd] !== undefined) {
    var pv = DKS.d[LK.pd] || '', pids = lkIds(L, pv), main = L.kh.filter(function (x) { return x.chinh; }), ov = document.createElement('div'); ov.className = 'lk-ov';
    ov.innerHTML = '<div class="lk-pick" role="dialog" aria-label="Chọn ca ngày ' + lDM(LK.pd) + '"><div class="hd"><div><small>' + THU[lDow(LK.pd)] + '</small><b>' + lDM(LK.pd) + '/' + LK.pd.slice(0, 4) + '</b></div><button type="button" class="nvx-ib" data-lkp="x" aria-label="Đóng">' + ni('x', 16) + '</button></div>' +
      '<div class="ls">' + L.ca.filter(function (x) { return lCaOk(L, x.id, LK.pd) || pids.indexOf(x.id) >= 0; }).map(function (x) { var on = pids.indexOf(x.id) >= 0; return '<button type="button" class="mi' + (on ? ' on' : '') + '" style="--c:' + x.mau + '" data-lkc="' + esc(x.id) + '" aria-pressed="' + on + '"><i></i><span><b>' + esc(lShort(x)) + (lCanThieu(L, LK.pd, x.id) ? ' <span class="can-t">cần thêm người</span>' : '') + '</b><small>' + esc(x.vao + ' – ' + x.ra) + '</small>' + (lSomT(x, lDow(LK.pd)) ? '<small style="color:var(--accent-strong)">' + esc(lSomT(x, lDow(LK.pd))) + '</small>' : '') + '</span><em>' + ni('check', 14) + '</em></button>' + (lCn(L).length ? '<div class="lk-cnr" data-cnr="' + esc(x.id) + '"' + (on ? '' : ' hidden') + '><small>Chi nhánh có thể làm ca ' + esc(lShort(x)) + ':</small>' + lCaCn(L, x.id).map(function (bid) { var ct = lCanTxt(L, LK.pd, x.id, bid), cv = lCan(L, LK.pd, x.id, bid); return '<button type="button" class="cnb' + (cv && cv[1] < cv[0] ? ' thieu' : '') + '" data-pcn="' + esc(x.id + '|' + bid) + '">' + ni('check', 12) + esc(lCnName(L, bid)) + (ct ? '<i>' + esc(ct) + '</i>' : '') + '</button>'; }).join('') + (L.can && Object.keys(L.can).length ? '<small class="can-n">Số đăng ký theo lần quản lý cập nhật gần nhất.</small>' : '') + '</div>' : ''); }).join('') + '</div>' +
      '<div class="kh">' + main.map(function (x) { return '<button type="button" class="' + (pv === x.k ? 'on' : '') + '" style="--c:' + x.mau + '" data-lkv="' + esc(x.k) + '">' + esc(LKKH[x.k] || x.k) + '</button>'; }).join('') + '<button type="button" data-lkv="">Để trống</button></div>' +
      '<div class="ft"><span id="lk-ps"></span><button type="button" class="btn pri" id="lk-pok">Xong</button></div></div>';
    $('.nvx-sheet').appendChild(ov);
    var sel = pids.slice(), close = function () { LK.pd = ''; redraw(); }, selC = JSON.parse(JSON.stringify(DKS.c[LK.pd] || {}));
    var drawCn = function () { ov.querySelectorAll('[data-cnr]').forEach(function (r) { var id = r.getAttribute('data-cnr'); r.hidden = sel.indexOf(id) < 0; if (!r.hidden && !selC[id]) selC[id] = lkCnDef(L, id); r.querySelectorAll('[data-pcn]').forEach(function (bt) { var q = bt.getAttribute('data-pcn').split('|'), on = (selC[q[0]] || []).indexOf(q[1]) >= 0; bt.classList.toggle('on', on); bt.setAttribute('aria-pressed', on); }); }); };
    ov.querySelectorAll('[data-pcn]').forEach(function (bt) { bt.onclick = function () { var q = bt.getAttribute('data-pcn').split('|'), a = selC[q[0]] = selC[q[0]] || [], k = a.indexOf(q[1]); if (k >= 0) a.splice(k, 1); else a.push(q[1]); drawCn(); sum(); }; });
    var sum = function () { var cf = lConf(L, sel), noCn = lCn(L).length ? sel.filter(function (id) { return !(selC[id] || []).length; }) : [], g = sel.reduce(function (t, id) { var x = L.ca.filter(function (c) { return c.id === id; })[0]; return t + (x ? +x.gio || 0 : 0); }, 0); ov.querySelector('#lk-ps').innerHTML = !sel.length ? 'Chưa chọn ca' : cf ? '<b class="bad">2 ca trùng giờ</b>' : noCn.length ? '<b class="bad">Chọn chi nhánh cho ca ' + esc(noCn.join(', ')) + '</b>' : sel.length + ' ca · ' + String(Math.round(g * 10) / 10).replace('.', ',') + ' giờ'; ov.querySelector('#lk-pok').disabled = !!cf || !!noCn.length; };
    ov.querySelectorAll('[data-lkc]').forEach(function (x) { x.onclick = function () { var id = x.getAttribute('data-lkc'), k = sel.indexOf(id); if (k >= 0) sel.splice(k, 1); else sel.push(id); x.classList.toggle('on', k < 0); x.setAttribute('aria-pressed', k < 0); drawCn(); sum(); }; });
    ov.querySelector('#lk-pok').onclick = function () { if (lConf(L, sel)) return; DKS.d[LK.pd] = lkSort(L, sel); if (lCn(L).length && sel.length) { var o = {}; sel.forEach(function (id) { o[id] = (selC[id] || []).slice(); }); DKS.c[LK.pd] = o; } else delete DKS.c[LK.pd]; close(); };
    ov.querySelectorAll('[data-lkv]').forEach(function (x) { x.onclick = function () { DKS.d[LK.pd] = x.getAttribute('data-lkv'); delete DKS.c[LK.pd]; close(); }; });
    ov.querySelector('[data-lkp]').onclick = close; ov.onclick = function (e) { if (e.target === ov) close(); };
    drawCn(); sum();
  }
  $('#lk-go').onclick = function () {
    var bad = Object.keys(DKS.d).filter(function (d) { return lConf(L, lkIds(L, DKS.d[d])); });
    if (bad.length) { err('Ngày ' + bad.map(lDM).join(', ') + ' có 2 ca trùng giờ – bỏ bớt 1 ca.'); return; }
    var empty = Object.keys(DKS.d).filter(function (d) { return !DKS.d[d]; }).length, btn = this; btn.disabled = true; btn.textContent = 'Đang gửi…';
    if (lCn(L).length) Object.keys(DKS.d).forEach(function (d) { lkCnFix(L, d); });
    api('/api/dang-ky-ca', { d: DKS.d, c: DKS.c || {} }).then(function (j) { if (!j.ok) { err(j.loi || 'Chưa gửi được.'); btn.disabled = false; btn.textContent = 'Gửi đăng ký'; return; } DKS = null; LK.pd = ''; LK.br = ''; if (closeSheet) closeSheet(); boot('<div class="msg ok">Đã gửi đăng ký lịch làm' + (empty ? ' (' + empty + ' ngày để trống – quản lý sẽ xếp)' : '') + '. Quản lý duyệt và khóa lịch xong, lịch hiện ở mục Lịch.</div>'); });
  };
}
function lichBind(st) {
  var L = st.lich; if (!L) return;
  app.querySelectorAll('[data-lw]').forEach(function (b) { b.onclick = function () { LW.off += +b.getAttribute('data-lw'); nvView(st); var x = $('#lich'); if (x) x.scrollIntoView({ block: 'nearest' }); }; });
  app.querySelectorAll('[data-lk]').forEach(function (b) { b.onclick = function () { LW.k = +b.getAttribute('data-lk'); DKS = null; nvView(st); var x = $('#dkca'); if (x) x.scrollIntoView({ block: 'nearest' }); }; });
  app.querySelectorAll('[data-dk]').forEach(function (b) { b.onclick = function () {
    var p = b.getAttribute('data-dk').split('|'), d = p[0], c = p[1], v = DKS.d[d] || '', isKh = L.kh.some(function (x) { return x.k === c; });
    if (isKh) DKS.d[d] = v === c ? '' : c;
    else { var ids = v && !L.kh.some(function (x) { return x.k === v; }) ? v.split('+') : [], i = ids.indexOf(c); if (i >= 0) ids.splice(i, 1); else ids.push(c);
      DKS.d[d] = L.ca.filter(function (x) { return ids.indexOf(x.id) >= 0; }).sort(function (p1, q1) { return lMin(p1.vao) - lMin(q1.vao); }).map(function (x) { return x.id; }).join('+'); }
    var y = window.scrollY; nvView(st); window.scrollTo(0, y);
  }; });
  if ($('#dk-go')) $('#dk-go').onclick = function () {
    var bad = Object.keys(DKS.d).filter(function (d) { var v = DKS.d[d]; return v && !L.kh.some(function (x) { return x.k === v; }) && lConf(L, v.split('+')); });
    if (bad.length) { $('#dk-res').innerHTML = '<div class="msg err">Ngày ' + bad.map(lDM).join(', ') + ' có 2 ca trùng giờ – bỏ bớt 1 ca.</div>'; return; }
    var empty = Object.keys(DKS.d).filter(function (d) { return !DKS.d[d]; }).length; this.disabled = true;
    if (lCn(L).length) Object.keys(DKS.d).forEach(function (d) { lkCnFix(L, d); });
    api('/api/dang-ky-ca', { d: DKS.d, c: DKS.c || {} }).then(function (j) { if (!j.ok) { $('#dk-res').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; $('#dk-go').disabled = false; return; } DKS = null; boot('<div class="msg ok">Đã gửi đăng ký lịch làm' + (empty ? ' (' + empty + ' ngày để trống – quản lý sẽ xếp)' : '') + '. Quản lý duyệt, khóa lịch xong bạn xem ở mục Lịch làm của bạn.</div>'); });
  };
}
/* ===== 11/11 15:32 anh góp ý vòng 2: khung điện thoại, lời chào có cảnh nền, chỉ số trang chủ, lịch tháng, công dạng lịch, đơn có người duyệt + bàn giao, lịch sử lương, mục Tôi đầy đủ ===== */
var TB_OPEN = '', TB_SEEN = []; // 16/11: thông báo mở từ thông báo đẩy · popup đã hiện trong phiên
var NVT = { dtA: {}, dtV: {}, dtVs: {}, dtK: (function () { try { return sessionStorage.getItem('nv-dtk') || null; } catch (e) { return null; } })(), dtBai: (function () { try { return sessionStorage.getItem('nv-dtbai') || ''; } catch (e) { return ''; } })(), tab: (function () { try { return sessionStorage.getItem('nv-tab') || 'home'; } catch (e) { return 'home'; } })(), sub: '', lm: 0, ph: 0, donF: 'all', donSt: 'all', bpDonYm: '', bpDonSt: 'all', bpDonNv: '' };
var NI = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>', lich: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/>',
  cong: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', don: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  luong: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>', go: '<path d="M9 6l6 6-6 6"/>', back: '<path d="M15 6l-6 6 6 6"/>', l: '<path d="M15 6l-6 6 6 6"/>',
  bell: '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>',
  doc: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>', file: '<path d="M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', out: '<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', qr: '<rect x="4" y="4" width="6" height="6"/><rect x="14" y="4" width="6" height="6"/><rect x="4" y="14" width="6" height="6"/><path d="M14 14h2v2h-2zM18 18h2v2h-2z"/>',
  ok: '<path d="M9 11l3 3 8-8"/><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9"/>', org: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-2h12v2"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', path: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h7"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', eyeo: '<path d="M3 3l18 18M10.6 5.1A10.8 10.8 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7c1.6 0 3-.4 4.3-1"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12l5 5L20 7"/>', clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  wallet: '<path d="M3 7a2 2 0 0 1 2-2h12v4"/><rect x="3" y="7" width="18" height="13" rx="2"/><circle cx="16.5" cy="13.5" r="1.5"/>', ot: '<path d="M12 6v6l4 2"/><path d="M21 12a9 9 0 1 1-3-6.7"/><path d="M21 4v5h-5"/>', leaf: '<path d="M5 19c0-8 6-14 15-14 0 9-6 15-14 15"/><path d="M5 19l7-7"/>'
};
// 13/11/2026 (0.8.1): biểu tượng Quản trị, màn hình máy tính, điện thoại
NI.qt = '<path d="M12 2.8 4.5 5.6v5.6c0 4.6 3.1 8.3 7.5 10 4.4-1.7 7.5-5.4 7.5-10V5.6L12 2.8Z"/><path d="m8.8 12 2.3 2.3 4.2-4.6"/>';
NI.pc = '<rect x="2.5" y="4" width="19" height="12.5" rx="2"/><path d="M8 20.5h8M12 16.5v4"/>';
NI.mb = '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>';
NI.bell = '<path d="M6 9a6 6 0 0 1 12 0c0 6 2.5 7.5 2.5 7.5h-17S6 15 6 9z"/><path d="M10 20a2 2 0 0 0 4 0"/>';
NI.chat = '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><path d="M8 9h8M8 13h5"/>';
NI.xm = '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2.5h6"/>';
// 25/11/2026 1.0.5: ô chọn loại đơn
NI.cal = '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M8.5 14.5l2 2 4-4"/>';
NI.finger = '<path d="M7.5 19.5c1.3-2 2-4.4 2-7a2.5 2.5 0 0 1 5 0c0 1.3-.1 2.6-.4 3.8M12 12.5c0 3.3-.9 6.1-2.4 8M17.3 18.2c.5-1.8.7-3.7.7-5.7a6 6 0 0 0-10.6-3.9M4.3 15.5c.5-1 .7-2 .7-3a7 7 0 0 1 1.2-3.9"/>';
NI.bag = '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18"/>';
NI.swap = '<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>';
NI.homew = '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5v10h13v-10M10 19.5v-5h4v5"/>';
NI.warn = '<path d="M12 9v4M12 17h.01"/><path d="M10.3 3.9 2.6 17.3A2 2 0 0 0 4.3 20h15.4a2 2 0 0 0 1.7-2.7L13.7 3.9a2 2 0 0 0-3.4 0z"/>';
/* 16/11/2026 – THÔNG BÁO ĐẨY trên máy này (máy chủ gửi khi có đơn cần duyệt / đơn có kết quả). iPhone: phải "Thêm vào MH chính", iOS 16.4+ */
function pushSupport() { return 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window; }
function isIOS() { return /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }
function pushReg() { return pushSupport() ? navigator.serviceWorker.register('/sw.js').catch(function () { return null; }) : Promise.resolve(null); }
function pushSub() { return pushReg().then(function (r) { return r && r.pushManager ? r.pushManager.getSubscription() : null; }).catch(function () { return null; }); }
function pushState(cb) { if (!pushSupport()) return cb(isIOS() && !standalone() ? 'ios' : 'no'); if (Notification.permission === 'denied') return cb('denied'); pushSub().then(function (x) { cb(x && Notification.permission === 'granted' ? 'on' : 'off'); }); }
function u8key(b) { b = String(b).replace(/-/g, '+').replace(/_/g, '/'); while (b.length % 4) b += '='; var s = atob(b), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
function pushOn() {
  return Notification.requestPermission().then(function (p) { if (p !== 'granted') throw new Error(p === 'denied' ? 'Bạn đã chặn thông báo cho trang này. Mở cài đặt trình duyệt / điện thoại để cho phép lại.' : 'Bạn chưa cho phép thông báo.'); return api('/api/push/khoa'); })
    .then(function (j) { if (!j.ok) throw new Error(j.loi); return pushReg().then(function () { return navigator.serviceWorker.ready; }).then(function (r) { var k = u8key(j.key); return r.pushManager.getSubscription().then(function (x) { return x ? x.unsubscribe().then(function () { return null; }) : null; }).then(function () { return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: k }); }); }); })
    .then(function (x) { return api('/api/push/dang-ky', { sub: x.toJSON(), thu: 1 }); }).then(function (j) { if (!j.ok) throw new Error(j.loi); return j; });
}
function pushOff() { return pushSub().then(function (x) { if (!x) return; var ep = x.endpoint; return x.unsubscribe().then(function () { return api('/api/push/huy', { endpoint: ep }); }); }); }
var PUSH_SYNC = '';
function pushResync(st) { if (!st.me || PUSH_SYNC === st.me.ma || !pushSupport() || Notification.permission !== 'granted') return; PUSH_SYNC = st.me.ma; pushSub().then(function (x) { if (x) api('/api/push/dang-ky', { sub: x.toJSON() }); }); } // máy dùng chung: gắn lại máy này với người đang đăng nhập
var PUSH_TXT = { on: 'Đang bật · bấm để tắt', off: 'Đang tắt · bấm để bật', denied: 'Bạn đã chặn – cho phép lại trong cài đặt', ios: 'iPhone: cần thêm app vào màn hình chính', no: 'Trình duyệt này chưa hỗ trợ' };
function pushInfo(k) { return k === 'ios' ? 'Trên iPhone, thông báo chỉ chạy khi app đã được ghim ra màn hình chính (iOS 16.4 trở lên): Safari → nút Chia sẻ → <b>Thêm vào MH chính</b>, rồi mở app từ biểu tượng đó và bật lại ở đây.' : k === 'denied' ? 'Bạn đã chặn thông báo. Android: giữ biểu tượng app → Thông tin ứng dụng → Thông báo → Cho phép. Máy tính: bấm biểu tượng ổ khóa cạnh địa chỉ trang → Thông báo → Cho phép.' : 'Trình duyệt này chưa hỗ trợ thông báo đẩy. Hãy dùng Chrome, Edge, Safari bản mới, hoặc ghim app ra màn hình chính.'; }
/* 16/11/2026 – ĐƠN XIN ĐI MUỘN / VỀ SỚM (đơn vị bật ở Phần mềm quản lý nhân sự toàn diện) */
function xmCa(st, HS, iso) { // ca của ngày: lịch xếp ca → ca theo thứ → ca phòng ban
  var L = st.lich; if (L && HS && HS.lich && HS.lich.sx) { var r = (L.d || []).filter(function (x) { return x.ngay === iso; })[0]; if (!r || !r.ca || r.ca === 'N') return null; var ps = String(r.ca).split('+').map(function (k) { return (L.ca || []).filter(function (c) { return c.id === k; })[0]; }).filter(Boolean); return ps.length && ps[0].vao ? { vao: ps[0].vao, ra: ps[ps.length - 1].ra, som: +ps[0].som || 0 } : null; }
  var l = HS && HS.lich, ca = l && l.ca; if (!ca || !ca.vao) return null; var dw = isoDow(iso); if (l.tuan && l.tuan.length && !isWorkDow(l, iso)) return null;
  var ng = ca.ngay && ca.ngay[dw], som = +ca.som && (!ca.som_ngay || !ca.som_ngay.length || ca.som_ngay.indexOf(dw) >= 0) ? +ca.som : 0; return { vao: ng ? ng.vao : ca.vao, ra: ng ? ng.ra : ca.ra, som: som };
}
function isoVN0(t) { var q = vp(t || Date.now()); return q.y + '-' + q.m + '-' + q.d; }
function gtImgsS(g) { var h = ''; for (var i = 0; i < (+g.anh || 0); i++) h += '<a href="/api/gt-anh?so=' + encodeURIComponent(g.so) + '&i=' + i + '" target="_blank" rel="noopener"><img alt="Ảnh minh chứng ' + (i + 1) + '" loading="lazy" src="/api/gt-anh?so=' + encodeURIComponent(g.so) + '&i=' + i + '"></a>'; return '<div class="gt-imgs">' + h + '</div>'; } // 25/11/2026 1.0.5
function hmM(t) { var m = /^(\d{1,2}):(\d{2})/.exec(String(t || '')); return m ? +m[1] * 60 + +m[2] : null; }
function mHM(m) { m = ((m % 1440) + 1440) % 1440; return ('0' + Math.floor(m / 60)).slice(-2) + ':' + ('0' + m % 60).slice(-2); }
function tpTxt(m) { m = +m || 0; return m % 60 ? (m >= 60 ? Math.floor(m / 60) + ' giờ ' : '') + (m % 60) + ' phút' : (m / 60) + ' giờ'; }
function xmRule(X) { return [X.han === 'truoc' ? 'Gửi trước khi phát sinh' + (+X.tp ? ' tối thiểu ' + tpTxt(X.tp) : '') : X.han === 'n' ? 'Gửi chậm nhất ' + X.n + ' ngày sau ngày phát sinh' : 'Gửi chậm nhất trong ngày phát sinh', X.max ? 'tối đa ' + X.max + ' đơn/tháng' : '', X.tinh === 'ghi' ? 'được duyệt: không tính vi phạm, giờ công vẫn theo giờ chấm thực tế' : 'được duyệt: tính như chấm đúng giờ'].filter(Boolean).join(' · '); }
NI.toi = '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4.2 4.1-6.5 8-6.5s7 2.3 8 6.5"/>';
NI.sun = '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>';
function themeGet() { try { var t = localStorage.getItem('qtt-theme'); return (t === 'light' || t === 'dark') ? t : ''; } catch (e) { return ''; } }
function themeSet(t) { if (document.documentElement.getAttribute("data-season")) return; var de = document.documentElement, m = document.getElementById('meta-cs'); if (t === 'light' || t === 'dark') de.setAttribute('data-theme', t); else de.removeAttribute('data-theme'); if (m) m.content = t === 'light' ? 'light only' : (t === 'dark' || (window.matchMedia && window.matchMedia('(prefers-color-scheme:dark)').matches)) ? 'dark' : 'light dark'; try { if (t) localStorage.setItem('qtt-theme', t); else localStorage.removeItem('qtt-theme'); } catch (e) { } }
function themeLbl() { var _sn = document.documentElement.getAttribute("data-season"); if (_sn) return (_sn === 'alpha-birthday-2027' ? 'Sinh nhật Alpha Books' : _sn === 'tet-2027' ? 'Tết Nguyên Đán 2027' : 'Giáng sinh') + ' · Chế độ sáng đang áp dụng'; var t = themeGet(); return 'Đang chọn: ' + (t === 'dark' ? 'Tối' : t === 'light' ? 'Sáng' : 'Theo máy') + ' · chạm để đổi'; }
var _punchCtx = null;
function punchSndOn() { try { return localStorage.getItem('nv-punch-snd') !== '0'; } catch (e) { return true; } }
function ensurePunchAudio() {
  try {
    if (!punchSndOn()) return null;
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!_punchCtx) _punchCtx = new AC();
    if (_punchCtx.state === 'suspended') { var p1 = _punchCtx.resume(); if (p1 && p1.catch) p1.catch(function () {}); }
    return _punchCtx;
  } catch (e) { return null; }
}
function playPunchSound() {
  try {
    if (!punchSndOn()) return;
    var ctx = ensurePunchAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') { var p2 = ctx.resume(); if (p2 && p2.catch) p2.catch(function () {}); }
    var t0 = ctx.currentTime;
    [[880, 0, 0.08], [1318.5, 0.075, 0.14]].forEach(function (n) {
      var osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(n[0], t0 + n[1]);
      g.gain.setValueAtTime(0.0001, t0 + n[1]);
      g.gain.exponentialRampToValueAtTime(0.18, t0 + n[1] + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + n[2]);
      osc.connect(g); g.connect(ctx.destination);
      osc.start(t0 + n[1]); osc.stop(t0 + n[1] + n[2] + 0.02);
    });
  } catch (e) {}
}
function showPunchSuccess(j, onGoTab) {
  var old = document.querySelector('.nvx-punch-ov'); if (old) old.remove();
  var ov = document.createElement('div'); ov.className = 'nvx-punch-ov';
  var cachTxt = (typeof CACH !== 'undefined' && CACH[j.cach]) ? CACH[j.cach] : (j.cach || '');
  var lateHtml = '';
  if (!j.trung && j.canh_bao_muon) {
    var cb = j.canh_bao_muon, cls = cb.level === 'red' ? 'late-red' : 'warn', icon = cb.level === 'red' ? '🔴 ' : '⏱️ ';
    lateHtml = '<div class="msg ' + cls + '"><div class="late-hd">' + icon + esc(cb.title) + '</div><div>' + esc(cb.message) + '</div><div class="late-acts"><button type="button" data-late-tab="don">Xin đi muộn</button><button type="button" data-late-tab="cong">Xem bảng công</button></div></div>';
  }
  ov.innerHTML = '<div class="nvx-punch-pop" role="dialog" aria-modal="true" aria-label="Chấm công thành công">' +
    '<svg class="nvx-punch-svg" viewBox="0 0 52 52" aria-hidden="true"><circle class="c" cx="26" cy="26" r="24"/><path class="k" d="M15 27l7 7 15-15"/></svg>' +
    '<h3>' + (j.trung ? 'Đã ghi nhận lượt chấm' : 'Đã chấm công thành công') + '</h3>' +
    '<div class="nvx-punch-meta">' + fTime(j.t) + (cachTxt ? ' · ' + esc(cachTxt) : '') + '</div>' +
    '<div class="nvx-punch-sub">' + (j.loai === 'vao' ? 'Vào ca' : 'Ra ca') + (j.trung ? ' (không ghi trùng)' : '') + '</div>' +
    lateHtml +
    '<button type="button" class="btn pri full" data-punch-ok>Đóng</button>' +
    '</div>';
  document.body.appendChild(ov);
  var tmr = setTimeout(function () { if (ov.parentNode) ov.remove(); }, 2800);
  var kill = function () { clearTimeout(tmr); if (ov.parentNode) ov.remove(); };
  ov.querySelector('[data-punch-ok]').onclick = kill;
  ov.onclick = function (ev) { if (ev.target === ov) kill(); };
  ov.querySelectorAll('[data-late-tab]').forEach(function (b) {
    b.onclick = function () { kill(); if (onGoTab) onGoTab(b.getAttribute('data-late-tab')); };
  });
}
function monthQuotaInfo(st, ym) {
  ym = ym || isoVN0(st.now).slice(0, 7);
  var HS = st.hs || null, bsMax = (HS && HS.bs && +HS.bs.max) || 0;
  var bsDays = {};
  (st.bao_sai || []).forEach(function (b) { if (b.ngay && b.ngay.slice(0, 7) === ym) bsDays[b.ngay] = 1; });
  (st.gt || []).forEach(function (g) { if (g.ngay && g.ngay.slice(0, 7) === ym && (g.trang_thai === 'Chờ duyệt' || g.trang_thai === 'Đã duyệt')) bsDays[g.ngay] = 1; });
  var bsUsed = Object.keys(bsDays).length;
  var xmMax = (st.xm_cfg && +st.xm_cfg.max) || 0;
  var xmUsed = (st.xm || []).filter(function (x) { return x.ngay && x.ngay.slice(0, 7) === ym && (x.trang_thai === 'Chờ duyệt' || x.trang_thai === 'Đã duyệt'); }).length;
  return { ym: ym, mm: +ym.slice(5), bsUsed: bsUsed, bsMax: bsMax, xmUsed: xmUsed, xmMax: xmMax };
}
function quotaBadgeHtml(label, used, max, mm) {
  if (!(max > 0)) return '';
  var rem = Math.max(0, max - used), cls = rem === 0 ? 'err' : rem === 1 ? 'warn' : 'ok';
  var txt = rem === 0
    ? 'Tháng ' + mm + ': <b>Đã dùng hết ' + used + '/' + max + ' lượt ' + esc(label) + '</b>'
    : 'Tháng ' + mm + ': Đã dùng <b>' + used + '/' + max + '</b> lượt ' + esc(label) + ' (còn <b>' + rem + '</b> lượt)';
  return '<div class="nvx-qbadge ' + cls + '">' + ni(rem === 0 ? 'x' : 'clock', 16) + '<span>' + txt + '</span></div>';
}
var DON_DET = {}, DON_DET_SEQ = 0;
function donDetReg(d) {
  var k = 'd' + (++DON_DET_SEQ);
  DON_DET[k] = d;
  return k;
}
function donCcText(bg) {
  return String(bg || '').split(',').map(function (p) { var a = p.trim().split('|'); return (a[1] || a[0] || '').trim(); }).filter(Boolean).join(', ');
}
function openDonDetail(d) {
  if (!d || typeof window.openSheet !== 'function') return;
  var kind = d.kind || (d.gt ? 'gt' : d.xm ? 'xm' : d.dk ? 'dk' : (d.vao || d.ra ? 'gt' : d.kieu === 'muon' || d.kieu === 'som' ? 'xm' : d.kieu ? 'dk' : 'nghi'));
  var stCls = DS[d.trang_thai] || (d.trang_thai === 'Đã duyệt' ? 'ok' : d.trang_thai === 'Từ chối' ? 'err' : 'inf');
  var pbShort = String(d.pb || '').split(' · ').pop();
  var hdrHtml = d.ten
    ? '<div class="nvx-row" style="margin-bottom:12px"><span class="who">' + avHtml('', d.ten, 'sm') + '<span><b>' + esc(d.ten) + '</b><small>' + (pbShort ? esc(pbShort) + ' · ' : '') + 'Mã đơn: ' + esc(d.so || '–') + '</small></span></span><span class="pill ' + stCls + '">' + esc(d.trang_thai || '') + '</span></div>'
    : '<div class="nvx-row" style="margin-bottom:12px"><span class="small muted">Mã đơn: <b>' + esc(d.so || '–') + '</b></span><span class="pill ' + stCls + '">' + esc(d.trang_thai || '') + '</span></div>';
  var rows = '';
  if (kind === 'dk') {
    var dkLoai = d.loai || (d.kieu === 'tu' ? 'Tạm ứng' : d.kieu === 'ms' ? 'Đề xuất mua sắm' : d.kieu === 'lt' ? 'Làm thêm' : 'Đổi ca');
    rows += '<dt>Loại đơn</dt><dd>' + esc(dkLoai) + '</dd>';
    if (d.ngay) rows += '<dt>Ngày</dt><dd>' + THU[isoDow(d.ngay)] + ', ' + vnD(d.ngay) + '</dd>';
    if (d.kieu === 'tu') rows += '<dt>Số tiền</dt><dd><b>' + tuMoney(d.gio) + '</b>' + (d.tu ? '<small class="sub">trừ vào lương tháng ' + esc(String(d.tu).slice(5, 7) + '/' + String(d.tu).slice(0, 4)) + '</small>' : '') + '</dd>';
    else if (d.kieu === 'ms') rows += '<dt>Cần mua</dt><dd><b>' + esc(d.ca_moi || '') + '</b>' + (d.den ? ' × ' + esc(d.den) : '') + (+d.gio ? '<small class="sub">dự kiến ' + tuMoney(d.gio) + '</small>' : '') + '</dd>';
    else if (d.kieu === 'lt') rows += '<dt>Làm thêm</dt><dd>' + esc(d.tu || '') + ' – ' + esc(d.den || '') + (d.gio ? '<small class="sub">' + num(d.gio) + ' giờ</small>' : '') + '</dd>';
    else rows += '<dt>Đổi ca</dt><dd>' + esc(d.ca_cu || '–') + ' → ' + esc(d.ca_moi || '') + (d.ten_doi ? '<small class="sub">đổi với ' + esc(d.ten_doi) + '</small>' : '') + '</dd>';
    rows += '<dt>' + (d.kieu === 'lt' ? 'Công việc' : d.kieu === 'ms' ? 'Mục đích' : 'Lý do') + '</dt><dd>' + (d.ly_do ? esc(d.ly_do) : '<span class="muted" style="font-weight:500">Không ghi</span>') + '</dd>';
  } else if (kind === 'gt') {
    rows += '<dt>Loại đơn</dt><dd>Giải trình quên chấm</dd>';
    if (d.ngay) rows += '<dt>Ngày</dt><dd>' + THU[isoDow(d.ngay)] + ', ' + vnD(d.ngay) + '</dd>';
    rows += '<dt>Giờ bổ sung</dt><dd>' + ([d.vao ? 'vào ' + esc(d.vao) : '', d.ra ? 'ra ' + esc(d.ra) : ''].filter(Boolean).join(' · ') || '–') + '</dd>';
    rows += '<dt>Lý do</dt><dd>' + (d.ly_do ? esc(d.ly_do) : '<span class="muted" style="font-weight:500">Không ghi</span>') + '</dd>';
    rows += '<dt>Ảnh minh chứng</dt><dd>' + (+d.anh ? gtImgsS(d) : '<span class="muted" style="font-weight:500">Không kèm ảnh</span>') + '</dd>';
  } else if (kind === 'xm') {
    var mu = d.kieu === 'muon';
    rows += '<dt>Loại đơn</dt><dd>' + esc(d.loai || (mu ? 'Xin đi muộn' : 'Xin về sớm')) + '</dd>';
    if (d.ngay) rows += '<dt>Ngày</dt><dd>' + THU[isoDow(d.ngay)] + ', ' + vnD(d.ngay) + '</dd>';
    rows += '<dt>' + (mu ? 'Dự kiến đến' : 'Dự kiến về') + '</dt><dd>' + esc(d.gio || '–') + (d.phut ? '<small class="sub">' + (mu ? 'muộn ' : 'sớm ') + d.phut + ' phút</small>' : '') + '</dd>';
    rows += '<dt>Lý do</dt><dd>' + (d.ly_do ? esc(d.ly_do) : '<span class="muted" style="font-weight:500">Không ghi</span>') + '</dd>';
  } else {
    var ccTxt = donCcText(d.ban_giao);
    rows += '<dt>Loại đơn</dt><dd>' + esc(d.loai || 'Nghỉ phép') + '</dd>';
    rows += '<dt>Thời gian</dt><dd><span class="nw">' + vnD(d.tu) + '</span>' + (d.den && d.den !== d.tu ? ' – <span class="nw">' + vnD(d.den) + '</span>' : '') + (d.buoi ? '<small class="sub">Nửa ngày – buổi ' + (d.buoi === 'S' ? 'sáng' : 'chiều') + '</small>' : d.so_ngay ? '<small class="sub">' + num(d.so_ngay) + ' ngày</small>' : '') + '</dd>';
    if (d.ke_hoach) rows += '<dt>Kế hoạch CV</dt><dd>' + esc(d.ke_hoach) + '</dd>';
    rows += '<dt>Lý do</dt><dd>' + (d.ly_do ? esc(d.ly_do) : '<span class="muted" style="font-weight:500">Không ghi</span>') + '</dd>';
    rows += '<dt>Tiếp nhận TT</dt><dd>' + (ccTxt ? esc(ccTxt) : '<span class="muted" style="font-weight:500">Không chọn</span>') + '</dd>';
  }
  if (d.tao) rows += '<dt>Ngày gửi</dt><dd>' + fDate(d.tao) + ' · ' + fTime(d.tao) + '</dd>';
  if (d.nguoi_duyet) {
    var ndLbl = d.trang_thai === 'Chờ duyệt' ? 'Người được duyệt' : d.trang_thai === 'Từ chối' ? 'Người từ chối' : 'Người duyệt';
    rows += '<dt>' + ndLbl + '</dt><dd>' + esc(d.nguoi_duyet) + '</dd>';
  }
  if (d.ngay_duyet) rows += '<dt>Ngày xử lý</dt><dd>' + vnD(d.ngay_duyet) + '</dd>';
  if (d.ly_do_tc) rows += '<dt>Lý do từ chối</dt><dd class="bad-t">' + esc(d.ly_do_tc) + '</dd>';
  window.openSheet('Chi tiết đơn', hdrHtml + '<dl class="kv2">' + rows + '</dl>');
}
function bpXongItem(d) {
  var stCls = d.trang_thai === 'Đã duyệt' ? 'ok' : d.trang_thai === 'Chuyển HCNS' ? 'inf' : 'err';
  var sub = '';
  if (d.kind === 'bs' || d.bs) {
    sub = 'Báo sai công · ' + vnD(d.ngay).slice(0, 5);
  } else if (d.kind === 'dk' || d.dk) {
    sub = esc(d.loai || (d.kieu === 'tu' ? 'Tạm ứng' : d.kieu === 'ms' ? 'Mua sắm' : d.kieu === 'lt' ? 'Làm thêm' : 'Đổi ca')) + ' · ' + vnD(d.ngay).slice(0, 5) +
      (d.kieu === 'tu' ? ' · ' + tuMoney(d.gio) : d.kieu === 'ms' ? ' · ' + esc(d.ca_moi) + (d.den ? ' × ' + esc(d.den) : '') : d.kieu === 'lt' ? ' · ' + esc(d.tu) + '–' + esc(d.den) + ' (' + num(d.gio) + 'g)' : ' · ' + esc(d.ca_cu || '–') + ' → ' + esc(d.ca_moi));
  } else if (d.kind === 'gt' || d.gt) {
    sub = 'Giải trình quên chấm · ' + vnD(d.ngay).slice(0, 5) + ' · ' + [d.vao ? 'vào ' + esc(d.vao) : '', d.ra ? 'ra ' + esc(d.ra) : ''].filter(Boolean).join(', ');
  } else if (d.kind === 'xm' || d.xm) {
    sub = esc(d.loai || (d.kieu === 'muon' ? 'Đi muộn' : 'Về sớm')) + ' · ' + vnD(d.ngay).slice(0, 5) + ' · ' + esc(d.gio || '') + (d.phut ? ' (' + d.phut + ' phút)' : '');
  } else {
    sub = esc(d.loai || 'Nghỉ phép') + ' · ' + vnD(d.tu).slice(0, 5) + (d.den && d.den !== d.tu ? ' – ' + vnD(d.den).slice(0, 5) : '') + (d.buoi ? ' · buổi ' + (d.buoi === 'S' ? 'sáng' : 'chiều') : d.so_ngay ? ' · ' + num(d.so_ngay) + ' ngày' : '');
  }
  var dk = donDetReg(d);
  return '<div class="it top nvx-don tap" data-dondet="' + dk + '" tabindex="0" role="button"><span class="tx"><span class="hdr"><b>' + esc(d.ten || d.ma) + '</b><span class="pill ' + stCls + '">' + esc(d.trang_thai) + '</span></span>' +
    '<small>' + sub + '</small>' +
    (d.ly_do ? '<small><b>Lý do:</b> ' + esc(d.ly_do) + '</small>' : '') +
    '<small>' + (d.trang_thai === 'Đã duyệt' ? 'Người duyệt: ' : d.trang_thai === 'Chuyển HCNS' ? 'Người chuyển: ' : 'Người từ chối: ') + '<b>' + esc(d.nguoi_duyet || '') + '</b>' + (d.ngay_duyet ? ' · ' + vnD(d.ngay_duyet) : '') + '</small>' +
    (d.ly_do_tc ? '<small class="' + (d.trang_thai === 'Từ chối' ? 'bad-t' : 'muted') + '">' + (d.trang_thai === 'Từ chối' ? 'Lý do từ chối: ' : 'Ghi chú: ') + esc(d.ly_do_tc) + '</small>' : '') +
    '<span class="don-card-ft"><span class="don-det-lnk">Xem chi tiết</span>' + anLink(d.so) + '</span></span></div>';
}
function ni(k, s) { return '<svg width="' + (s || 22) + '" height="' + (s || 22) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + NI[k] + '</svg>'; }
function initials(n) { var p = String(n || '').trim().split(/\s+/); return ((p.length > 1 ? p[0].charAt(0) : '') + (p[p.length - 1] || '').charAt(0)).toUpperCase(); }
// 11/11 18:19 anh: chức danh có phần ghi chú trong ngoặc → xuống dòng riêng, viết hoa chữ đầu (Kế toán trưởng / (Kiêm hành chính – nhân sự từ …))
function cdFmt(t) { t = String(t || '').trim(); var m = /^(.+?)\s*\((.+)\)\s*$/.exec(t); if (!m) return esc(t); return esc(m[1]) + '<span class="cdx">(' + esc(m[2].charAt(0).toUpperCase() + m[2].slice(1)) + ')</span>'; }
// 11/11 18:29 anh: mọi ô ngày nhập theo dd/mm/yyyy (giống Phần mềm nhân sự): khung dd/mm/yyyy hiện sẵn, đủ 2 số tự sang phần sau, dán được 24/10/2026, 24102026, 2026-10-24; nút lịch để chọn bằng bảng lịch
function vnDateBox(id, iso) { return '<span class="nvx-date"><input type="text" id="' + id + '" inputmode="numeric" autocomplete="off" placeholder="dd/mm/yyyy" maxlength="10" value="' + (iso ? vnD(iso) : '') + '"><span class="dmask" aria-hidden="true"></span><button type="button" class="cal" aria-hidden="true" tabindex="-1">' + ni('lich', 17) + '</button><input type="date" class="pk" aria-label="Chọn ngày trên lịch"></span>'; }
function vnIso(v) { var m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(String(v || '').trim()); if (!m) return ''; var iso = m[3] + '-' + m[2] + '-' + m[1], d = new Date(iso + 'T00:00:00Z'); return isNaN(d) || d.toISOString().slice(0, 10) !== iso ? '' : iso; }
function vnDateFmt(raw, del) {
  var p2 = function (n) { return (n < 10 ? '0' : '') + n; }, iso = /^\s*(\d{4})-(\d{1,2})-(\d{1,2})\s*$/.exec(raw); if (iso) return p2(+iso[3]) + '/' + p2(+iso[2]) + '/' + iso[1];
  var seg = ['', '', ''], i = 0, max = [2, 2, 4];
  for (var k = 0; k < raw.length; k++) { var ch = raw.charAt(k);
    if (/\d/.test(ch)) { if (seg[i].length >= max[i]) { if (i < 2) i++; else continue; } if (!seg[i].length && ((i === 0 && +ch > 3) || (i === 1 && +ch > 1))) { seg[i] = '0' + ch; if (i < 2) i++; continue; } seg[i] += ch; if (i < 2 && seg[i].length === max[i] && k < raw.length - 1) i++; }
    else if (/[\/.\-\s]/.test(ch) && i < 2 && seg[i].length) { if (seg[i].length === 1) seg[i] = '0' + seg[i]; i++; } }
  var o = seg[0]; if (seg[0].length === 2 && (seg[1] || i >= 1 || !del)) o += '/'; if (seg[1] || i >= 1) { o += seg[1]; if (seg[1].length === 2 && (seg[2] || i >= 2 || !del)) o += '/'; } if (seg[2]) o += seg[2]; return o;
}
function vnDateBind(box) {
  var el = box.querySelector('input:not(.pk)'), mk = box.querySelector('.dmask'), pk = box.querySelector('.pk'), T = 'dd/mm/yyyy';
  var paint = function () { mk.innerHTML = '<i>' + esc(el.value) + '</i>' + T.slice(el.value.length); };
  el.addEventListener('focus', paint);
  el.addEventListener('input', function (e) { var atEnd = el.selectionStart === el.value.length, del = e && e.inputType && e.inputType.indexOf('delete') === 0; if (atEnd) el.value = vnDateFmt(el.value, del); else el.value = el.value.replace(/[^\d\/]/g, '').slice(0, 10); if (atEnd) try { el.setSelectionRange(el.value.length, el.value.length); } catch (x) { } el.classList.toggle('bad', el.value.length === 10 && !vnIso(el.value)); paint(); });
  el.addEventListener('blur', function () { if (/^\d\/\d{1,2}\/\d{4}$|^\d{1,2}\/\d\/\d{4}$/.test(el.value)) { var p = el.value.split('/'); el.value = ('0' + p[0]).slice(-2) + '/' + ('0' + p[1]).slice(-2) + '/' + p[2]; } el.classList.toggle('bad', !!el.value && !vnIso(el.value)); });
  var syncPk = function () { pk.value = vnIso(el.value) || ''; };
  var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  pk.addEventListener('pointerdown', syncPk);
  pk.addEventListener('touchstart', syncPk, { passive: true });
  pk.addEventListener('focus', syncPk);
  pk.addEventListener('click', function () {
    syncPk();
    if (!isIOS && pk.showPicker) { try { pk.showPicker(); } catch (x) { } }
  });
  pk.addEventListener('change', function () { if (pk.value) { el.value = vnD(pk.value); el.classList.remove('bad'); paint(); el.dispatchEvent(new Event('change')); } });
}
function givenOf(n) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || ''; }
function isoAdd(iso, k) { var d = new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) + k * 864e5); return d.toISOString().slice(0, 10); }
function isoDow(iso) { return new Date(Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10))).getUTCDay(); }
function ymAdd(ym, k) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + k; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + (m < 9 ? '0' : '') + (m + 1); }
function ymDays(ym) { return new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7), 0)).getUTCDate(); }
/* 10/12/2026 (1.0.11 – góp ý "Kế toán", Bảng ghim 08/12): người duyệt thấy quỹ phép năm của người gửi, số ngày đã nghỉ năm nay theo loại, 3 đơn gần nhất */
function dqpHtml(d) {
  if (!d || d.dk || d.gt || d.xm) return ''; var q = d.qp, n = +d.so_ngay || +d.so_uoc || 0, pn = /phép năm/i.test(d.loai || ''), h = '', L = d.ls || {}, G = d.gan || [], curY = +vp(Date.now()).y, qOld = q && q.nam && +q.nam !== curY, tonC = q && q.ton && +q.ton.con > 0 ? +q.ton.con : 0;
  if (q && pn) h += '<div class="dqp-k"><div><b>' + num(q.con) + (q.tong != null ? '<small>/' + num(q.tong) + '</small>' : '') + '</b><span>' + (qOld ? 'Phép năm ' + q.nam + ' (chưa đồng bộ ' + curY + ')' : 'Phép năm hiện có' + (tonC ? ' · gồm ' + num(tonC) + ' tồn' : '')) + '</span></div>' + (n ? '<div class="' + (q.con - n < 0 ? 'bad' : '') + '"><b>' + num(q.con - n) + '</b><span>Sau khi duyệt (−' + num(n) + ' ngày)</span></div>' : '') + (+q.cho ? '<div><b>' + num(q.cho) + '</b><span>Chờ duyệt khác</span></div>' : '') + '</div>' + (n && q.con - n < 0 ? '<p class="dqp-w bad-t">Vượt quỹ phép năm ' + num(n - q.con) + ' ngày.</p>' : '');
  else if (pn && !q) h += '<p class="dqp-n muted">Người này không tính phép năm hoặc chưa có quỹ phép.</p>';
  var ks = Object.keys(L); if (ks.length) h += '<p class="dqp-n"><span class="muted">Đã nghỉ năm nay:</span> ' + ks.map(function (k) { return esc(k.replace(/^Nghỉ /, '')) + ' <b>' + num(L[k]) + '</b>'; }).join(' · ') + '</p>';
  else h += '<p class="dqp-n muted">Năm nay chưa có ngày nghỉ được duyệt.</p>';
  if (G.length) h += '<ul class="dqp-g">' + G.map(function (g) { return '<li><span class="nw">' + vnD(g.tu).slice(0, 5) + (g.den !== g.tu ? '–' + vnD(g.den).slice(0, 5) : '') + '</span> ' + esc(g.loai) + (g.buoi ? ' · nửa ngày' : g.so_ngay ? ' · ' + num(g.so_ngay) + ' ngày' : '') + '</li>'; }).join('') + '</ul>';
  return '<div class="dqp">' + h + '</div>';
}
function tuMoney(v) { return Math.round(+v || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' đ'; } // 1.0.12
function num(v, d) { var x = Math.round((+v || 0) * (d == null ? 10 : Math.pow(10, d))) / (d == null ? 10 : Math.pow(10, d)); return String(x).replace('.', ','); }
function scr() { return document.querySelector('.nvx-scr'); }
function scrTop(y) { var s = scr(); if (s && s.scrollHeight > s.clientHeight + 2 && getComputedStyle(s).overflowY !== 'visible') s.scrollTop = y || 0; else window.scrollTo(0, y || 0); }
function scrY() { var s = scr(); return s && getComputedStyle(s).overflowY !== 'visible' ? s.scrollTop : window.scrollY; }
// ---- ảnh đại diện: bản chính thức lưu trên máy chủ; bản thử (dùng chung) chỉ lưu trên máy này
function myAv(st) { if (DEMO) return ls('nv-anh-' + st.me.ma) || ''; return st.me.anh ? '/api/anh?ma=' + encodeURIComponent(st.me.ma) + '&v=' + st.me.anh : ''; }
function avHtml(src, ten, cls) { return '<span class="nvx-avi ' + (cls || '') + '">' + (src ? '<img src="' + esc(src) + '" alt="">' : esc(initials(ten))) + '</span>'; }
// ---- ký hiệu công: loại → màu (theo Thiết lập chấm công của phần mềm)
var KT_DEF = { 'X': 'work', 'X/2': 'work', 'CT': 'work', 'TB': 'work', 'P': 'paid', 'R': 'paid', 'L': 'hol', 'Ô': 'bh', 'TS': 'bh', 'KL': 'unpaid', 'KP': 'unpaid', 'N': 'off', '?': 'miss', '…': 'now' };
var KT_TXT = { work: 'Đi làm', paid: 'Nghỉ có lương', hol: 'Lễ, tết', bh: 'Nghỉ hưởng BHXH', unpaid: 'Nghỉ không lương', off: 'Nghỉ (lịch)', miss: 'Thiếu lượt chấm', now: 'Đang trong ca' };
function khMap(HS) { var o = {}; Object.keys(KH).forEach(function (k) { o[k] = [k, KH[k], KT_DEF[k] || 'other']; }); ((HS && HS.kh) || []).forEach(function (x) { o[String(x[0]).toUpperCase()] = [x[0], x[1], x[2] || 'other']; }); return o; }
function kType(K, code, L) { if (!code) return ''; if (String(code).indexOf('·') > 0) { var tp = String(code).split('·').map(function (x) { return kType(K, x, L); }); return tp[0] === tp[1] ? tp[0] : tp.indexOf('work') >= 0 ? 'work' : tp[0] || tp[1]; } /* 01/12/2026 1.0.6: ô tách buổi sáng·chiều */ var c = String(code).toUpperCase(); if (K[c]) return K[c][2]; if (KT_DEF[c]) return KT_DEF[c]; if (L && L.ca && String(code).split('+').every(function (id) { return L.ca.some(function (x) { return x.id === id; }); })) return 'work'; return /^[A-ZĐ](\+[A-ZĐ])*$/.test(c) ? 'work' : 'other'; }
// ---- ngày làm việc trong tháng theo lịch làm của người đó (tuần làm việc + lễ tết phần mềm gửi)
function leMap(HS) { var o = {}; ((HS && HS.le) || []).forEach(function (x) { o[x.d] = x.t; }); return o; }
function isoMon(iso) { return isoAdd(iso, -((isoDow(iso) + 6) % 7)); }
function isWorkDow(lich, iso) {
  var tu = (lich && lich.tuan) || [1, 2, 3, 4, 5], dw = isoDow(iso);
  if (tu.indexOf(dw) < 0) return false;
  var ct = (lich && lich.ct) || [];
  if (ct.indexOf(dw) >= 0 && lich && lich.moc) {
    var w = Math.round((Date.parse(isoMon(iso)) - Date.parse(isoMon(lich.moc))) / 604800000);
    return ((w % 2) + 2) % 2 === 0;
  }
  return true;
}
function workDays(HS, ym) { var n = 0, LE = leMap(HS), lich = HS && HS.lich; for (var d = 1; d <= ymDays(ym); d++) { var iso = ym + '-' + (d < 10 ? '0' : '') + d; if (isWorkDow(lich, iso) && !LE[iso]) n++; } return n; }
function chuanOf(HS, ym, dl) { if (dl && dl.chuan != null) return dl.chuan; return workDays(HS, ym); } // 30/11/2026 1.0.6: ưu tiên công chuẩn phần mềm gửi kèm bảng công (đúng ca, ngày làm cách tuần, đã trừ lễ tết); dự phòng: tự đếm theo tuần, trừ lễ tết
function liveCongInfo(st, HS, c, iso) {
  var dl = (c && c.du_lieu) || {}, dd = iso.slice(8), k = (dl.ngay || {})[dd] || '', ct = (dl.ct || {})[dd];
  var ps = (st.thang || []).filter(function (r) { return fDate(r.t) === vnD(iso); });
  var psV = ps.filter(function (r) { return r.loai === 'vao'; }).sort(function (a, b) { return a.t - b.t; })[0];
  var psR = ps.filter(function (r) { return r.loai === 'ra'; }).sort(function (a, b) { return a.t - b.t; }).pop();
  var pv0 = psV ? fTime(psV.t) : '', pr0 = psR ? fTime(psR.t) : '', gtPs = ps.some(function (r) { return r.cach === 'gt'; });
  var curYm = vp(st.now).y + '-' + vp(st.now).m;
  var hasNew = !!(c && dl.tam && (c.ym === curYm || gtPs) && ps.length && ((pv0 && pv0 !== (ct ? ct[0] : '')) || (pr0 && pr0 !== (ct ? ct[1] : ''))));
  var kLive = k, delta = 0;
  if (hasNew && pv0 && pr0 && psR.t > psV.t && (!ct || !ct[0] || !ct[1]) && (!k || k === 'X/2' || k === '?' || k === '…') && !dl.theo_gio) {
    var L = st.lich, sxC = L && HS && HS.lich && HS.lich.sx;
    var isNua = !sxC && ((HS && HS.lich && HS.lich.nua) || []).indexOf(isoDow(iso)) >= 0;
    var hasBuoi = (st.don || []).some(function (d) { return d.trang_thai === 'Đã duyệt' && d.buoi && iso >= d.tu && iso <= d.den; });
    if (!isNua && !hasBuoi && (psR.t - psV.t) >= 4 * 3600e3) { kLive = 'X'; delta = k === 'X/2' ? 0.5 : 1; }
  }
  return { k: kLive, kRaw: k, ct: ct, ps: ps, pv0: pv0, pr0: pr0, choDb: hasNew, gtPs: gtPs, delta: delta };
}
// ---- số liệu tháng đang chạy
function monthStats(st, HS, HSo) {
  var now = vp(st.now), ym = now.y + '-' + now.m, C = st.cong || [], tam = C.filter(function (c) { return c.ym === ym; })[0] || null, dl = tam ? tam.du_lieu : null, gio = null;
  if (dl && dl.gio != null) gio = dl.gio; else if (dl && dl.ct) { gio = 0; Object.keys(dl.ct).forEach(function (k) { gio += +dl.ct[k][4] || 0; }); }
  if (gio == null) { var by = {}; (st.thang || []).forEach(function (r) { var k = fDate(r.t), o = by[k] = by[k] || {}; if (r.loai === 'vao' && !o.a) o.a = r.t; if (r.loai === 'ra') o.b = r.t; }); gio = 0; Object.keys(by).forEach(function (k) { var o = by[k]; if (o.a && o.b && o.b > o.a) gio += Math.min(8, Math.max(0, (o.b - o.a) / 36e5 - 1)); }); }
  var chuan = chuanOf(HS, ym, dl), tt = dl && dl.tam && dl.luong ? dl.luong : null, Lg = (HS && HS.luong) || (HSo.bl ? { lcb: HSo.bl.lcb, pc: HSo.bl.pc } : null), est = null, sx = HS && HS.lich && HS.lich.sx;
  if (tt) est = +tt.tn || 0; else if (Lg && chuan) { var full = (+Lg.lcb || 0) + (+Lg.pc || 0); est = sx ? full / (chuan * 8) * gio : full * Math.min(1, Math.max(0, ((dl && dl.huong) || 0) - ((dl && dl.le) || 0)) / chuan); } /* 01/12/2026: công chuẩn đã trừ lễ → không cộng lễ vào công hưởng lương (như Bảng lương) */
  var qp = (HS && HS.qp) || HSo.qp || null;
  return { ym: ym, tam: tam, dl: dl, gio: gio, tc: dl ? dl.tc || 0 : 0, chuan: chuan, est: est, sx: sx, qp: qp, tt: tt };
}
function nvTask(tab, ic, tone, title, sub, extra) { return '<button type="button" class="nvx-task" data-tab="' + tab + '"' + (extra || '') + '><span class="ti ' + tone + '">' + ni(ic, 20) + '</span><span class="tx"><b>' + title + '</b><small>' + sub + '</small></span>' + ni('go', 18) + '</button>'; }
// ---- cảnh nền lời chào: đồi, nắng / trăng theo giờ (vẽ bằng SVG, nhẹ, không tải ảnh ngoài)
function heroScene(h) {
  var night = h >= 18 || h < 5,
      sunX = night ? 245 : 275 + Math.max(0, Math.min(1, (h - 6) / 12)) * 75,
      sunY = night ? 34 : 55 - Math.sin(Math.PI * Math.max(0, Math.min(1, (h - 6) / 12))) * 22;
  return '<svg class="nvx-scene" viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
    (night ? '<g fill="#fff" opacity=".55"><circle cx="40" cy="30" r="1.2"/><circle cx="120" cy="18" r="1"/><circle cx="190" cy="40" r="1.3"/><circle cx="315" cy="22" r="1"/><circle cx="275" cy="14" r="1.1"/></g><circle cx="' + sunX + '" cy="' + sunY + '" r="15" fill="#F4F1DE" opacity=".88"/><circle cx="' + (sunX + 7) + '" cy="' + (sunY - 5) + '" r="13" fill="#4A200E"/>'
      : '<circle cx="' + sunX + '" cy="' + sunY + '" r="34" fill="#F6E7B0" opacity=".2"/><circle cx="' + sunX + '" cy="' + sunY + '" r="16" fill="#F9E9A8" opacity=".8"/>') +
    '<path d="M0 150 C70 118 130 128 200 140 C270 152 330 118 400 128 V220 H0Z" fill="#fff" opacity=".07"/><path d="M0 178 C80 150 150 168 230 172 C300 176 350 156 400 160 V220 H0Z" fill="#fff" opacity=".09"/>' +
    '<g fill="#fff" opacity=".12"><path d="M340 120c0-16 12-30 30-30 0 18-12 30-30 30z"/><path d="M352 108l14-14"/></g></svg>';
}
/* 16/11/2026 (anh 10:08): phần chào ở giao diện máy tính to hơn, hình nền đẹp hơn – cảnh đồi nhiều lớp, mặt trời/trăng theo giờ, mây, chim, hàng cây */
function heroSceneDk(h) {
  var night = h >= 18 || h < 5, t = Math.max(0, Math.min(1, (h - 6) / 12)), sx = night ? 760 : 580 + t * 240, sy = night ? 66 : 132 - Math.sin(Math.PI * t) * 78; // mặt trời đi giữa khung, không đè chữ chào và đồng hồ
  var sky = night ? '<g fill="#fff">' + [[90, 40, 1.6], [210, 90, 1.2], [330, 30, 1.4], [470, 70, 1], [560, 24, 1.5], [690, 60, 1.1], [820, 30, 1.3], [900, 96, 1], [1130, 44, 1.4], [760, 120, 1], [1060, 130, 1.1]].map(function (a) { return '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="' + a[2] + '" opacity=".7"/>'; }).join('') + '</g><circle cx="' + sx + '" cy="' + sy + '" r="58" fill="#F4F1DE" opacity=".08"/><circle cx="' + sx + '" cy="' + sy + '" r="30" fill="#F4F1DE" opacity=".95"/><circle cx="' + (sx + 13) + '" cy="' + (sy - 9) + '" r="26" fill="#25402A"/>'
    : '<circle cx="' + sx + '" cy="' + sy + '" r="130" fill="#FFF3C4" opacity=".14"/><circle cx="' + sx + '" cy="' + sy + '" r="74" fill="#FFF0B8" opacity=".2"/><circle cx="' + sx + '" cy="' + sy + '" r="38" fill="#FFF2BF" opacity=".95"/>' +
      '<g fill="#fff"><ellipse cx="560" cy="64" rx="70" ry="15" opacity=".16"/><ellipse cx="610" cy="54" rx="42" ry="14" opacity=".16"/><ellipse cx="900" cy="104" rx="80" ry="13" opacity=".12"/><ellipse cx="300" cy="44" rx="56" ry="11" opacity=".1"/></g>' +
      '<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" opacity=".55"><path d="M760 88q8-8 16 0q8-8 16 0"/><path d="M800 70q6-6 12 0q6-6 12 0"/><path d="M732 110q5-5 10 0q5-5 10 0"/></g>';
  var tree = function (x, y, k) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')"><rect x="-2" y="0" width="4" height="16" fill="#1F3A1B" opacity=".55"/><path d="M0-38C14-30 18-14 12-2H-12C-18-14-14-30 0-38Z" fill="#1F3A1B" opacity=".5"/></g>'; };
  return '<svg class="nvx-scene dk-scene" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + sky +
    '<path d="M0 190 C140 150 260 168 380 176 C520 186 620 140 760 150 C900 160 1020 124 1200 136 V300 H0Z" fill="#fff" opacity=".07"/>' +
    '<path d="M0 222 C160 196 300 214 440 214 C600 214 700 186 860 194 C1000 202 1100 182 1200 186 V300 H0Z" fill="#fff" opacity=".08"/>' +
    [[600, 212, .9], [632, 208, .7], [700, 214, 1.05], [735, 210, .75], [770, 214, .85]].map(function (a) { return tree(a[0], a[1], a[2]); }).join('') +
    '<path d="M0 252 C200 236 360 256 540 250 C720 244 860 230 1020 238 C1100 242 1160 236 1200 234 V300 H0Z" fill="#000" opacity=".08"/></svg>';
}
// 16/11: giữ cụm từ tiếng Việt không bị ngắt dòng giữa chừng (anh dặn 27/10)
var NB_W = ['Trưởng bộ phận', 'Giám đốc', 'Kế toán lương', 'quản trị', 'nhân sự', 'bộ phận', 'đơn nghỉ', 'bảng công', 'đi làm', 'hôm nay', 'quy trình', 'kỹ năng', 'máy tính', 'điện thoại', 'tiến độ', 'công việc', 'khóa học', 'hội nhập', 'đào tạo', 'nội bộ', 'hệ thống', 'năng lượng', 'làm việc', 'nghỉ trưa', 'hiệu quả', 'nghỉ ngơi', 'chăm chỉ', 'buổi chiều', 'công ty', 'tự lưu', 'rảnh rỗi', 'hoàn thành', 'bắt buộc', 'được giao', 'thật tốt'];
function nbw(t) { NB_W.forEach(function (w) { t = t.split(w).join(w.replace(/ /g, '\u00a0')); var W = w.charAt(0).toUpperCase() + w.slice(1); t = t.split(W).join(W.replace(/ /g, '\u00a0')); }); return t; }
function heroSub(h) { return h < 11 ? 'Chúc bạn một ngày làm việc nhiều năng lượng.' : h < 14 ? 'Nhớ nghỉ trưa đủ giấc để buổi chiều làm việc hiệu quả nhé.' : h < 18 ? 'Cố lên, sắp xong một ngày làm việc rồi.' : 'Cảm ơn bạn vì một ngày làm việc chăm chỉ. Nghỉ ngơi thật tốt nhé.'; }
/* ===== 13/11/2026 (0.8.1) – giao diện MÁY TÍNH cho app nhân viên: người dùng chọn xem dạng máy tính hoặc điện thoại (nhớ trên máy) ===== */
var LAST_ST = null;
function dkCan() { return window.innerWidth >= 900 && !isMobile(); }
function dkOn() { return dkCan() && ls('nv-view') !== 'mb'; }
function dkSet(v) { ls('nv-view', v); if (LAST_ST) nvView(LAST_ST); window.scrollTo(0, 0); }
(function () { var was = null; window.addEventListener('resize', function () { var now = dkCan(); if (was === null) was = now; if (now !== was) { was = now; if (LAST_ST && $('.nvx-wrap')) nvView(LAST_ST); } }); })();
/* ===== 13/11/2026 (0.8.1) – mục Quản trị: người được cấp quyền quản trị mở trang quản trị nhân sự ngay từ app, không phải đăng nhập lại ===== */
function qtOpen(st, btn) {
  var dk = dkOn();
  if (DEMO) { var u = HRM + '?vai=' + encodeURIComponent(st.me.qt.r) + '&ma=' + encodeURIComponent(st.me.ma); if (dk) window.open(u, '_blank', 'noopener'); else location.href = u; return; }
  var w = dk ? window.open('', '_blank') : null; if (btn) btn.disabled = true;
  api('/api/qt/mo', {}).then(function (j) {
    if (btn) btn.disabled = false;
    if (!j.ok) { if (w) w.close(); var g = $('#gmsg'); if (g) g.innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; else alert(j.loi); return; }
    if (w) { w.opener = null; w.location.href = j.url; } else location.href = j.url;
  });
}
function qtItem(st, cls) { if (!st.me || !st.me.qt) return ''; return '<button type="button" class="' + cls + '" data-qt><span class="' + (cls === 'it' ? 'ic c7' : 'ti qt') + '">' + ni('qt', cls === 'it' ? 18 : 20) + '</span><span class="tx"><b>Quản trị</b><small>' + nbw('Mở trang quản trị nhân sự · ' + esc(st.me.qt.t || '')) + '</small></span>' + ni('go', cls === 'it' ? 16 : 18) + '</button>'; }
function mkRule(pw) { if (pw.length < 8) return 'Mật khẩu cần ít nhất 8 ký tự.'; if (!/[A-Za-zÀ-ỹ]/.test(pw) || !/\d/.test(pw)) return 'Mật khẩu cần có cả chữ và số.'; return ''; }
// mật khẩu tạm do quản trị viên cấp → phải đổi trước khi dùng app (mật khẩu mới dùng chung cho app và trang quản trị)
function mkDoiView(st) {
  DEMO = !!st.demo;
  app.innerHTML = '<div class="wrap" style="padding-top:max(24px,8vh)"><div class="card"><h2 style="font-size:20px">Đặt mật khẩu của bạn</h2>' +
    '<p class="muted small">Xin chào <b>' + esc(st.me.ten) + '</b>. Tài khoản của bạn có quyền quản trị nên đăng nhập bằng mật khẩu. Mật khẩu vừa dùng là mật khẩu tạm, hãy đặt mật khẩu của riêng bạn. Mật khẩu mới dùng cho cả app này và trang quản trị.</p>' +
    '<label class="lbl" for="mk-cu">Mật khẩu tạm</label>' + pwField('<input id="mk-cu" type="password" autocomplete="current-password">') +
    '<label class="lbl" for="mk-moi">Mật khẩu mới (từ 8 ký tự, có chữ và số)</label>' + pwField('<input id="mk-moi" type="password" autocomplete="new-password">') +
    '<label class="lbl" for="mk-lai">Nhập lại mật khẩu mới</label>' + pwField('<input id="mk-lai" type="password" autocomplete="new-password">') +
    '<div style="margin-top:14px"><button class="btn pri full" id="mk-go">Lưu mật khẩu</button></div><div id="out"></div>' +
    '<p class="hint"><a href="#" id="mk-out">Đăng xuất</a></p></div>' + foot() + '</div>';
  $('#mk-go').onclick = function () {
    var b = $('#mk-moi').value, e = mkRule(b); if (!e && b !== $('#mk-lai').value) e = 'Hai lần nhập mật khẩu mới chưa khớp.'; if (e) { $('#out').innerHTML = '<div class="msg err">' + esc(e) + '</div>'; return; }
    this.disabled = true; api('/api/doi-pin', { cu: $('#mk-cu').value, moi: b }).then(function (j) { $('#mk-go').disabled = false; if (!j.ok) { $('#out').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; } boot('<div class="msg ok">Đã lưu mật khẩu mới.</div>'); });
  };
  $('#mk-out').onclick = function (e) { e.preventDefault(); api('/api/dang-xuat', { vai: 'nv' }).then(function () { boot(); }); };
}
// 11/12/2026: mã PIN tạm do HR/hệ thống cấp → bắt buộc đổi ngay lần đăng nhập đầu tiên
function pinDoiView(st) {
  DEMO = !!st.demo;
  app.innerHTML = '<div class="wrap" style="padding-top:max(24px,8vh)"><div class="card"><h2 style="font-size:20px">Đổi mã PIN của bạn</h2>' +
    '<p class="muted small">Xin chào <b>' + esc(st.me.ten) + '</b>. Mã PIN bạn vừa dùng là mã PIN tạm (có hiệu lực trong 48 giờ). Vui lòng đặt mã PIN mới của riêng bạn trước khi sử dụng app.</p>' +
    '<label class="lbl" for="pin-cu">Mã PIN tạm hiện tại</label>' + pwField('<input id="pin-cu" type="password" inputmode="numeric" maxlength="8" autocomplete="current-password">') +
    '<label class="lbl" for="pin-moi">Mã PIN mới (4–8 chữ số)</label>' + pwField('<input id="pin-moi" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password">') +
    '<label class="lbl" for="pin-lai">Nhập lại mã PIN mới</label>' + pwField('<input id="pin-lai" type="password" inputmode="numeric" maxlength="8" autocomplete="new-password">') +
    '<div style="margin-top:14px"><button class="btn pri full" id="pin-go">Lưu mã PIN mới</button></div><div id="out"></div>' +
    '<p class="hint"><a href="#" id="pin-out">Đăng xuất</a></p></div>' + foot() + '</div>';
  $('#pin-go').onclick = function () {
    var a = $('#pin-cu').value.trim(), b = $('#pin-moi').value.trim(), c = $('#pin-lai').value.trim();
    if (!/^\d{4,8}$/.test(b)) { $('#out').innerHTML = '<div class="msg err">Mã PIN mới cần 4–8 chữ số.</div>'; return; }
    if (b === a) { $('#out').innerHTML = '<div class="msg err">Mã PIN mới cần khác mã PIN tạm đang dùng.</div>'; return; }
    if (b !== c) { $('#out').innerHTML = '<div class="msg err">Hai lần nhập mã PIN mới chưa khớp.</div>'; return; }
    this.disabled = true; api('/api/doi-pin', { cu: a, moi: b }).then(function (j) { $('#pin-go').disabled = false; if (!j.ok) { $('#out').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; } boot('<div class="msg ok">Đã lưu mã PIN mới.</div>'); });
  };
  $('#pin-out').onclick = function (e) { e.preventDefault(); api('/api/dang-xuat', { vai: 'nv' }).then(function () { boot(); }); };
}
var ALPHA_LOGO = "data:image/webp;base64,UklGRlIMAABXRUJQVlA4WAoAAAAQAAAAPwAAPwAAQUxQSMoGAAAF8LVt2+Fo27btLKQqScVq92nbtm37HD2na8jWH7CN07ZtHlZ3H80j6bhctWPoupLui4MRMQHg/+KY/4vRfBdA4vL1BeU/AYkQCGgiZuvqH1PBEyDkUAKAxHqiqRYACBGgRQqOGDNBpDOHy3VjpjosNmCyL1lEmUQAUU0Tui06AMp1QIuOLUoiFMKXwFTaCCgcMImTCXPZlWAdWjIUo4o/hyl2iclhyHVAgegBKKxMvwXlGlHCYJagRkyE0DSIfRoDSjkJ+0ABfrXQqPO1QSrwKyO7bBJiTNJ6L+lrVuj5PCIwYDnQRTnWiNcCUr2Xvdx+XnBAqCbQ3keXlBSxo/pHCy2O7CyZV6ZnQiXVFkMiiCW83I36Mw0vH/pj5+/Hml0/BJqR0vDSa19oyA6FWtoTWkEwHEgjevQ7YB/ZycREO/vc9octiSBGUHKhjoy+9GzCa6NETDwB5VAQlvCQYx9fTktsGenbJ15c1pEfSiAlRETh5JQNfwJKk1GE+hIM64T9VfmwgxR65L3Oywp0XCYJT06p/Z4LlfDMT3+b9n3dMbvRcADh6hEnvLwxThfz35j9MOf1A4CwWxg71Mdw56KvBhe88btkL9mVZk8MScjiOY/7spq9r/HpqG37EHJi7d3qHpjNvFxXBOHX/nAGrUqcakVDKjV5tplU0e0Tz+0VtiKBYn1yZAMX++Xjj5OgTv2Dq1+GXQp6GSceCqiEtqQyZ331DWR0baagAhI5PRZQ/7wzWm400uyC5UDx26srb9vDSWTb1EfWyWe+m+MdR48nrKYECQwV3ou9VNxMsalT+pIbYHnzjx0oB4KypnYMYeSvW101/TbjtcnFBFKk5CgWsM4rdaCI8x/YHScusux3HkJiIAD36buclva/7iUTuV1Ozl+dL3BBgYAcAJGK6o1MdMqjH5DFq8/w3rufsMFwxfZAKXnQuS+MSqfHkhfNdUyHqgxzwJ2RKfWjzwvBYcv3p+kdnvGDRdUfDFgcRdXKqfm3x4TTkykrGqEu9sVKMYwK57bp0nMFUUv8cv/j9NyfX4KKM4S8bchk5ci93h1hgR2OiFx88JS/faWjxx1wlBsuBiZSpxcm2/m/fGwj6g0CAah2C6ySPs16fYQFTlAda04e9elYtNByGiRlIt91VGNkxAln3twwVe/GYKCEm+eUHnT4Kb3HR1jg2tZeOyebhBS7WeYc8qyaKyz2CmUig8/f36NlZiX2BkGYH9xtX3lGMXaeLiO/4yZpVe+Idq2/Nza22KaSRjLEVfSL3rKwC3wVxYNAhR0wfcze5tbNJ76RSLuuzYwDAw/pvXmVGZ3DSrYhwngllXiCbQEOmdrBwcCYT3zHUJ6aWb61v1TmQSeOaqQEUSSz5XklJYTfsttLF808E2Dn1MYmOxJyEIVdf6P40aZpcOCZz4ySuB0wUTzMyFIeOP2MZy8s64Z0L3hwdiOYvLZ1P+9HYFAz/JGhf4sG3f2+9Ho3hwPGjVzGKWu8o6jAfH3VLMHO/ujJcHfQPqa/FcVgYCS+uc/OVH2JmQfUPrQUzBVVOEAJoxwMFtoeLercO/WDxzuHue+nQOyJwSAq3z5BKZaAU1uojMWxZ/taJJKzgVfKtbKydXLjqUX7PPcJQwQSDFGN5EG1zIRhUm+61aKh023KGB+7wdcxOnqxp5P4qPvnG0dOgrlnCQ+GgXVPSmBMV7SwdPWL3ZzCYTfyxvZ/yyTF0Q/Jvv7Y/WJu8ci98fxzVn0ogEBsmMvZqKhph17z9naDFPfd0G4eUtymWdM7K7p4YJfm72a3OH8yEvZwMJWmNZcyQznSPuiOlY0dMHEIW0njDZqjl/dZfHg+ZWsz8rjV7Zov2VCAxuPC2Gcp4k56QfH4fWBnnpWz8UwibeWMD59WndXDnR1ChTSMfTEcAIE+3d5D9TCvCjNzWKXW8xzV4A5vvrczz0A1/Uo2YasdFkkwfJqgHmUayVXVanhesWBva8xsrwdQbYXpzJyqOR3CJVhLJGrZLZSQ/JFioj9+WDS/KevvmO8HmhtjrDLHBpiDNTYLfeQFhQO0KaWX9XdM6u6WxciNcKTss7qgAw+sOZS0GDeyirnPobK7c7zU6G9ouWoH1qLQFkbA1g5ASSzR05OV4yzqG/VtrXqP6RrCYRNAHIN1WnaYbu19GA3l7k1ex9XHu10tCgUD6xWaWhtmrL1ruL2jbfssTfZgiYSU64ZaPg0ITE1Ku+3amGfcKAZQgvVMFBABbI60W0xRQeBDDtY5lobaUsl++vsy5ccx+FdMYJCwWcGNsSPAvyQSiUxfQ7IpJfjXpUhQX4J/aSjB/7MBVlA4IGIFAACwFwCdASpAAEAAPm0qkkWkIiGYDP2AQAbEtgBeTgvGXc8wUHUgx22I8wHnH+ibeGP2O4Dj+6ecnmjH9N+ivx7+yXzf8Y3t+SHSn4Td4MpXgNpAvl3QkZu/oz9jPgB/mX9c/5nX9/cD2IP2JZ8iTGZsEa3ipCrFCse/gDI3tBtcZPNTTFiP/XdU2y8QW2wg+v2T2/xAHPnT9EAAYTNc+2FHhIUOP/1WotT30mY+xMq7ZI8KSA3vdO+g20y07XHw6jkaPqZ9eQAA/t86z+I0JH3RDz+eT+v378bNdzWnP/nNq3o45exzZpFdGBmul1C8OP6NsC+Nh/CxS9xql2WkMl6zWjjqA2luyUu58tfi7JmJXUf+c+3CUviEp3E7jZmkuREx/9/O63hKeDMD";
var OMEGA_LOGO = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="%231F5F8B"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="24" fill="white">Ω</text></svg>';
var ETS_LOGO = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="%230B5F5A"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="16" fill="white">ETS</text></svg>';
var GAMMA_LOGO = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="%232F4A2B"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="24" fill="white">γ</text></svg>';
var MED_LOGO = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><rect width="48" height="48" rx="10" fill="%2312407A"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="700" font-size="14" fill="white">MED</text></svg>';

function coBrand(st) {
  var HS = (st && st.hs) || null, HSo = (st && st.ho_so) || {};
  var ctyRaw = String((st && st.cty) || (HS && HS.cty) || HSo.cty || (st && st.me && st.me.cty) || (st && st.ten_cty) || '').trim();
  var ctyBrands = (st && st.cty_brands) || {};
  var custom = ctyBrands[ctyRaw] || {};
  var cleanCty = ctyRaw.replace(/^Công ty\s+(TNHH|CP|Cổ phần)\s+/i, '').replace(/\s*\([^)]*\)/g, '').trim();
  var isOmega = /omega/i.test(ctyRaw);
  var isEts = /ets/i.test(ctyRaw);
  var isGamma = /gamma/i.test(ctyRaw);
  var isMed = /medinsights/i.test(ctyRaw);
  var isAlpha = /alpha/i.test(ctyRaw);
  var isGroupOnly = /tập đoàn|publishing group/i.test(ctyRaw);

  var defaultName = isOmega ? 'Omega Plus' : isEts ? 'ETS Publishing' : isGamma ? 'Gamma Books' : isMed ? 'Medinsights' : isAlpha ? 'Alpha Books' : isGroupOnly ? 'Alpha Books' : cleanCty || 'Alpha Books';
  var brandName = custom.name || defaultName;
  var brandSub = custom.sub || (isGroupOnly ? 'Tập đoàn Xuất bản' : 'Alpha Books');
  var defaultLogo = isOmega ? OMEGA_LOGO : isEts ? ETS_LOGO : isGamma ? GAMMA_LOGO : isMed ? MED_LOGO : isGroupOnly ? ((window.QTT_BR && window.QTT_BR.logo) || ALPHA_LOGO) : ALPHA_LOGO;
  var brandLogo = custom.logo || defaultLogo;

  var m = '#D95F18', m2 = '#F47830', grad = 'linear-gradient(165deg,#8F360A 0%,#C84E14 55%,#F47830 100%)';
  if (isOmega || custom.color === 'duong') {
    m = '#1F5F8B'; m2 = '#2468B8'; grad = 'linear-gradient(165deg,#122B44 0%,#1A4366 55%,#2468B8 100%)';
  } else if (isEts || custom.color === 'ngoc') {
    m = '#0B5F5A'; m2 = '#17958B'; grad = 'linear-gradient(165deg,#063B37 0%,#0B5F5A 55%,#17958B 100%)';
  } else if (isGamma || custom.color === 'reu') {
    m = '#2F4A2B'; m2 = '#557A42'; grad = 'linear-gradient(165deg,#1A2F18 0%,#2F4A2B 55%,#557A42 100%)';
  } else if (isMed) {
    m = '#12407A'; m2 = '#1F6FB5'; grad = 'linear-gradient(165deg,#0C2647 0%,#12407A 55%,#1F6FB5 100%)';
  } else if (isGroupOnly) {
    m = '#A81C1D'; m2 = '#D32F2F'; grad = 'linear-gradient(165deg,#5C0A0B 0%,#8B1416 55%,#D32F2F 100%)';
  } else if (custom.color === 'hongdam') {
    m = '#7E1846'; m2 = '#C93C7A'; grad = 'linear-gradient(165deg,#4A0C28 0%,#7E1846 55%,#C93C7A 100%)';
  }
  return { raw: ctyRaw, name: brandName, sub: brandSub, logo: brandLogo, m: m, m2: m2, grad: grad };
}
/* 26/11/2026: TỔNG HỢP TOÀN BỘ THÔNG BÁO – CÔNG TY & CÁ NHÂN (XÉT DUYỆT ĐƠN, PHIẾU LƯƠNG, XÁC NHẬN CÔNG) */
function notiTs(capNhat, ngayDuyet, tao) {
  if (typeof capNhat === 'number' && capNhat > 0) return capNhat;
  if (ngayDuyet) {
    var s = String(ngayDuyet).trim(), m;
    if ((m = s.match(/^(\d{4})-(\d{2})-(\d{2})/))) return Date.UTC(+m[1], +m[2] - 1, +m[3], 5, 0, 0);
    if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/))) return Date.UTC(+m[3], +m[2] - 1, +m[1], 5, 0, 0);
  }
  return (typeof tao === 'number' && tao > 0) ? tao : 0;
}
function allNotis(st) {
  var seen = [], del = [], srvNv = st.tb_nv || {};
  try { seen = JSON.parse(ls('nv-seen-noti') || '[]'); } catch (e) { seen = []; }
  try { del = JSON.parse(ls('nv-del-noti') || '[]'); } catch (e) { del = []; }
  if (Array.isArray(srvNv.seen)) srvNv.seen.forEach(function (id) { if (seen.indexOf(id) < 0) seen.push(id); });
  if (Array.isArray(srvNv.del)) srvNv.del.forEach(function (id) { if (del.indexOf(id) < 0) del.push(id); });
  var list = [];

  // 1. Thông báo nội bộ công ty
  (st.tb || []).forEach(function (x) {
    list.push({
      id: x.id,
      nhom: 'cty',
      loai: x.loai || 'cty',
      tieu_de: x.tieu_de,
      noi_dung: x.noi_dung,
      at: x.at,
      nguoi: x.nguoi,
      doc_at: x.doc_at,
      raw: x
    });
  });

  // 2. Thông báo cá nhân & xét duyệt
  // Đơn nghỉ phép (st.don)
  (st.don || []).forEach(function (d) {
    var isDuyet = d.trang_thai === 'Đã duyệt', isTuChoi = d.trang_thai === 'Từ chối';
    if (!isDuyet && !isTuChoi) return;
    var id = 'don-' + d.so + '-' + d.trang_thai;
    if (del.indexOf(id) >= 0) return;
    list.push({
      id: id,
      nhom: 'nv',
      loai: 'don',
      status: isDuyet ? 'ok' : 'err',
      tieu_de: isDuyet ? 'Đơn ' + (d.loai || 'nghỉ') + ' đã được duyệt' : 'Đơn ' + (d.loai || 'nghỉ') + ' bị từ chối',
      noi_dung: isDuyet ? 'Đơn ' + (d.loai || 'nghỉ') + ' từ ' + vnD(d.tu).slice(0, 5) + (d.den !== d.tu ? '–' + vnD(d.den).slice(0, 5) : '') + (d.so_ngay ? ' (' + num(d.so_ngay) + ' ngày)' : '') + ' đã được ' + (d.nguoi_duyet ? esc(d.nguoi_duyet) : 'quản lý') + ' phê duyệt.' : 'Lý do từ chối: ' + (d.ly_do_tc || 'Không đủ điều kiện phê duyệt.'),
      at: notiTs(d.cap_nhat, d.ngay_duyet, d.tao),
      doc_at: seen.indexOf(id) >= 0 ? 1 : 0,
      tab: 'don'
    });
  });

  // Đơn đi muộn / về sớm (st.xm)
  (st.xm || []).forEach(function (x) {
    var isDuyet = x.trang_thai === 'Đã duyệt', isTuChoi = x.trang_thai === 'Từ chối';
    if (!isDuyet && !isTuChoi) return;
    var id = 'xm-' + x.so + '-' + x.trang_thai;
    if (del.indexOf(id) >= 0) return;
    var kTxt = x.kieu === 'muon' ? 'đi muộn' : 'về sớm';
    list.push({
      id: id,
      nhom: 'nv',
      loai: 'don',
      status: isDuyet ? 'ok' : 'err',
      tieu_de: isDuyet ? 'Đơn ' + kTxt + ' ngày ' + vnD(x.ngay).slice(0, 5) + ' đã được duyệt' : 'Đơn ' + kTxt + ' ngày ' + vnD(x.ngay).slice(0, 5) + ' bị từ chối',
      noi_dung: isDuyet ? 'Đơn ' + kTxt + ' ' + (x.phut ? x.phut + ' phút' : '') + ' đã được ' + (x.nguoi_duyet ? esc(x.nguoi_duyet) : 'quản lý') + ' phê duyệt.' : (x.ly_do_tc ? 'Lý do: ' + x.ly_do_tc : 'Quản lý không phê duyệt đơn này.'),
      at: notiTs(x.cap_nhat, x.ngay_duyet, x.tao),
      doc_at: seen.indexOf(id) >= 0 ? 1 : 0,
      tab: 'don'
    });
  });

  // Đơn làm thêm / đổi ca (st.dk)
  var me0 = st.me && st.me.ma;
  (st.dk || []).forEach(function (x) {
    if (x.ma_doi === me0 && x.trang_thai === 'Chờ đồng ý') {
      var idAsk = 'dk-ask-' + x.so;
      if (del.indexOf(idAsk) < 0) {
        list.push({
          id: idAsk,
          nhom: 'nv',
          loai: 'don',
          status: 'warn',
          tieu_de: (x.ten || 'Đồng nghiệp') + ' muốn đổi ca với bạn',
          noi_dung: 'Ngày ' + vnD(x.ngay).slice(0, 5) + ': sang ca ' + x.ca_moi + ', bạn nhận ca ' + (x.ca_cu || '–') + '. Bấm để xem và xác nhận.',
          at: x.tao || 0,
          doc_at: seen.indexOf(idAsk) >= 0 ? 1 : 0,
          tab: 'don'
        });
      }
    }
    var isDuyet = x.trang_thai === 'Đã duyệt', isTuChoi = x.trang_thai === 'Từ chối';
    if (x.ma === me0 && (isDuyet || isTuChoi)) {
      var id = 'dk-' + x.so + '-' + x.trang_thai;
      if (del.indexOf(id) < 0) {
        var kTxt = x.kieu === 'lt' ? 'làm thêm giờ' : 'đổi ca';
        list.push({
          id: id,
          nhom: 'nv',
          loai: 'don',
          status: isDuyet ? 'ok' : 'err',
          tieu_de: isDuyet ? 'Đơn ' + kTxt + ' ngày ' + vnD(x.ngay).slice(0, 5) + ' đã được duyệt' : 'Đơn ' + kTxt + ' ngày ' + vnD(x.ngay).slice(0, 5) + ' bị từ chối',
          noi_dung: isDuyet ? 'Đơn của bạn đã được phê duyệt thành công.' : (x.ly_do_tc ? 'Lý do: ' + x.ly_do_tc : 'Đơn bị từ chối.'),
          at: notiTs(x.cap_nhat, x.ngay_duyet, x.tao),
          doc_at: seen.indexOf(id) >= 0 ? 1 : 0,
          tab: 'don'
        });
      }
    }
  });

  // Giải trình quên chấm (st.gt)
  (st.gt || []).forEach(function (g) {
    var isDuyet = g.trang_thai === 'Đã duyệt', isTuChoi = g.trang_thai === 'Từ chối';
    if (!isDuyet && !isTuChoi) return;
    var id = 'gt-' + g.so + '-' + g.trang_thai;
    if (del.indexOf(id) >= 0) return;
    list.push({
      id: id,
      nhom: 'nv',
      loai: 'don',
      status: isDuyet ? 'ok' : 'err',
      tieu_de: isDuyet ? 'Giải trình ngày ' + vnD(g.ngay).slice(0, 5) + ' đã được duyệt' : 'Giải trình ngày ' + vnD(g.ngay).slice(0, 5) + ' bị từ chối',
      noi_dung: isDuyet ? 'Lượt chấm công đã được bổ sung vào bảng công của bạn.' : (g.ly_do_tc ? 'Lý do: ' + g.ly_do_tc : 'Giải trình không được phê duyệt.'),
      at: notiTs(g.cap_nhat, g.ngay_duyet, g.tao),
      doc_at: seen.indexOf(id) >= 0 ? 1 : 0,
      tab: 'don'
    });
  });

  // Báo sai công (st.bao_sai)
  (st.bao_sai || []).forEach(function (b) {
    var isDuyet = b.trang_thai === 'Đã duyệt', isTuChoi = b.trang_thai === 'Từ chối', isHcns = b.trang_thai === 'Chuyển HCNS';
    if (!isDuyet && !isTuChoi && !isHcns) return;
    var id = 'bs-' + b.ngay + '-' + b.trang_thai + '-' + (b.cap_nhat || b.tao || 0);
    if (del.indexOf(id) >= 0) return;
    list.push({
      id: id,
      nhom: 'nv',
      loai: 'don',
      status: isDuyet ? 'ok' : isTuChoi ? 'err' : 'inf',
      tieu_de: 'Báo sai ngày ' + vnD(b.ngay).slice(0, 5) + (isDuyet ? ' đã được duyệt' : isTuChoi ? ' bị từ chối' : ' đã chuyển HCNS rà soát'),
      noi_dung: (b.nguoi_duyet ? b.nguoi_duyet + (b.ly_do_tc ? ': ' : '') : '') + (b.ly_do_tc || (isDuyet ? 'Đã tiếp nhận xử lý báo sai công.' : isHcns ? 'Quản lý đã chuyển HCNS kiểm tra dữ liệu chấm công.' : 'Báo sai không được chấp thuận.')),
      at: notiTs(b.cap_nhat, b.ngay_duyet, b.tao),
      doc_at: seen.indexOf(id) >= 0 ? 1 : 0,
      tab: 'cong'
    });
  });

  // Góp ý & Báo lỗi nội bộ (st.gop_y)
  (st.gop_y || []).forEach(function (g) {
    var isDang = g.trang_thai === 'dang_xu_ly', isXong = g.trang_thai === 'da_xu_ly', isTc = g.trang_thai === 'tu_choi';
    if (!isDang && !isXong && !isTc) return;
    var id = 'gy-' + g.id + '-' + g.trang_thai + (g.tra_loi_luc ? '-' + g.tra_loi_luc : '');
    if (del.indexOf(id) >= 0) return;
    list.push({
      id: id,
      nhom: 'nv',
      loai: 'don',
      status: isXong ? 'ok' : isTc ? 'err' : 'warn',
      tieu_de: g.tra_loi ? 'Quản trị viên đã trả lời góp ý của bạn' : isDang ? 'Góp ý của bạn đang được xử lý' : isTc ? 'Góp ý của bạn đã bị từ chối' : 'Góp ý của bạn đã được xử lý xong',
      noi_dung: (g.loai ? '[' + g.loai + '] ' : '') + (g.tra_loi ? 'Trả lời: ' + g.tra_loi : (g.noi_dung || '').slice(0, 120)),
      at: g.tra_loi_luc || g.xu_ly_luc || g.tiep_nhan_luc || g.cap_nhat || g.tao || 0,
      doc_at: seen.indexOf(id) >= 0 ? 1 : 0,
      tab: ''
    });
  });

  // Đơn chờ duyệt nếu là quản lý (st.duyet)
  if ((st.duyet || []).length) {
    var maxDuyetTao = Math.max.apply(null, st.duyet.map(function (x) { return x.tao || 0; }));
    var idDuyet = 'duyet-' + (maxDuyetTao || st.duyet[0].so);
    if (del.indexOf(idDuyet) < 0) {
      list.push({
        id: idDuyet,
        nhom: 'nv',
        loai: 'don',
        status: 'warn',
        tieu_de: 'Có ' + st.duyet.length + ' đơn chờ bạn phê duyệt',
        noi_dung: 'Nhân viên bộ phận đang chờ bạn xét duyệt đơn. Bấm vào mục Đơn để xử lý.',
        at: maxDuyetTao || 0,
        doc_at: seen.indexOf(idDuyet) >= 0 ? 1 : 0,
        tab: 'don'
      });
    }
  }

  // Phiếu lương mới chưa xem (st.phieu)
  (st.phieu || []).forEach(function (p) {
    if (!p.xem_at) {
      var idP = 'phieu-' + p.ym;
      if (del.indexOf(idP) < 0) {
        list.push({
          id: idP,
          nhom: 'nv',
          loai: 'luong',
          status: 'ok',
          tieu_de: 'Phiếu lương mới: Tháng ' + (+p.ym.slice(5)) + '/' + p.ym.slice(0, 4),
          noi_dung: 'Kế toán đã phát hành phiếu lương của bạn. Bấm để xem chi tiết thực lĩnh.',
          at: p.gui_at || p.gui || 0,
          doc_at: seen.indexOf(idP) >= 0 ? 1 : 0,
          tab: 'luong'
        });
      }
    }
  });

  // Xác nhận công nếu kế toán đã chốt
  var C0 = st.cong || [], need0 = C0.filter(function (c) {
    if (c.du_lieu.tam || c.xn !== 0) return false;
    if (c.du_lieu.han_xn_ts && st.now > c.du_lieu.han_xn_ts) return false;
    return true;
  })[0];
  if (need0) {
    var idC = 'cong-' + need0.ym;
    var hanTxt0 = need0.du_lieu.han_xn ? ' (hạn ' + need0.du_lieu.han_xn + ')' : '';
    if (del.indexOf(idC) < 0) {
      list.push({
        id: idC,
        nhom: 'nv',
        loai: 'cong',
        status: 'warn',
        tieu_de: 'Xác nhận bảng công tháng ' + (+need0.ym.slice(5)) + hanTxt0,
        noi_dung: (need0.du_lieu.cong != null ? need0.du_lieu.cong + ' công · ' : '') + 'kế toán đã chốt bảng công' + (need0.du_lieu.han_xn ? ' · hạn trước ' + need0.du_lieu.han_xn : '') + '. Bấm để xem và xác nhận.',
        at: need0.chot || (need0.du_lieu && need0.du_lieu.chot_ts) || 0,
        doc_at: seen.indexOf(idC) >= 0 ? 1 : 0,
        tab: 'cong'
      });
    }
  }

  list.sort(function (a, b) { return (b.at || 0) - (a.at || 0); });
  return list;
}
function fmtCd(ms) { var s = Math.ceil(Math.max(0, ms) / 1000), m = Math.floor(s / 60), r = s % 60; return (m < 10 ? '0' : '') + m + ':' + (r < 10 ? '0' : '') + r; }
function nvView(st) {
  LAST_ST = st; var DK = dkOn();
  DEMO = !!st.demo;
  var brd = coBrand(st);
  var coStyle = document.getElementById('co-brand-css');
  if (!coStyle) {
    coStyle = document.createElement('style');
    coStyle.id = 'co-brand-css';
    document.head.appendChild(coStyle);
  }
  var nextCoCss = '.nvx{--m:' + brd.m + '!important;--m2:' + brd.m2 + '!important;} .nvx-hero:not(.sang):not(.chieu):not(.night){background:' + brd.grad + '!important;}';
  if (coStyle.textContent !== nextCoCss) coStyle.textContent = nextCoCss;
  var today0 = Math.floor((st.now + VN) / 864e5) * 864e5 - VN, q = vp(st.now), tIso = q.y + '-' + q.m + '-' + q.d;
  var mine = (st.thang || []).slice().sort(function (a, b) { return a.t - b.t; }), todayList = mine.filter(function (r) { return r.t >= today0; }), pastToday = todayList.filter(function (r) { return r.t <= st.now; });
  var firstP = todayList[0] || null, lastP = (todayList.length > 1 && (todayList[todayList.length - 1].t - todayList[0].t) >= 15 * 60e3) ? todayList[todayList.length - 1] : null;
  var last = pastToday[pastToday.length - 1] || null, next = firstP ? 'ra' : 'vao', other = next === 'vao' ? 'ra' : 'vao';
  var punchLockLeft = last ? Math.max(0, last.t + 120e3 - st.now) : 0;
  var C = st.cong || [], need = C.filter(function (c) {
    var dl = (c && c.du_lieu) || {};
    if (dl.tam || c.xn !== 0) return false;
    if (dl.han_xn_ts && st.now > dl.han_xn_ts) return false;
    if (!dl.han_xn_ts && c.chot && st.now - c.chot > 15 * 864e5) return false;
    return true;
  })[0];
  var HSo = st.ho_so || {}, HS = st.hs || null, ten = (HS && HS.ten) || (st.me && st.me.ten) || '', cty = brd.name, phNew = (st.phieu || []).filter(function (p) { return p && !p.xem_at; });
  var L = st.lich, DU = st.duyet || [], K = khMap(HS), MS = monthStats(st, HS, HSo), LE = leMap(HS), av = myAv(st);
  var TABS = [['home', 'Home'], ['hoc', 'Học tập'], ['lich', 'Lịch'], ['cong', 'Công'], ['don', 'Đơn'], ['luong', 'Lương']];
  var AN = st.app_an || []; TABS = TABS.filter(function (x) { return AN.indexOf(x[0]) < 0; }); // 1.0.8: công ty ẩn mục ở Cài đặt phần mềm quản trị
  if (NVT.tab !== 'toi' && !TABS.some(function (x) { return x[0] === NVT.tab; })) NVT.tab = 'home';
  var T = NVT.tab, hh = +q.h, chao = hh < 11 ? 'Chào buổi sáng' : hh < 13 ? 'Chào buổi trưa' : hh < 18 ? 'Chào buổi chiều' : 'Chào buổi tối';
  var caHom = ''; if (L && Array.isArray(L.d)) { var rr = L.d.filter(function (x) { return x && x.ngay === L.hom_nay; })[0]; if (rr) caHom = lParts(L, rr.ca).map(function (x) { var sm = x.kh ? 0 : lSom(x, q.wd), a0 = x.kh ? null : lMin(x.vao); return x.kh ? x.ten : lShort(x) + ' ' + (x.vao || '') + '–' + (x.ra || '') + (sm && a0 !== null ? ' (có mặt ' + lM2(a0 - sm) + ')' : ''); }).join(' + '); }
  else if (LE[tIso]) caHom = 'Nghỉ lễ – ' + LE[tIso]; else if (HS && HS.lich && HS.lich.ca) caHom = isWorkDow(HS.lich, tIso) ? vpCaT(HS.lich.ca, q.wd) : 'Ngày nghỉ hằng tuần';
  var avBtn = '<button type="button" class="nvx-avb" data-tab="toi" aria-label="Mở hồ sơ cá nhân" title="Hồ sơ cá nhân">' + avHtml(av, ten, '') + '</button>';
  var allN = allNotis(st), TBN = allN.filter(function (x) { return !x.doc_at; }).length, bellBtn = '<button type="button" class="nvx-bell" data-bell aria-label="Thông báo' + (TBN ? ', ' + TBN + ' chưa đọc' : '') + '">' + ni('bell', 21) + (TBN ? '<i>' + (TBN > 9 ? '9+' : TBN) + '</i>' : '') + '</button>', helpBtn = '<button type="button" class="nvx-bell nvx-btn-help" data-go-help aria-label="Hỗ trợ & Góp ý" title="Hỗ trợ & Góp ý">' + ni('help', 21) + '</button>'; // 16/11 anh: chuông thông báo góc trên bên phải
  var TT = { lich: ['Lịch làm việc', (HS && HS.pb) || ''], cong: ['Công', 'Bảng chấm công của bạn'], don: [(DU.length > 0 || (st.bp && st.bp.n > 0)) ? 'Đơn từ' : 'Đơn của bạn', (DU.length > 0 || (st.bp && st.bp.n > 0)) ? 'Cá nhân & Bộ phận' : 'Nghỉ phép · Tăng ca · Giải trình'], luong: ['Lương', 'Phiếu lương của bạn'], hoc: ['Học tập', 'Đào tạo nội bộ'] };
  var h = '<div class="nvx-wrap' + (DK ? ' dk' : '') + '">' + (DEMO ? '<div class="nvx-demo">' + ni('leaf', 13) + 'Bản thử theo dữ liệu mẫu</div>' : '') + (!DK && dkCan() ? '<button type="button" class="dk-sw" data-view="dk">' + ni('pc', 16) + 'Xem dạng máy tính</button>' : '') + '<div class="nvx"><div class="nvx-scr"><div class="nvx-sb" aria-hidden="true"><b id="sbclk">' + q.h + ':' + q.mi + '</b><span><i></i><i></i><i></i><i></i><em></em></span></div>';
  /* ---------- ĐẦU TRANG ---------- */
  if (T === 'home') h += '<header class="nvx-hero' + (hh >= 18 || hh < 5 ? ' night' : hh < 10 ? ' sang' : hh >= 16 ? ' chieu' : '') + '">' + (DK ? heroSceneDk(hh) : heroScene(hh)) + '<div class="in"><div class="r1">' + avBtn + '<div class="g"><span class="d">' + THU[q.wd] + ', ' + (+q.d) + ' tháng ' + (+q.m) + '</span><h1>' + chao + ', ' + esc(givenOf(ten)) + '</h1>' + (DK ? '<span class="sub">' + nbw(heroSub(hh)) + '</span>' : '') + '</div>' +
    (DK ? helpBtn + bellBtn : '<span class="nvx-hr" style="align-self:flex-start">' + helpBtn + bellBtn + '</span>') + '</div>' +
    '<div class="r2"><b id="clk">' + q.h + ':' + q.mi + '</b><span class="cty">' + esc(cty) + '</span></div>' + (caHom ? '<div class="r3"><span class="ca">' + ni('clock', 14) + esc(caHom) + '</span></div>' : '') + '</div></header>';
  else if (T === 'toi') h += '<header class="nvx-hd">' + (NVT.sub ? '<button type="button" class="nvx-back" data-sub="' + (NVT.sub !== 'bp' ? '' : '-') + '" aria-label="Quay lại">' + ni('back') + '</button>' : '') + '<h1>' + ({ bp: 'Bộ phận của tôi', org: 'Sơ đồ tổ chức', hs: 'Hồ sơ cá nhân', hd: 'Hợp đồng', ht: 'Hành trình làm việc', ts: 'Thiết bị, tài sản', vb: 'Thông tin chung công ty', cert: 'Chứng nhận của tôi', pin: st.me.mk ? 'Đổi mật khẩu' : 'Đổi mã PIN', help: 'Cẩm nang & Hỏi đáp (FAQ)' }[NVT.sub] || 'Hồ sơ cá nhân') + '</h1><span class="nvx-hr">' + helpBtn + bellBtn + '</span></header>';
  else h += '<header class="nvx-hd"><div><h1>' + TT[T][0] + '</h1>' + (TT[T][1] ? '<span class="d">' + esc(TT[T][1]) + '</span>' : '') + '</div><span class="nvx-hr">' + (T === 'don' && DK ? '<button type="button" class="btn pri don-hd-cta" data-don-mo>+ Tạo đơn</button>' : '') + helpBtn + bellBtn + avBtn + '</span></header>';
  h += '<main class="nvx-main t-' + T + (T === 'home' ? ' up' : '') + '"><div id="gmsg"></div>';
  /* ---------- TRANG CHỦ ---------- */
  if (T === 'home') {
    // 13/11/2026 19:13 anh: Trang chủ dạng máy tính bố cục lại cho cân đối – chia thành các khối (hb-*), máy tính xếp lưới 2 cột; điện thoại các khối không ảnh hưởng bố cục (display:contents), giữ nguyên thứ tự cũ
    h += '<div class="hb hb-punch">';
    h += '<section class="nvx-card nvx-punch"><div class="nvx-row"><span class="nvx-lbl">Chấm công hôm nay</span>' + (st.wifi ? '<span class="pill ok"><span class="dot"></span>Wi‑Fi văn phòng</span>' : '<span class="pill no"><span class="dot"></span>Ngoài mạng văn phòng</span>') + '</div>' +
      '<div class="nvx-today">' + (firstP ? '<span class="vao"><b>Vào: ' + fTime(firstP.t) + '</b>' + esc(CACH[firstP.cach] || firstP.cach) + '</span>' + (lastP ? '<span class="ra"><b>Ra: ' + fTime(lastP.t) + '</b>' + esc(CACH[lastP.cach] || lastP.cach) + '</span>' : '<span class="none">Chưa chấm ra</span>') : '<span class="none">Chưa có lượt chấm hôm nay</span>') + '</div>' +
      (todayList.length ? '<div class="small muted" style="margin:-4px 0 10px">Đã ghi nhận ' + todayList.length + ' lượt chấm hôm nay</div>' : '') +
      (st.che_do === 'chi_may'
        ? '<p class="hint" style="margin:6px 0">Đơn vị đang áp dụng chế độ <b>chấm công qua Máy chấm công (vân tay / khuôn mặt)</b>. Lượt chấm tại máy sẽ tự động đồng bộ về đây.</p>'
        : '<div class="nvx-pbtn"><button class="nvx-big ' + next + '" id="b-main" data-l="' + next + '"' + (punchLockLeft > 0 ? ' disabled' : '') + '>' + ni('clock', 20) + (next === 'vao' ? 'Chấm vào ca' : 'Chấm công (Cập nhật giờ ra)') + (punchLockLeft > 0 ? ' (' + fmtCd(punchLockLeft) + ')' : '') + '</button></div>' +
          (punchLockLeft > 0 ? '<div class="small muted" id="punch-cd-note" style="margin-top:8px">Vừa chấm lúc <b>' + fTime(last.t) + '</b> · Tạm khóa 2 phút để tránh bấm nhầm.</div>' : '')) +
      '<div id="res"></div>' +
      (st.me.ncc ? '<p class="hint">Bạn thuộc diện <b>không cần chấm công</b> – chấm hay không đều được tính đủ công.</p>' : '') +
      '<div class="nvx-pfoot">' + (st.ip ? '<span class="ip" title="IP lượt này (' + esc(st.ip_loai) + ')">IP ' + esc(st.ip) + '</span>' : '<span class="ip"></span>') + (st.che_do !== 'chi_may' && !st.wifi ? '<button type="button" class="nvx-recheck" id="recheck">↻ Kiểm tra lại mạng</button>' : '') + '</div></section>';
    h += '</div>';
    if (st.dt && (st.dt.kh || []).length) h += '<div class="hb hb-learn">' + dtHomeBtn(st) + '</div>';
    var lk = '';
    if (st.hn && !st.hn.xong) lk += hnHomeBtn(st);
    lk += qtItem(st, 'nvx-task qt-go');
    if (st.bp && st.bp.n) lk += '<button type="button" class="nvx-task bp-go" id="bp-go"><span class="ti acc">' + ni('org', 20) + '</span><span class="tx"><b>Bộ phận của tôi</b><small>' + nbw(st.bp.n + ' người · hôm nay ai đi làm, đơn nghỉ, bảng công') + '</small></span>' + ni('go', 18) + '</button>'; // 13/11 14:55
    if (lk) h += '<div class="hb hb-link"><div class="nvx-sec dk-only">Lối tắt</div>' + lk + '</div>';
    var tasks = [];
    if (st.dt && (st.dt.kh || []).length) {
      var dtTodo = st.dt.kh.map(function (k) { return { k: k, e: dtEv(st, k) }; }).filter(function (x) { return x.e.st !== 'dat'; });
      var dtBb = dtTodo.filter(function (x) { return x.k.cd && x.k.cd.bb; });
      var dtLate = dtTodo.filter(function (x) { return x.k.due && /quá/.test(dtDue(st, x.k)); });
      if (dtBb.length || dtLate.length) {
        var x0 = dtLate[0] || dtBb[0];
        tasks.push(nvTask('hoc', 'hoc', dtLate.length ? 'err' : 'warn', (dtLate.length ? 'Quá hạn: ' : 'Bắt buộc: ') + esc(x0.k.ten), (dtLate.length ? dtDue(st, x0.k) : 'Cần hoàn thành') + (dtTodo.length > 1 ? ' · còn ' + dtTodo.length + ' khóa' : '')));
      }
    }
    if (DU.length) tasks.push(nvTask('don', 'check', 'warn', DU.length + ' đơn chờ bạn duyệt', esc(DU.slice(0, 2).map(function (d) { return givenOf(d.ten) + ' · ' + vnD(d.tu).slice(0, 5); }).join(', ')) + (DU.length > 2 ? '…' : '')));
    if (need) tasks.push(nvTask('cong', 'ok', 'warn', 'Xác nhận công tháng ' + (+need.ym.slice(5)) + (need.du_lieu.han_xn ? ' (hạn ' + need.du_lieu.han_xn + ')' : ''), (need.du_lieu.cong != null ? need.du_lieu.cong + ' công · ' : '') + 'kế toán đã chốt' + (need.du_lieu.han_xn ? ' · hạn trước ' + need.du_lieu.han_xn : '')));
    if (L && L.mo && L.mo.length) tasks.push(nvTask('lich', 'lich', 'acc', 'Đăng ký lịch làm ' + lDM(L.mo[0].a) + '–' + lDM(L.mo[0].b), 'Hạn đăng ký ' + lDM(L.mo[0].han)));
    if (phNew.length) tasks.push(nvTask('luong', 'luong', 'inf', 'Phiếu lương tháng ' + (+phNew[0].ym.slice(5)) + ' đã có', 'Chưa xem · bấm để xem chi tiết'));
    var donCho = (st.don || []).filter(function (d) { return d.trang_thai === 'Chờ duyệt' && !d.mau; }); if (donCho.length) tasks.push(nvTask('don', 'don', 'mut', 'Đơn của bạn chờ duyệt', esc(donCho[0].loai + ' ' + vnD(donCho[0].tu).slice(0, 5) + (donCho.length > 1 ? ' và ' + (donCho.length - 1) + ' đơn khác' : ''))));
    tasks = tasks.filter(function (t) { var m = /data-tab="(\w+)"/.exec(t); return !m || AN.indexOf(m[1]) < 0; }); // 1.0.8: bỏ việc trỏ tới mục đã ẩn
    var more = NVT.more ? tasks.length : 3;
    h += '<div class="hb hb-task">';
    h += '<div class="nvx-sec nvx-row"><span>Việc cần làm' + (tasks.length ? ' (' + tasks.length + ')' : '') + '</span>' + (tasks.length > 3 ? '<button type="button" class="lnk" id="more">' + (NVT.more ? 'Thu gọn' : 'Xem tất cả') + '</button>' : '') + '</div>' + (tasks.length ? tasks.slice(0, more).join('') : '<div class="nvx-card nvx-empty">' + ni('check', 20) + '<span>Không có việc nào cần làm.</span></div>');
    var hideM = ls('nv-hide-money') !== '0';
    h += '</div><div class="hb hb-kpi">';
    h += '<div class="nvx-sec">Tháng ' + (+q.m) + ' của bạn</div><section class="nvx-kpi">' +
      '<div class="k"><span class="r"><span class="ic acc">' + ni('clock', 15) + '</span><b>' + num(MS.gio) + '<small> giờ</small></b></span><span class="l">Giờ công</span></div>' +
      '<div class="k"><span class="r"><span class="ic inf">' + ni('sun', 15) + '</span><b>' + (MS.qp ? num(MS.qp.con) : '–') + '<small> ngày</small></b></span><span class="l">Phép năm còn</span></div>' +
      '<div class="k"><span class="r"><span class="ic warn">' + ni('ot', 15) + '</span><b>' + num(MS.tc) + '<small> giờ</small></b></span><span class="l">Tăng ca</span></div>' +
      '<button type="button" class="k money" id="mtog" aria-pressed="' + (!hideM) + '" title="' + (MS.tt ? 'Tổng thu nhập tạm tính đến hôm nay theo cách tính lương của công ty, chưa trừ bảo hiểm, thuế – xem chi tiết ở mục Lương' : 'Ước tính theo công đến hôm nay, chưa gồm tăng ca, phụ cấp khác, chưa trừ bảo hiểm, thuế') + '"><span class="r"><span class="ic acc">' + ni('wallet', 15) + '</span><b>' + (MS.est == null ? '–' : hideM ? '•••••' : money(Math.round(MS.est / 1000) * 1000)) + '<small> đ</small></b></span><span class="l">Lương tạm tính ' + ni(hideM ? 'eye' : 'eyeo', 13) + '</span></button></section>';
    h += '</div><div class="hb hb-up">';
    var up = Object.keys(LE).filter(function (d) { return d >= tIso && d <= isoAdd(tIso, 45); }).slice(0, 2);
    var KS = HS && HS.ksk && HS.ksk.ngay && HS.ksk.ngay >= tIso ? HS.ksk : null; // 10/12/2026 1.0.11: lịch khám sức khỏe định kỳ của chính mình (chỉ lịch, không có kết quả)
    if (up.length || KS) h += '<div class="nvx-sec">Sắp tới</div><section class="nvx-card nvx-list">' + (KS ? '<div class="it"><span class="ic ksk"><b>' + (+KS.ngay.slice(8)) + '</b><small>Th' + (+KS.ngay.slice(5, 7)) + '</small></span><span class="tx"><b>Khám sức khỏe định kỳ</b><small>' + THU[isoDow(KS.ngay)] + (KS.gio ? ' · ' + esc(KS.gio) : '') + (KS.noi ? ' · ' + esc(KS.noi) : '') + '</small>' + (KS.ghi ? '<small>' + esc(KS.ghi) + '</small>' : '') + '</span></div>' : '') + up.map(function (d) { return '<div class="it"><span class="ic hol"><b>' + (+d.slice(8)) + '</b><small>Th' + (+d.slice(5, 7)) + '</small></span><span class="tx"><b>' + esc(LE[d]) + '</b><small>' + THU[isoDow(d)] + ' · nghỉ hưởng lương</small></span></div>'; }).join('') + '</section>';
    if (!standalone() && !DK) h += '<p class="nvx-note" style="text-align:center"><b>Ghim ra màn hình chính</b>: ' + (isIOS() ? 'Safari → Chia sẻ → Thêm vào MH chính.' : 'Chrome → ⋮ → Thêm vào màn hình chính.') + '</p>';
    h += '</div>';
  }
  /* ---------- LỊCH ---------- */
  if (T === 'lich') {
    h += '<div class="nvx-seg-switch"><button type="button" class="seg-btn" data-tab="cong">' + ni('cong', 16) + '<span>Bảng chấm công</span></button><button type="button" class="seg-btn on">' + ni('lich', 16) + '<span>Lịch làm việc</span></button></div>';
    if (L && L.mo && L.mo.length) h += lkBanner(st); // 12/11 17:55: bỏ lịch tuần + ghi chú; đăng ký lịch mở bảng riêng
    var lym = ymAdd(MS.ym, NVT.lm), lich = HS && HS.lich, tu = (lich && lich.tuan) || [1, 2, 3, 4, 5], nua = (lich && lich.nua) || [], ctL = (lich && lich.ct) || [], LD = {}, myDon = {}, usedCa = {};
    var LCN = {}; if (L) L.d.forEach(function (r) { LD[r.ngay] = r.ca; if (r.cn) LCN[r.ngay] = r.cn; });
    (st.don || []).forEach(function (d) { if (d.trang_thai !== 'Đã duyệt' && d.trang_thai !== 'Chờ duyệt') return; for (var x = d.tu; x <= d.den; x = isoAdd(x, 1)) myDon[x] = d; });
    var ev = [];
    h += '<section class="nvx-card"><div class="nvx-mnav"><button class="nvx-ib" data-lm="-1" aria-label="Tháng trước">' + ni('l', 18) + '</button><b>Tháng ' + (+lym.slice(5)) + '/' + lym.slice(0, 4) + '</b><button class="nvx-ib r" data-lm="1" aria-label="Tháng sau">' + ni('l', 18) + '</button></div>' +
      monthGrid(lym, function (iso) {
        var cls = [], lab = '', le = LE[iso], dn = myDon[iso], wk = isWorkDow(lich, iso), lc = LD[iso];
        if (iso === tIso) cls.push('today');
        var ac = '';
        if (le) { cls.push('hol'); lab = 'Lễ'; ev.push([iso, 'hol', le]); ac = 'data-ld="' + iso + '"'; }
        else if (dn && (wk || (L && lc))) { cls.push(dn.trang_thai === 'Đã duyệt' ? 'leave' : 'leave wait'); lab = /không lương/i.test(dn.loai) ? 'KL' : /thai/i.test(dn.loai) ? 'TS' : /ốm/i.test(dn.loai) ? 'Ô' : /riêng/i.test(dn.loai) ? 'R' : 'P'; if (iso === dn.tu || iso === lym + '-01' || !ev.some(function (x) { return x[3] === dn; })) ev.push([iso, 'leave', dn.loai + (dn.tu !== dn.den ? ' đến ' + vnD(dn.den).slice(0, 5) : '') + ' · ' + dn.trang_thai.toLowerCase(), dn]); ac = 'data-ld="' + iso + '"'; }
        else if (L && lc) { var ps = lParts(L, lc); ps.forEach(function (x) { if (!x.kh) usedCa[x.id] = x; }); cls.push(ps.some(function (x) { return x.kh; }) ? 'off' : 'shift'); ac = 'data-ld="' + iso + '"'; return { c: cls.join(' '), h: lkCell(L, lc, false, LCN[iso] ? lCnAb(L, LCN[iso]) : ''), a: ac }; }
        else if (L && HS && HS.lich && HS.lich.sx) { }
        else if (!wk) { cls.push('off'); }
        else if (nua.indexOf(isoDow(iso)) >= 0) { cls.push('half'); }
        return { c: cls.join(' '), t: lab, a: ac };
      }) +
      '<div class="nvx-leg">' + (L ? Object.keys(usedCa).map(function (id) { var x = usedCa[id]; return '<span><i class="lc" style="--c:' + x.mau + '"></i>' + esc(lShort(x)) + ' ' + esc(lHm(x.vao) + '–' + lHm(x.ra)) + '</span>'; }).join('') + '<span><i class="off"></i>Nghỉ</span>' : '<span><i class="wd"></i>Ngày làm việc</span>' + (nua.length ? '<span><i class="half"></i>Làm nửa ngày</span>' : '') + '<span><i class="off"></i>Ngày nghỉ</span>') + '<span><i class="hol"></i>Lễ, tết</span><span><i class="leave"></i>Nghỉ phép</span></div></section>';
    if (L && HS && HS.lich && HS.lich.sx) { var nC = 0, nG = 0, nN = 0; Object.keys(LD).forEach(function (d) { if (d.slice(0, 7) !== lym) return; var ps = lParts(L, LD[d]); if (ps.some(function (x) { return x.kh; })) nN++; else { nC += ps.length; nG += lGio(L, LD[d]); } }); h += '<section class="nvx-sum"><div><b>' + nC + '</b><span>Ca đã xếp</span></div><div><b>' + String(Math.round(nG * 10) / 10).replace('.', ',') + '</b><span>Giờ dự kiến</span></div><div><b>' + nN + '</b><span>Ngày nghỉ</span></div></section>'; } else {
    var nWd = workDays(HS, lym), nHol = Object.keys(LE).filter(function (d) { return d.slice(0, 7) === lym && isWorkDow(lich, d); }).length;
    h += '<section class="nvx-sum"><div><b>' + nWd + '</b><span>Ngày làm việc</span></div><div><b>' + (ymDays(lym) - nWd - nHol) + '</b><span>Ngày nghỉ</span></div><div><b>' + nHol + '</b><span>Lễ, tết</span></div></section>'; }
    h += '<div class="nvx-sec">Trong tháng ' + (+lym.slice(5)) + '</div><section class="nvx-card nvx-list">' + (HS && HS.lich && HS.lich.ca && !L ? '<div class="it"><span class="ic">' + ni('clock', 18) + '</span><span class="tx"><b>' + esc(HS.lich.ca.ten) + ' ' + esc(HS.lich.ca.vao + '–' + HS.lich.ca.ra) + '</b><small>Làm việc ' + tu.map(function (d) { return (d === 0 ? 'CN' : 'T' + (d + 1)) + (ctL.indexOf(d) >= 0 ? ' (cách tuần)' : ''); }).join(', ') + '</small>' + vpExtra(HS.lich.ca).map(function (t) { return '<small>' + esc(t) + '</small>'; }).join('') + '</span></div>' : '') +
      (ev.length ? ev.map(function (x) { return '<div class="it"><span class="ic ' + x[1] + '"><b>' + (+x[0].slice(8)) + '</b><small>' + THU[isoDow(x[0])].replace('Thứ ', 'T').replace('Chủ nhật', 'CN') + '</small></span><span class="tx"><b>' + esc(x[2]) + '</b><small>' + (x[1] === 'hol' ? 'Nghỉ lễ, tết – hưởng nguyên lương' : 'Đơn nghỉ của bạn') + '</small></span></div>'; }).join('') : '<div class="it"><span class="tx"><small>Tháng này không có ngày lễ hay đơn nghỉ nào.</small></span></div>') + '</section>';
  }
  /* ---------- CÔNG ---------- */
  if (T === 'cong') {
    h += '<div class="nvx-seg-switch"><button type="button" class="seg-btn on">' + ni('cong', 16) + '<span>Bảng chấm công</span></button><button type="button" class="seg-btn" data-tab="lich">' + ni('lich', 16) + '<span>Lịch làm việc</span></button></div>';
    var cChot = C.filter(function (c) { return !c.du_lieu.tam; })[0];
    var Cs0 = C.slice().sort(function (a, b) { return a.ym < b.ym ? 1 : -1; });
    var cur0 = C.length ? (BC.ym && C.some(function (c) { return c.ym === BC.ym; }) ? BC.ym : C.some(function (c) { return c.ym === MS.ym; }) ? MS.ym : Cs0[0].ym) : '';
    if (need) {
      var dXn = need.du_lieu || {}, hanXn = dXn.han_xn || '';
      if (cur0 === need.ym && !NVT.xnMin) {
        h += '<section class="nvx-card nvx-warn"><div class="nvx-row"><b style="font-size:15px">Xác nhận công tháng ' + need.ym.slice(5) + '/' + need.ym.slice(0, 4) + '</b><button type="button" class="lnk" id="xn-tog" style="font-size:12.5px">Thu gọn</button></div><p class="muted small" style="margin:4px 0 0">HCNS đã chốt ' + (dXn.theo_gio && dXn.gio != null ? num(dXn.gio, 2) + ' giờ làm' : dXn.cong != null ? dXn.cong + ' công' : 'công') + (hanXn ? ' · <b>Hạn xác nhận: ' + hanXn + '</b>' : '') + '. Kiểm tra lịch bên dưới rồi xác nhận, hoặc báo ngày sai.</p>' +
          '<div class="nvx-2"><button class="btn pri" id="xn-ok">Đồng ý</button><button class="btn" id="xn-sai">Báo sai</button></div><div id="xn-f" style="display:none;margin-top:10px"><label class="lbl" for="xn-ph">Ngày nào sai, sai thế nào?</label><textarea id="xn-ph" rows="3" placeholder="Ví dụ: Ngày 15/10 em đi làm đủ 8h nhưng máy chấm công không nhận..."></textarea><button class="btn pri full" id="xn-go" style="margin-top:8px">Gửi HCNS & Quản lý</button></div><div id="xn-res"></div></section>';
      } else {
        h += '<button type="button" class="nvx-card nvx-warn" id="xn-open" style="width:100%;text-align:left;padding:11px 14px;display:flex;align-items:center;justify-content:space-between;gap:10px;cursor:pointer"><span style="font-size:13.5px"><b>Xác nhận công tháng ' + need.ym.slice(5) + '/' + need.ym.slice(0, 4) + '</b> <span class="muted">· Chờ xác nhận</span></span><span style="font-size:12.5px;font-weight:700;color:var(--m)">Mở ▾</span></button>';
      }
    } else if (cChot && cChot.xn === 0 && cChot.du_lieu.han_xn_ts && st.now > cChot.du_lieu.han_xn_ts && cur0 === cChot.ym) {
      h += '<section class="nvx-card nvx-note" style="border-left:4px solid var(--m)"><b style="font-size:15px">Bảng công tháng ' + cChot.ym.slice(5) + '/' + cChot.ym.slice(0, 4) + ' đã chốt chính thức</b><p class="muted small" style="margin:4px 0 0">Đã hết thời hạn phản hồi (' + (cChot.du_lieu.han_xn || '') + '). Bảng công đã được tự động ghi nhận để tính lương.</p></section>';
    }
    if (C.length) {
      var Cs = C.slice().sort(function (a, b) { return a.ym < b.ym ? 1 : -1; }), cur = BC.ym && C.some(function (c) { return c.ym === BC.ym; }) ? BC.ym : C.some(function (c) { return c.ym === MS.ym; }) ? MS.ym : Cs[0].ym, shown = NVT.cAll ? Cs : Cs.slice(0, 3);
      if (shown.every(function (c) { return c.ym !== cur; })) shown = shown.concat(Cs.filter(function (c) { return c.ym === cur; }));
      var cm = Cs.filter(function (c) { return c.ym === cur; })[0], d0 = cm.du_lieu || {}, ng = d0.ngay || {}, ch = chuanOf(HS, cur, d0), off = 0, offP = 0, liveDelta = 0, liveNg = {};
      for (var dI = 1; dI <= ymDays(cur); dI++) {
        var isoI = cur + '-' + (dI < 10 ? '0' : '') + dI, ddI = isoI.slice(8);
        if (d0.tam && cur === MS.ym && isoI <= tIso) {
          var li = liveCongInfo(st, HS, cm, isoI);
          liveNg[ddI] = li.k;
          liveDelta += li.delta;
        } else liveNg[ddI] = ng[ddI] || '';
      }
      Object.keys(liveNg).forEach(function (dd) { var t = kType(K, liveNg[dd], L); if (t === 'paid' || t === 'bh' || t === 'unpaid' || (t === 'hol')) { off++; if (/^P$/i.test(liveNg[dd])) offP++; } });
      var lateCnt = 0, lateMin = 0;
      Object.keys(d0.ct || {}).forEach(function (dd) { var ct = d0.ct[dd]; if (ct && +ct[2] > 0) { lateCnt++; lateMin += Math.round(+ct[2] || 0); } });
      var lateBadge = '<div class="nvx-qbadge ' + (lateCnt > 3 ? 'err' : lateCnt > 0 ? 'warn' : 'ok') + '" style="margin:10px 0 12px">' + ni('clock', 16) + '<span>Tháng ' + (+cur.slice(5)) + ': ' + (lateCnt > 0 ? 'Đi muộn <b>' + lateCnt + ' lần</b> (tổng <b>' + lateMin + ' phút</b>)' + (lateCnt > 3 ? ' · vượt mức 3 lần/tháng' : '') : '<b>Chưa đi muộn lần nào</b>') + '</span></div>';
      h += '<div class="chips nvx-months" id="bcm">' + shown.map(function (c) { return '<button class="chip' + (c.ym === cur ? ' on' : '') + '" data-ym="' + c.ym + '">Tháng ' + (+c.ym.slice(5)) + (c.ym.slice(0, 4) !== String(vp(st.now).y) ? '/' + c.ym.slice(2, 4) : '') + (c.du_lieu.tam ? ' · tạm tính' : '') + '</button>'; }).join('') + (Cs.length > 3 ? '<button class="chip more" id="call">' + (NVT.cAll ? 'Thu gọn' : 'Tháng cũ hơn (' + (Cs.length - 3) + ')') + '</button>' : '') + '</div>' +
        '<section class="nvx-dash">' + (d0.theo_gio ? (d0.gio_chuan != null ? '<div><b>' + num(d0.gio_chuan) + '</b><span>Giờ tiêu chuẩn tháng</span></div>' : '<div><b>' + num(d0.buoi || 0) + '</b><span>Buổi đã làm</span></div>') + '<div><b>' + num(d0.gio || 0, 2) + '</b><span>Giờ đã làm</span></div>' : '<div><b>' + ch + '</b><span>Công chuẩn</span></div><div><b>' + num((+d0.cong || 0) + liveDelta, 2) + '</b><span>Công đã làm' + (d0.gio != null ? ' · ' + num(d0.gio) + ' giờ' : '') + '</span></div>') + '<div><b>' + off + '</b><span>Ngày nghỉ' + (off ? ' · ' + offP + ' phép' : '') + '</span></div><div><b>' + num(d0.tc) + '</b><span>Giờ tăng ca</span></div></section>' +
        lateBadge +
        '<section class="nvx-card">' + (d0.tam ? '<span class="pill inf" style="margin-bottom:8px">Tạm tính – cập nhật ' + fTime(cm.chot || st.now) + ' ' + fDate(cm.chot || st.now) + '</span>' : '') +
        monthGrid(cur, function (iso) { var dd = iso.slice(8), k = liveNg[dd] || '', t = kType(K, k, L), cls = [t ? 'k-' + t : ''], ct = (d0.ct || {})[dd]; var sxC = L && HS && HS.lich && HS.lich.sx, lcC = sxC && (L.d.filter(function (x) { return x.ngay === iso; })[0] || {}).ca; if (!k && !LE[iso]) { if (sxC ? lkKh(L, lcC) : !isWorkDow(HS && HS.lich, iso)) cls.push('off'); else if (!sxC && ((HS && HS.lich && HS.lich.nua) || []).indexOf(isoDow(iso)) >= 0) cls.push('half'); } /* 12/11 17:56: nghỉ = xám (văn phòng: ngày nghỉ tuần, nửa ngày nửa xám; theo ca: ngày nghỉ đã xếp) */ if (iso === tIso) cls.push('today'); if (LE[iso] && !k) cls.push('k-hol'); if (ct && ct[2] > 0) cls.push('late'); if ((st.bao_sai || []).some(function (b) { return b.ngay === iso; })) cls.push('bs'); if (d0.tam && (st.thang || []).some(function (r) { return r.cach === 'gt' && fDate(r.t) === vnD(iso); }) && !(ct && ct[0] && ct[1])) cls.push('gtw'); if (k || ct || iso <= tIso) cls.push('tap'); return { c: cls.join(' '), t: k || (LE[iso] ? 'Lễ' : ''), a: 'data-cd="' + iso + '"' }; }) +
        '<div class="nvx-leg two">' + legendOf(K, liveNg, L) + '<span><i class="off"></i>Ngày nghỉ</span><span><i class="late"></i>Đi muộn</span><span><i class="bs"></i>Bạn đã báo sai</span><span><i class="gtw"></i>Chờ tính giải trình</span></div><p class="nvx-note" style="margin:8px 0 0">Bấm vào một ngày để xem giờ vào, ra, đi muộn, tăng ca, hoặc báo sai ngày đó.</p></section>';
    } else h += '<section class="nvx-card nvx-empty">Chưa có bảng công. HCNS gửi bảng công lên đây khi chốt công tháng.</section>';
  }
  /* ---------- ĐƠN ---------- */
  if (T === 'don') {
    var DS = { 'Chờ duyệt': 'no', 'Đã duyệt': 'ok', 'Từ chối': 'err', 'Đã hủy': 'inf' };
    var XC = st.xm_cfg || {}, XL = st.xm || [], DKL = st.dk || [], me0 = st.me && st.me.ma, GL = st.gt || [], NGHI = st.don || [];
    var hasDk = (st.lt_cfg || {}).on || (st.dc_cfg || {}).on || (st.tu_cfg || {}).on || (st.ms_cfg || {}).on || DKL.length > 0;
    var hasXm = XC.on || XL.length > 0, hasGt = (st.gt_cfg || {}).on || GL.length > 0;
    var ask = hasDk ? DKL.filter(function (x) { return x.ma_doi === me0 && x.trang_thai === 'Chờ đồng ý'; }) : [];
    var mine = hasDk ? DKL.filter(function (x) { return x.ma === me0 || (x.ma_doi === me0 && x.trang_thai !== 'Chờ đồng ý'); }) : [];
    var fTabs = [['all', 'Tất cả', NGHI.length + XL.length + mine.length + GL.length], ['nghi', 'Nghỉ phép', NGHI.length]];
    if (hasXm) fTabs.push(['xm', 'Muộn / sớm', XL.length]);
    if (hasDk) fTabs.push(['dk', ((st.tu_cfg || {}).on || (st.ms_cfg || {}).on) ? 'Tăng ca · ĐX' : 'Tăng ca · Đổi ca', mine.length]);
    if (hasGt) fTabs.push(['gt', 'Giải trình', GL.length]);
    if (!fTabs.some(function (t) { return t[0] === NVT.donF; })) NVT.donF = 'all';
    var df = NVT.donF, dst = NVT.donSt || 'all';
    var stMatch = function (x) {
      if (dst === 'all') return true;
      if (dst === 'Chờ duyệt') return x.trang_thai === 'Chờ duyệt' || x.trang_thai === 'Chờ đồng ý';
      return x.trang_thai === dst;
    };
    var fNGHI = NGHI.filter(stMatch), fXL = XL.filter(stMatch), fMINE = mine.filter(stMatch), fGL = GL.filter(stMatch);
    var mq = monthQuotaInfo(st, tIso.slice(0, 7));
    var quotaHtml = '';
    if (mq.bsMax > 0 && mq.bsUsed >= Math.max(1, mq.bsMax - 1)) quotaHtml += quotaBadgeHtml('giải trình quên chấm / báo sai công', mq.bsUsed, mq.bsMax, mq.mm);
    if (mq.xmMax > 0 && mq.xmUsed >= Math.max(1, mq.xmMax - 1)) quotaHtml += quotaBadgeHtml('xin đi muộn / về sớm', mq.xmUsed, mq.xmMax, mq.mm);
    if (quotaHtml) quotaHtml = '<div class="nvx-qbadges don-qbadges-wrap">' + quotaHtml + '</div>';

    var CC_DON = st.don_cc || [];
    var isMgrDon = DU.length > 0 || (st.bp && st.bp.n > 0);
    if (isMgrDon && !NVT.donView) NVT.donView = (DU.length > 0 || ask.length > 0) ? 'duyet' : 'mine';
    if (!isMgrDon && CC_DON.length > 0 && !NVT.donView) NVT.donView = 'mine';
    if (NVT.donView === 'duyet' && !isMgrDon) NVT.donView = 'mine';
    if (NVT.donView === 'cc' && !CC_DON.length) NVT.donView = 'mine';
    var donView = (isMgrDon || CC_DON.length > 0) ? (NVT.donView || 'mine') : 'mine';
    var mgrWaitCnt = DU.length + ask.length;
    var segHtml = (isMgrDon || CC_DON.length > 0)
      ? '<div class="nvx-seg-switch" role="tablist" aria-label="Phân loại đơn">' +
          '<button type="button" class="seg-btn' + (donView === 'mine' ? ' on' : '') + '" data-donv="mine" role="tab" aria-selected="' + (donView === 'mine') + '">Đơn của tôi</button>' +
          (isMgrDon ? '<button type="button" class="seg-btn' + (donView === 'duyet' ? ' on' : '') + '" data-donv="duyet" role="tab" aria-selected="' + (donView === 'duyet') + '">Đơn nhân viên' + (mgrWaitCnt ? ' <span class="pill no" style="padding:2px 7px;font-size:11px">' + mgrWaitCnt + '</span>' : '') + '</button>' : '') +
          (CC_DON.length ? '<button type="button" class="seg-btn' + (donView === 'cc' ? ' on' : '') + '" data-donv="cc" role="tab" aria-selected="' + (donView === 'cc') + '">Tiếp nhận TT <span class="pill inf" style="padding:2px 7px;font-size:11px">' + CC_DON.length + '</span></button>' : '') +
        '</div>'
      : '';

    var ccTenList = function (bg) { return donCcText(bg); };
    var nghiItems = fNGHI.map(function (d) { var isOnl = d.loai === 'Làm việc Online'; var ccTxt = ccTenList(d.ban_giao); var dk = donDetReg({ kind: 'nghi', so: d.so, loai: d.loai, tu: d.tu, den: d.den, buoi: d.buoi, so_ngay: d.so_ngay, ly_do: d.ly_do, ke_hoach: d.ke_hoach, ban_giao: d.ban_giao, tao: d.tao, trang_thai: d.trang_thai, nguoi_duyet: d.nguoi_duyet, ngay_duyet: d.ngay_duyet, ly_do_tc: d.ly_do_tc }); return '<div class="it top nvx-don tap" data-dondet="' + dk + '" tabindex="0" role="button"><span class="ic' + (/không lương/i.test(d.loai) ? ' bad' : isOnl ? ' ok' : '') + '">' + esc(isOnl ? 'ONL' : /không lương/i.test(d.loai) ? 'KL' : /ốm/i.test(d.loai) ? 'Ô' : /thai/i.test(d.loai) ? 'TS' : /riêng/i.test(d.loai) ? 'R' : 'P') + '</span><span class="tx"><span class="hdr"><b>' + esc(d.loai) + '</b><span class="pill ' + (DS[d.trang_thai] || 'inf') + '">' + esc(d.trang_thai) + '</span></span><small>' + vnD(d.tu).slice(0, 5) + (d.den !== d.tu ? ' – ' + vnD(d.den).slice(0, 5) : '') + (d.buoi ? ' · buổi ' + (d.buoi === 'S' ? 'sáng' : 'chiều') : d.so_ngay ? ' · ' + num(d.so_ngay) + ' ngày' : '') + '</small>' + (d.ly_do ? '<small><b>Lý do:</b> ' + esc(d.ly_do) + '</small>' : '') + (d.ke_hoach ? '<small><b>Kế hoạch CV:</b> ' + esc(d.ke_hoach) + '</small>' : '') + (d.nguoi_duyet ? '<small>' + (d.trang_thai === 'Chờ duyệt' ? 'Người được duyệt: ' : d.trang_thai === 'Từ chối' ? 'Người từ chối: ' : 'Người duyệt: ') + esc(d.nguoi_duyet) + (d.ngay_duyet ? ' · ' + vnD(d.ngay_duyet) : '') + '</small>' : '') + (ccTxt ? '<small>Tiếp nhận thông tin: ' + esc(ccTxt) + '</small>' : '') + (d.ly_do_tc ? '<small class="bad">Lý do từ chối: ' + esc(d.ly_do_tc) + '</small>' : '') + '<span class="don-card-ft"><span class="don-det-lnk">Xem chi tiết</span>' + (d.trang_thai === 'Chờ duyệt' && !d.mau ? '<a href="#" class="small" data-huy="' + esc(d.so) + '">Hủy đơn</a>' : '') + anLink(d.so) + '</span></span></div>'; }).join('');
    var xmItems = fXL.map(function (x) { var mu = x.kieu === 'muon'; var dk = donDetReg({ kind: 'xm', so: x.so, ngay: x.ngay, kieu: x.kieu, gio: x.gio, phut: x.phut, ly_do: x.ly_do, tao: x.tao, trang_thai: x.trang_thai, nguoi_duyet: x.nguoi_duyet, ngay_duyet: x.ngay_duyet, ly_do_tc: x.ly_do_tc }); return '<div class="it top nvx-don tap" data-dondet="' + dk + '" tabindex="0" role="button"><span class="ic xm-ic' + (mu ? '' : ' som') + '">' + (mu ? 'M' : 'S') + '</span><span class="tx"><span class="hdr"><b>' + (mu ? 'Đi muộn · đến ' : 'Về sớm · về ') + esc(x.gio) + '</b><span class="pill ' + (DS[x.trang_thai] || 'inf') + '">' + esc(x.trang_thai) + '</span></span><small>' + THU[isoDow(x.ngay)].replace('Thứ ', 'T').replace('Chủ nhật', 'CN') + ', ' + vnD(x.ngay).slice(0, 5) + (x.phut ? ' · ' + x.phut + ' phút' : '') + (x.ly_do ? ' · ' + esc(x.ly_do) : '') + '</small>' + (x.nguoi_duyet ? '<small>' + (x.trang_thai === 'Chờ duyệt' ? 'Người được duyệt: ' : 'Người duyệt: ') + esc(x.nguoi_duyet) + (x.ngay_duyet ? ' · ' + vnD(x.ngay_duyet) : '') + '</small>' : '') + (x.ly_do_tc ? '<small class="bad-t">Lý do từ chối: ' + esc(x.ly_do_tc) + '</small>' : '') + '<span class="don-card-ft"><span class="don-det-lnk">Xem chi tiết</span>' + (x.trang_thai === 'Chờ duyệt' ? '<a href="#" class="small" data-xhuy="' + esc(x.so) + '">Hủy đơn</a>' : '') + anLink(x.so) + '</span></span></div>'; }).join('');
    var dkItems = fMINE.map(function (x) { var lt = x.kieu === 'lt', tu = x.kieu === 'tu', ms = x.kieu === 'ms'; var dk = donDetReg({ kind: 'dk', so: x.so, kieu: x.kieu, ngay: x.ngay, tu: x.tu, den: x.den, gio: x.gio, ca_cu: x.ca_cu, ca_moi: x.ca_moi, ma_doi: x.ma_doi, ten_doi: x.ma === me0 ? x.ten_doi : x.ten, ly_do: x.ly_do, tao: x.tao, trang_thai: x.trang_thai, nguoi_duyet: x.nguoi_duyet, ngay_duyet: x.ngay_duyet, ly_do_tc: x.ly_do_tc }); return '<div class="it top nvx-don tap" data-dondet="' + dk + '" tabindex="0" role="button"><span class="ic xm-ic">' + (tu ? 'TU' : ms ? 'MS' : lt ? 'LT' : 'ĐC') + '</span><span class="tx"><span class="hdr"><b>' + (tu ? 'Tạm ứng ' + tuMoney(x.gio) : ms ? 'Mua ' + esc(x.ca_moi) + (x.den ? ' × ' + esc(x.den) : '') : lt ? 'Làm thêm ' + esc(x.tu) + '–' + esc(x.den) : 'Đổi ca ' + esc(x.ca_cu || '–') + ' → ' + esc(x.ca_moi)) + '</b><span class="pill ' + (DS[x.trang_thai] || 'inf') + '">' + esc(x.trang_thai) + '</span></span><small>' + THU[isoDow(x.ngay)].replace('Thứ ', 'T').replace('Chủ nhật', 'CN') + ', ' + vnD(x.ngay).slice(0, 5) + (lt ? ' · ' + num(x.gio) + ' giờ' : '') + (x.ma_doi ? ' · ' + (x.ma === me0 ? 'đổi với ' + esc(x.ten_doi) : esc(x.ten) + ' đổi với bạn') : '') + (x.ly_do ? ' · ' + esc(x.ly_do) : '') + '</small>' + (x.nguoi_duyet && x.trang_thai !== 'Chờ đồng ý' ? '<small>' + (x.trang_thai === 'Chờ duyệt' ? 'Người được duyệt: ' : 'Người duyệt: ') + esc(x.nguoi_duyet) + (x.ngay_duyet ? ' · ' + vnD(x.ngay_duyet) : '') + '</small>' : '') + (x.ly_do_tc ? '<small class="bad-t">' + esc(x.ly_do_tc) + '</small>' : '') + '<span class="don-card-ft"><span class="don-det-lnk">Xem chi tiết</span>' + (x.ma === me0 && (x.trang_thai === 'Chờ duyệt' || x.trang_thai === 'Chờ đồng ý') ? '<a href="#" class="small" data-dkhuy="' + esc(x.so) + '">Hủy đơn</a>' : '') + anLink(x.so) + '</span></span></div>'; }).join('');
    var gtItems = fGL.map(function (g) { var dk = donDetReg({ kind: 'gt', so: g.so, ngay: g.ngay, vao: g.vao, ra: g.ra, anh: g.anh, ly_do: g.ly_do, tao: g.tao, trang_thai: g.trang_thai, nguoi_duyet: g.nguoi_duyet, ngay_duyet: g.ngay_duyet, ly_do_tc: g.ly_do_tc }); return '<div class="it top nvx-don tap" data-dondet="' + dk + '" tabindex="0" role="button"><span class="ic xm-ic">GT</span><span class="tx"><span class="hdr"><b>' + [g.vao ? 'Vào ' + esc(g.vao) : '', g.ra ? 'Ra ' + esc(g.ra) : ''].filter(Boolean).join(' · ') + '</b><span class="pill ' + (DS[g.trang_thai] || 'inf') + '">' + esc(g.trang_thai) + '</span></span><small>' + THU[isoDow(g.ngay)].replace('Thứ ', 'T').replace('Chủ nhật', 'CN') + ', ' + vnD(g.ngay).slice(0, 5) + (+g.anh ? ' · ' + g.anh + ' ảnh' : '') + (g.ly_do ? ' · ' + esc(g.ly_do) : '') + '</small>' + (g.nguoi_duyet ? '<small>' + (g.trang_thai === 'Chờ duyệt' ? 'Người được duyệt: ' : 'Người duyệt: ') + esc(g.nguoi_duyet) + (g.ngay_duyet ? ' · ' + vnD(g.ngay_duyet) : '') + '</small>' : '') + (g.ly_do_tc ? '<small class="bad-t">Lý do từ chối: ' + esc(g.ly_do_tc) + '</small>' : '') + '<span class="don-card-ft"><span class="don-det-lnk">Xem chi tiết</span>' + (g.trang_thai === 'Chờ duyệt' ? '<a href="#" class="small" data-ghuy="' + esc(g.so) + '">Hủy giải trình</a>' : '') + anLink(g.so) + '</span></span></div>'; }).join('');

    var listHtml = '';
    if (fTabs.length > 2) listHtml += '<div class="chips don-chips" role="tablist" aria-label="Lọc theo loại đơn">' + fTabs.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (df === t[0]) + '" class="chip' + (df === t[0] ? ' on' : '') + '" data-donf="' + t[0] + '">' + esc(t[1]) + (t[2] ? '<em>' + t[2] + '</em>' : '') + '</button>'; }).join('') + '</div>';
    var stTabs = [['all', 'Tất cả'], ['Chờ duyệt', 'Chờ duyệt'], ['Đã duyệt', 'Đã duyệt'], ['Từ chối', 'Từ chối']];
    listHtml += '<div class="don-st-seg" role="tablist" aria-label="Lọc theo trạng thái">' + stTabs.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (dst === t[0]) + '" class="' + (dst === t[0] ? 'on' : '') + '" data-donst="' + t[0] + '">' + esc(t[1]) + '</button>'; }).join('') + '</div>';
    if (df === 'all') {
      var anyDon = fNGHI.length || fXL.length || fMINE.length || fGL.length;
      if (!anyDon) listHtml += '<section class="nvx-card nvx-empty">' + (dst === 'all' ? 'Chưa có đơn nào. Bấm <b>+ Tạo đơn</b> để gửi đơn mới.' : 'Không có đơn nào ở trạng thái "' + esc(dst) + '".') + '</section>';
      else {
        if (fNGHI.length) listHtml += '<div class="nvx-sec">Đơn xin nghỉ (' + fNGHI.length + ')</div><section class="nvx-card nvx-list">' + nghiItems + '</section>';
        if (fXL.length) listHtml += '<div class="nvx-sec">Đi muộn, về sớm (' + fXL.length + ')</div><section class="nvx-card nvx-list">' + xmItems + '</section>';
        if (fMINE.length) listHtml += '<div class="nvx-sec">' + ((st.tu_cfg || {}).on || (st.ms_cfg || {}).on ? 'Làm thêm, đổi ca, đề xuất' : 'Làm thêm, đổi ca') + ' (' + fMINE.length + ')</div><section class="nvx-card nvx-list">' + dkItems + '</section>';
        if (fGL.length) listHtml += '<div class="nvx-sec">Giải trình quên chấm (' + fGL.length + ')</div><section class="nvx-card nvx-list">' + gtItems + '</section>';
      }
    } else if (df === 'nghi') {
      listHtml += '<section class="nvx-card nvx-list">' + (fNGHI.length ? nghiItems : '<div class="empty">Chưa có đơn xin nghỉ nào</div>') + '</section>';
    } else if (df === 'xm') {
      listHtml += '<section class="nvx-card nvx-list">' + (fXL.length ? xmItems : '<div class="empty">Chưa có đơn đi muộn, về sớm phù hợp</div>') + '</section>';
      if (XC.on) listHtml += '<p class="nvx-note xm-rule">' + ni('help', 14) + '<span>Quy định: ' + esc(xmRule(XC)) + '.</span></p>';
    } else if (df === 'dk') {
      listHtml += '<section class="nvx-card nvx-list">' + (fMINE.length ? dkItems : '<div class="empty">Chưa có đơn làm thêm, đổi ca hoặc đề xuất nào</div>') + '</section>';
    } else if (df === 'gt') {
      listHtml += '<section class="nvx-card nvx-list">' + (fGL.length ? gtItems : '<div class="empty">Chưa có giải trình quên chấm nào</div>') + '</section>';
    }

    var qActs = [['nghi', 'Xin nghỉ phép', 'cal', 'Phép năm, ốm, việc riêng'], ['online', 'Làm việc Online', 'homew', 'Tối đa 1 ngày/tháng']];
    if (XC.on) qActs.push(['xm', 'Đi muộn / Về sớm', 'xm', 'Báo đến muộn hoặc về sớm']);
    if ((st.gt_cfg || {}).on) qActs.push(['gt', 'Quên chấm công', 'finger', 'Giải trình giờ vào, giờ ra']);
    if ((st.lt_cfg || {}).on) qActs.push(['lt', 'Làm thêm giờ', 'ot', 'Đăng ký tăng ca']);
    if ((st.dc_cfg || {}).on && st.lich && HS && HS.lich && HS.lich.sx) qActs.push(['dc', 'Đổi ca', 'swap', 'Đổi ca trong lịch xếp ca']);
    if ((st.tu_cfg || {}).on) qActs.push(['tu', 'Tạm ứng lương', 'wallet', 'Đề xuất tạm ứng']);
    if ((st.ms_cfg || {}).on) qActs.push(['ms', 'Đề xuất mua sắm', 'bag', 'Mua đồ dùng, thiết bị']);

    if (donView === 'cc') {
      var ccItemsHtml = CC_DON.map(function (d) {
        var ccTxt = ccTenList(d.ban_giao);
        return '<section class="nvx-card nvx-duyet"><div class="nvx-row"><span class="who">' + avHtml('', d.ten, 'sm') + '<span><b>' + esc(d.ten || d.ma) + '</b><small>' + esc(String(d.pb || '').split(' · ').pop()) + (d.tao ? ' · gửi ' + fDate(d.tao).slice(0, 5) : '') + '</small></span></span><span class="pill ' + (DS[d.trang_thai] || 'inf') + '">' + esc(d.trang_thai) + '</span></div>' +
          '<dl class="kv2"><dt>Loại đơn</dt><dd>' + esc(d.loai) + '</dd><dt>Thời gian</dt><dd><span class="nw">' + vnD(d.tu) + '</span>' + (d.den !== d.tu ? ' – <span class="nw">' + vnD(d.den) + '</span>' : '') + (d.buoi ? '<small class="sub">Nửa ngày – buổi ' + (d.buoi === 'S' ? 'sáng' : 'chiều') + '</small>' : d.so_ngay ? '<small class="sub">' + num(d.so_ngay) + ' ngày</small>' : '') + '</dd>' +
          (d.ke_hoach ? '<dt>Kế hoạch CV</dt><dd>' + esc(d.ke_hoach) + '</dd>' : '') +
          (d.ly_do ? '<dt>Lý do</dt><dd>' + esc(d.ly_do) + '</dd>' : '') +
          (d.nguoi_duyet ? '<dt>Người duyệt</dt><dd>' + esc(d.nguoi_duyet) + '</dd>' : '') +
          (ccTxt ? '<dt>Tiếp nhận TT</dt><dd>' + esc(ccTxt) + '</dd>' : '') + '</dl></section>';
      }).join('');
      h += segHtml + '<div class="don-wrap duyet-mode"><div class="don-main"><div class="nvx-sec">Đơn bạn cần nắm thông tin (' + CC_DON.length + ')</div>' + ccItemsHtml + '</div></div>';
    } else if (donView === 'duyet') {
      if (st.bp && st.bp.n > 0 && !BP && !BP_LOADING) bpLoad(st);
      var askHtml = ask.length ? '<div class="nvx-sec">Đồng nghiệp muốn đổi ca với bạn (' + ask.length + ')</div>' + ask.map(function (x) { return '<section class="nvx-card nvx-duyet"><div class="nvx-row"><span class="who">' + avHtml('', x.ten, 'sm') + '<span><b>' + esc(x.ten) + '</b><small>gửi ' + fDate(x.tao || st.now).slice(0, 5) + '</small></span></span><span class="pill no">Chờ bạn</span></div><dl class="kv2"><dt>Ngày</dt><dd>' + THU[isoDow(x.ngay)] + ', ' + vnD(x.ngay) + '</dd><dt>Đổi ca</dt><dd>' + esc(x.ten) + ' sang ca <b>' + esc(x.ca_moi) + '</b>, bạn nhận ca <b>' + esc(x.ca_cu || '–') + '</b></dd>' + (x.ly_do ? '<dt>Lý do</dt><dd>' + esc(x.ly_do) + '</dd>' : '') + '</dl><div class="nvx-2"><button class="btn pri" data-dko="' + esc(x.so) + '">Đồng ý</button><button class="btn" data-dkn="' + esc(x.so) + '">Không đồng ý</button></div><p class="nvx-note">Đồng ý xong, đơn chuyển tới quản lý duyệt.</p></section>'; }).join('') : '';
      h += segHtml + '<div class="don-wrap duyet-mode"><div class="don-main"><div id="push-hint"></div>' + askHtml +
        '<div id="don-mgr-box">' + mgrDonBoxHtml(st, 'don') + '</div>' +
        (st.bp && st.bp.n > 0 ? '<button type="button" class="nvx-task bp-go" id="don-go-bp"><span class="ti acc">' + ni('org', 20) + '</span><span class="tx"><b>Bộ phận của tôi</b><small>Hôm nay ai đi làm · Bảng công · Chuyên cần</small></span>' + ni('go', 18) + '</button>' : '') +
        '</div></div>';
    } else {
      h += segHtml + '<div class="don-wrap"><div class="don-main"><div id="push-hint"></div>' +
        quotaHtml +
        '<button type="button" class="nvx-big don-mb-cta" data-don-mo>+ Tạo đơn</button>' +
        '<div class="don-list-blk">' + listHtml + '</div></div>' +
        '<aside class="don-side">' +
        (MS.qp ? (function () {
          var qpOld = MS.qp.nam && +MS.qp.nam !== +q.y, tonCon = MS.qp.ton && +MS.qp.ton.con > 0 ? +MS.qp.ton.con : 0, qpCap = (+MS.qp.tong || 0) + tonCon;
          return '<section class="nvx-card don-qp-mb"><div class="nvx-row"><span class="nvx-lbl">Phép năm ' + (MS.qp.nam || q.y) + '</span><span class="small muted">' + (qpOld ? 'chưa đồng bộ năm ' + q.y : 'tính đến ' + q.d + '/' + q.m) + '</span></div><div class="nvx-big-num"><b>' + num(MS.qp.con) + '</b> ngày còn lại / ' + num(MS.qp.tong) + (tonCon ? ' <small class="muted">(+' + num(tonCon) + ' tồn)</small>' : '') + '</div><div class="nvx-bar" role="img" aria-label="Đã dùng ' + MS.qp.da + ' trên ' + qpCap + ' ngày"><i style="width:' + Math.min(100, Math.round(MS.qp.da / (qpCap || 1) * 100)) + '%"></i></div><div class="nvx-row small muted"><span>Đã nghỉ ' + num(MS.qp.da) + '</span><span>Chờ duyệt ' + num(MS.qp.cho || 0) + '</span></div>' + (tonCon ? '<div class="nvx-note" style="margin:8px 0 0;font-size:12px">Gồm <b>' + num(tonCon) + '</b> ngày phép tồn năm ' + ((+MS.qp.nam || +q.y) - 1) + (MS.qp.ton.han ? ' (dùng đến ' + vnD(MS.qp.ton.han) + ')' : '') + '.</div>' : '') + '</section>';
        })() : '') +
        '<section class="nvx-card don-quick"><span class="nvx-lbl">Tạo nhanh</span><div class="don-qgrid">' + qActs.map(function (a) { return '<button type="button" class="don-qbtn" data-don-quick="' + a[0] + '"><span class="ti">' + ni(a[2], 17) + '</span><span>' + esc(a[1]) + '<small>' + esc(a[3]) + '</small></span></button>'; }).join('') + '</div>' + (XC.on ? '<p class="nvx-note xm-rule" style="margin:4px 0 0">' + ni('help', 14) + '<span>' + esc(xmRule(XC)) + '.</span></p>' : '') + '</section>' +
        '</aside></div>';
    }
  }
  /* ---------- LƯƠNG ---------- */
  if (T === 'luong') {
    var P = (st.phieu || []).slice().sort(function (a, b) { return a.ym < b.ym ? 1 : -1; });
    NVT.tt = MS.tt ? { ym: MS.ym, t: MS.tt, at: MS.tam ? MS.tam.chot : 0 } : null;
    if (MS.tt) h += '<button type="button" class="nvx-card nvx-row nvx-ttb" id="tt-o" aria-label="Xem chi tiết tạm tính lương tháng ' + (+q.m) + '"><span><span class="nvx-lbl">Tạm tính tháng ' + (+q.m) + '</span><br><b style="font-size:20px">' + money(Math.round(MS.est / 1000) * 1000) + ' đ</b></span><span class="small muted nvx-ttr"><span>' + esc(MS.tt.cong) + ' đến hôm nay · chưa trừ BH, thuế</span><span class="nvx-ttg">Xem chi tiết' + ni('go', 16) + '</span></span></button>';
    else if (MS.est != null) h += '<section class="nvx-card nvx-row"><span><span class="nvx-lbl">Tạm tính tháng ' + (+q.m) + '</span><br><b style="font-size:20px">' + money(Math.round(MS.est / 1000) * 1000) + ' đ</b></span><span class="small muted" style="max-width:52%;text-align:right">' + (MS.sx ? num(MS.gio) + ' giờ công' : num(MS.dl ? Math.max(0, (MS.dl.huong || 0) - (MS.dl.le || 0)) : 0, 2) + '/' + MS.chuan + ' công') + ' đến hôm nay · chưa trừ BH, thuế</span></section>';
    if (P.length) {
      var p0 = P[0], d0l = p0.du_lieu || {}, prev = P[1] ? +(P[1].du_lieu || {}).tl || 0 : null, dif = prev == null ? null : (+d0l.tl || 0) - prev;
      h += '<section class="nvx-net"><span>Thực lĩnh tháng ' + p0.ym.slice(5) + '/' + p0.ym.slice(0, 4) + ' (gần nhất)</span><b>' + money(d0l.tl) + ' đ</b><small>' + esc(d0l.cong || '') + (dif != null ? ' · ' + (dif >= 0 ? '+' : '−') + money(Math.abs(dif)) + ' đ so với tháng trước' : '') + '</small><button type="button" class="nvx-netbtn" id="yr">' + ni('luong', 16) + 'Biến động theo năm</button></section>';
      var PY = phYears(P); if (!NVT.phy || PY.indexOf(NVT.phy) < 0) NVT.phy = PY[0]; var PP = P.filter(function (p) { return +p.ym.slice(0, 4) === NVT.phy; });
      h += '<div class="ph-hd"><span class="nvx-sec" style="margin:0">Phiếu lương (' + PP.length + ')</span><span class="ph-yw"><button type="button" class="ph-yb" id="ph-y" aria-expanded="' + !!NVT.phyO + '">' + ni('cal', 15) + '<span>Năm</span><b>' + NVT.phy + '</b><i>▾</i></button>' +
        (NVT.phyO ? '<span class="ph-yl" role="listbox">' + PY.map(function (y) { var n = P.filter(function (p) { return +p.ym.slice(0, 4) === y; }).length; return '<button type="button" role="option" class="' + (y === NVT.phy ? 'on' : '') + '" data-phy="' + y + '"><b>Năm ' + y + '</b><small>' + n + ' phiếu</small></button>'; }).join('') + '</span>' : '') + '</span></div>' +
        '<section class="nvx-card nvx-list nvx-phl">' + PP.map(function (p) { var d = p.du_lieu || {}, open = false;
        return '<button type="button" class="it' + (open ? ' on' : '') + '" data-pho="' + p.ym + '" aria-expanded="' + open + '"><span class="ic">T' + (+p.ym.slice(5)) + '<small>' + p.ym.slice(0, 4) + '</small></span><span class="tx"><b>Tháng ' + (+p.ym.slice(5)) + '/' + p.ym.slice(0, 4) + (!p.xem_at ? ' <em class="tag ql">Mới</em>' : '') + '</b><small>' + esc(d.cong || '') + '</small></span><span class="amt">' + money(d.tl) + ' đ</span>' + ni('go', 16) + '</button>' +
          ''; }).join('') + '</section>';
    } else if (HSo.bl) { var bl = HSo.bl; h += '<section class="nvx-net"><span>Thực lĩnh tháng ' + bl.ym.slice(5) + '/' + bl.ym.slice(0, 4) + '</span><b>' + money(bl.tl) + ' đ</b><small>' + bl.cong + ' / ' + bl.chuan + ' công</small></section>'; }
    else h += '<section class="nvx-card nvx-empty">Chưa có phiếu lương. Kế toán gửi phiếu lên đây sau khi chốt lương' + (HS && HS.vao && HS.vao >= MS.ym + '-01' ? ' (bạn mới vào làm tháng này)' : '') + '.</section>';
  }
  /* ---------- HỌC (12/11 17:42: Đào tạo nội bộ thành tab riêng) ---------- */
  if (T === 'hoc' && DK && !NVT.dtK && st.dt && (st.dt.kh || []).length && (!NVT.dtSub || NVT.dtSub === 'mine')) h += dtWelcome(st, ten, cty); // 16/11 anh: giao diện máy tính – lời chào hệ thống đào tạo nội bộ
  if (T === 'hoc') h += '<section class="nvx-card dtx-page' + (!NVT.dtK ? ' dtx-home' : '') + '" id="dt-b">' + dtSheetBody(st) + '</section>';
  /* ---------- TÔI ---------- */
  if (T === 'toi') h += toiHtml(st, HS, HSo, ten, cty, av);
  h += '</main></div>';
  var cleanBrandSub = (brd.sub && brd.sub !== st.me.ma && !/^[A-Z]{1,5}\d{2,6}$/i.test(String(brd.sub).trim())) ? brd.sub : 'Cổng thông tin nhân sự';
  var mbTabs = [['home', 'Home'], ['cong', 'Công'], ['hoc', 'Học tập'], ['don', 'Đơn'], ['toi', 'Cá nhân']];
  var dkTabs = [['home', 'Home'], ['hoc', 'Học tập'], ['cong', 'Công'], ['lich', 'Lịch'], ['don', 'Đơn'], ['luong', 'Lương']];
  var navTabs = DK ? dkTabs : mbTabs;
  var dtTodoN = st.dt ? (st.dt.kh || []).filter(function (k) { return dtEv(st, k).st !== 'dat'; }).length : 0;
  h += '<nav class="nvx-nav" aria-label="Các mục chính">' + (DK ? '<div class="dk-brand"><img src="' + esc(brd.logo) + '" alt="' + esc(brd.name) + '" onerror="this.onerror=null;this.src=\'/icon.svg\'"><span><b>' + esc(brd.name) + '</b><small>' + esc(cleanBrandSub) + '</small></span></div>' : '') + navTabs.map(function (x) { var dot = (x[0] === 'cong' && (need || (!DK && L && L.mo && L.mo.length))) || (x[0] === 'lich' && L && L.mo && L.mo.length) || (x[0] === 'luong' && phNew.length) || (x[0] === 'don' && DU.length) || (!DK && x[0] === 'hoc' && dtTodoN > 0) || (x[0] === 'toi' && !DK && phNew.length > 0); var cls = (x[0] === T ? 'on' : '') + (DK && x[0] === 'hoc' ? ' dk-hoc-nav' : ''); return '<button type="button" data-tab="' + x[0] + '" class="' + cls.trim() + '"' + (x[0] === T ? ' aria-current="page"' : '') + '>' + ni(x[0], 21) + '<span>' + x[1] + '</span>' + (DK && x[0] === 'hoc' && dtTodoN ? '<em class="dk-hoc-badge">' + dtTodoN + '</em>' : '') + (dot ? '<i class="dot" aria-label="có việc mới"></i>' : '') + '</button>'; }).join('') +
    (DK ? ('<span class="dk-sp"></span><button type="button" class="dk-me' + (T === 'toi' ? ' on' : '') + '" data-tab="toi" title="Xem hồ sơ cá nhân">' + avHtml(av, ten, 'sm') + '<span><b>' + esc(ten) + '</b><small>Mã NV: ' + esc(st.me.ma) + '</small></span>' + ni('go', 16) + '</button>' + (st.me.qt ? '<button type="button" class="dk-qt" data-qt>' + ni('qt', 21) + '<span>Quản trị</span></button>' : '') + '<button type="button" class="dk-v" data-view="mb">' + ni('mb', 18) + '<span>Xem dạng điện thoại</span></button>') : '') + '</nav>';
  h += '<div class="nvx-sheet" id="sheet" hidden><div class="bd" data-close></div><div class="pn" role="dialog" aria-modal="true" aria-labelledby="sh-t"><div class="hd"><b id="sh-t"></b><button type="button" class="nvx-ib" data-close aria-label="Đóng">' + ni('x', 18) + '</button></div><div class="bdy" id="sh-b"></div></div></div>';
  app.innerHTML = h + '</div></div>';
  if (window.AlphaTheme && typeof window.AlphaTheme.syncNow === 'function') window.AlphaTheme.syncNow();
  if (window.AlphaHub && typeof window.AlphaHub.syncNow === 'function') window.AlphaHub.syncNow();
  nvBind(st, { HS: HS, HSo: HSo, K: K, L: L, need: need, next: next, last: last, MS: MS, tIso: tIso, ten: ten });
}
function monthGrid(ym, fn) {
  var n = ymDays(ym), w0 = (isoDow(ym + '-01') + 6) % 7, h = '<div class="nvx-cal" role="grid"><span class="w">T2</span><span class="w">T3</span><span class="w">T4</span><span class="w">T5</span><span class="w">T6</span><span class="w">T7</span><span class="w su">CN</span>';
  for (var i = 0; i < w0; i++) h += '<span class="c pad"></span>';
  for (var d = 1; d <= n; d++) { var iso = ym + '-' + (d < 10 ? '0' : '') + d, o = fn(iso) || {}; h += '<' + (o.a ? 'button type="button"' : 'span') + ' class="c ' + (o.c || '') + '" ' + (o.a || '') + '><span class="n">' + d + '</span>' + (o.h ? o.h : o.t ? '<em>' + esc(o.t) + '</em>' : '') + '</' + (o.a ? 'button' : 'span') + '>'; }
  return h + '</div>';
}
function legendOf(K, ng, L) { var seen = {}, out = '', ks = []; Object.keys(ng).forEach(function (dd) { String(ng[dd] || '').split('·').forEach(function (k) { if (k && k !== '–') ks.push(k); }); }); var hasSplit = Object.keys(ng).some(function (dd) { return String(ng[dd] || '').indexOf('·') > 0; }); ks.forEach(function (k) { if (!k || seen[k]) return; seen[k] = 1; var t = kType(K, k, L), m = K[String(k).toUpperCase()]; out += '<span title="' + esc(k + ' ' + (m ? m[1] : '')) + '"><i class="k-' + t + '"></i><b>' + esc(k) + '</b> ' + esc(m ? m[1] : (L && L.ca ? lParts(L, k).map(function (x) { return x.ten; }).join(' + ') : KT_TXT[t] || '')) + '</span>'; }); if (hasSplit) out += '<span><b>X·P</b> buổi sáng · buổi chiều</span>'; return out; }
function toiHtml(st, HS, HSo, ten, cty, av) {
  var S = NVT.sub, h = '', hd0 = HS ? (HS.hop_dong || []).filter(function (x) { return x.hien_tai; })[0] : HSo.hd ? { loai: HSo.hd.loai, so: HSo.hd.so, hl: HSo.hd.hl, het: HSo.hd.het } : null, vao = (HS && HS.vao) || HSo.vao;
  if (!S) {
    var tn = ''; if (vao) { var mo = (vp(st.now).y - +vao.slice(0, 4)) * 12 + (+vp(st.now).m - +vao.slice(5, 7)); tn = mo >= 12 ? Math.floor(mo / 12) + ' năm' + (mo % 12 ? ' ' + (mo % 12) + ' tháng' : '') : mo > 0 ? mo + ' tháng' : 'dưới 1 tháng'; }
    // 12/11 13:43 anh: làm lại màn Bạn – thẻ hồ sơ có dải màu, thông tin có biểu tượng, menu chia nhóm, mỗi mục một màu
    var cdx = cdFmt((HS && HS.cd) || HSo.cd || ''), tt = (HS && HS.tt) || HSo.tt || 'Đang làm việc', pb = (HS && HS.pb) || HSo.pb || '';
    var lSt = dtMyStats(st);
    h += '<section class="nvx-me2"><div class="band"></div><div class="row"><button type="button" class="nvx-avup" id="av-btn" aria-label="Đổi ảnh đại diện">' + avHtml(av, ten, 'lg') + '<span class="cam">' + ni('cam', 15) + '</span></button><input type="file" id="av-in" accept="image/*" hidden>' +
      '<span class="pill ' + (/đang làm/i.test(tt) ? 'ok' : 'inf') + '">' + esc(tt) + '</span></div>' +
      '<b class="nm">' + esc(ten) + '</b><span class="cd">' + cdx + (pb ? ' · ' + esc(pb) : '') + '</span><span class="ma">Mã nhân viên ' + esc(st.me.ma) + '</span>' +
      '<div class="chips">' + (tn ? '<span><i>' + ni('clock', 14) + '</i><em>Thâm niên</em><b>' + tn + '</b></span>' : '') + (hd0 ? '<span><i>' + ni('doc', 14) + '</i><em>' + (/thử việc/i.test(hd0.loai) ? 'Thử việc' : 'Hợp đồng') + (hd0.het ? ' đến' : '') + '</em><b>' + (hd0.het ? vnD(hd0.het) : 'Không thời hạn') + '</b></span>' : '') + (HS && HS.khoi ? '<span><i>' + ni('bld', 14) + '</i><em>Khối</em><b>' + esc(HS.khoi) + '</b></span>' : '') + '</div>' +
      (lSt.total || lSt.pts ? '<div class="nvx-lstats"><button type="button" data-sub="cert"><b>' + lSt.done + '/' + lSt.total + '</b><small>Chứng nhận</small></button><button type="button" data-tab="hoc"><b>' + esc(lSt.durTxt) + '</b><small>Thời lượng học</small></button><button type="button" data-tab="hoc"><b>' + lSt.pts + ' đ</b><small>Điểm tích lũy</small></button></div>' : '') + '</section>';
    var rows = [['bld', 'Công ty', esc(cty), ''], ['org', 'Phòng ban', esc(pb), ''], ['user', 'Quản lý trực tiếp', esc(HS && HS.ql_ten ? HS.ql_ten : '–'), ''], ['cal', 'Ngày vào làm', vnD(vao), '']];
    if (hd0) rows.push(['doc', 'Hợp đồng hiện tại', esc(hd0.loai), hd0.so ? 'Số ' + esc(hd0.so) : '']);
    h += '<section class="nvx-card nvx-info">' + rows.map(function (r) { return '<div class="r"><span class="ic">' + ni(r[0], 17) + '</span><span class="tx"><em>' + r[1] + '</em><b>' + r[2] + '</b>' + (r[3] ? '<small>' + r[3] + '</small>' : '') + '</span></div>'; }).join('') + '</section>';
    if (st.me.qt) h += '<div class="nvx-grp">Quản trị</div><section class="nvx-card nvx-list nvx-menu nvx-menu2">' + qtItem(st, 'it') + '</section>';
    var VBn = st.vb && (st.vb.ds || []).length, TBN = (st.tb || []).filter(function (x) { return !x.doc_at; }).length; h += '<div class="nvx-grp">Công ty</div><section class="nvx-card nvx-list nvx-menu nvx-menu2"><button type="button" class="it" data-sub="vb"><span class="ic c2">' + ni('doc', 18) + '</span><span class="tx"><b>Kho văn bản chung</b><small>' + (VBn ? VBn + ' tài liệu: nội quy, quy định, quy chế…' : 'Nội quy, quy định, quy chế, KPI') + '</small></span>' + ni('go', 16) + '</button><button type="button" class="it" data-bell><span class="ic c4">' + ni('bell', 18) + '</span><span class="tx"><b>Thông báo</b><small>' + (TBN ? TBN + ' thông báo chưa đọc' : 'Không có thông báo mới') + '</small></span>' + ni('go', 16) + '</button></section>'; // 16/11
    var phNewToi = (st.phieu || []).filter(function (p) { return !p.xem_at; }).length;
    h += '<div class="nvx-grp">Lương & Thu nhập</div><section class="nvx-card nvx-list nvx-menu nvx-menu2">' +
      '<button type="button" class="it" data-tab="luong"><span class="ic c5">' + ni('luong', 18) + '</span><span class="tx"><b>Lương & Phiếu lương' + (phNewToi ? ' <em class="tag ql">' + phNewToi + ' mới</em>' : '') + '</b><small>Phiếu lương hàng tháng, tạm tính & biến động năm</small></span>' + ni('go', 16) + '</button></section>';
    h += '<div class="nvx-grp">Hồ sơ của bạn</div><section class="nvx-card nvx-list nvx-menu nvx-menu2">' + [['org', 'org', 'Sơ đồ tổ chức', 'Phòng ban, quản lý trực tiếp, đồng nghiệp', 'c1'], ['hs', 'user', 'Hồ sơ cá nhân', 'Thông tin, giấy tờ đã nộp', 'c2'], ['hd', 'doc', 'Hợp đồng', (HS && (HS.hop_dong || []).length) ? HS.hop_dong.length + ' hợp đồng' : 'Hợp đồng lao động', 'c3'], ['ht', 'path', 'Hành trình làm việc', 'Các mốc tại công ty', 'c4'], ['ts', 'pc', 'Thiết bị, tài sản', HS && HS.ts && HS.ts.length ? HS.ts.length + ' tài sản bạn đang sử dụng' : 'Máy móc, phần mềm công ty giao cho bạn', 'c5']].map(function (x) { return '<button type="button" class="it" data-sub="' + x[0] + '"><span class="ic ' + x[4] + '">' + ni(x[1], 18) + '</span><span class="tx"><b>' + x[2] + '</b><small>' + esc(x[3]) + '</small></span>' + ni('go', 16) + '</button>'; }).join('') + '</section>' +
      '<div class="nvx-grp">Tiện ích & Học tập</div><section class="nvx-card nvx-list nvx-menu nvx-menu2">' +
      '<button type="button" class="it" data-tab="hoc"><span class="ic c6">' + ni('hoc', 18) + '</span><span class="tx"><b>Học tập & Phát triển</b><small>' + (st.dt && (st.dt.kh || []).length ? st.dt.kh.length + ' khóa học của bạn' : 'Đào tạo nội bộ & nâng cao năng lực') + '</small></span>' + ni('go', 16) + '</button>' +
      '<button type="button" class="it" data-sub="cert"><span class="ic c3">' + ni('okc', 18) + '</span><span class="tx"><b>Chứng nhận của tôi</b><small>' + (lSt.done ? 'Đã đạt ' + lSt.done + ' chứng nhận hoàn thành' : 'Chứng nhận sẽ hiện ở đây khi hoàn thành khóa học') + '</small></span>' + ni('go', 16) + '</button>' +
      '<button type="button" class="it" data-tab="lich"><span class="ic c1">' + ni('lich', 18) + '</span><span class="tx"><b>Lịch làm việc & Ca trực</b><small>Xem lịch làm việc theo tháng, ca đăng ký</small></span>' + ni('go', 16) + '</button></section>' +
      '<div class="nvx-grp">Hỗ trợ & Góp ý</div><section class="nvx-card nvx-list nvx-menu nvx-menu2">' +
      '<button type="button" class="it" data-sub="help"><span class="ic c1">' + ni('help', 18) + '</span><span class="tx"><b>Cẩm nang sử dụng & Hỏi đáp (FAQ)</b><small>Cách cài app, chấm công, gửi đơn, tra cứu</small></span>' + ni('go', 16) + '</button>' +
      '<button type="button" class="it" id="app-fb-btn"><span class="ic c2">' + ni('chat', 18) + '</span><span class="tx"><b>Góp ý & Báo lỗi</b><small>Báo lỗi ứng dụng hoặc đóng góp ý kiến tới quản trị viên</small></span>' + ni('go', 16) + '</button></section>' +
      '<div class="nvx-grp">Tài khoản</div><section class="nvx-card nvx-list nvx-menu nvx-menu2">' +
      '<button type="button" class="it" id="push-it"><span class="ic c4">' + ni('bell', 18) + '</span><span class="tx"><b>Thông báo trên máy này</b><small id="push-st">Đang kiểm tra…</small></span>' + ni('go', 16) + '</button>' +
      '<button type="button" class="it" id="theme-btn"><span class="ic c3">' + ni('sun', 18) + '</span><span class="tx"><b>Giao diện Sáng / Tối</b><small id="theme-lbl">' + themeLbl() + '</small></span>' + ni('go', 16) + '</button>' +
      (window.AlphaTheme && window.AlphaTheme.getState().boot.active && window.AlphaTheme.getState().boot.allowEmployeeOverride ? '<button type="button" class="it" id="season-btn"><span class="ic c2">' + ni('star', 18) + '</span><span class="tx"><b>Giao diện mùa lễ hội</b><small id="season-lbl">' + (window.AlphaTheme.getState().pref.preference === 'default' ? 'Đang dùng giao diện mặc định' : 'Đang bật theo công ty') + '</small></span>' + ni('go', 16) + '</button>' : '') +
      '<button type="button" class="it" id="snd-btn"><span class="ic c1">' + ni('bell', 18) + '</span><span class="tx"><b>Âm thanh khi chấm công</b><small id="snd-lbl">' + (punchSndOn() ? 'Đang bật · chạm để tắt' : 'Đang tắt · chạm để bật') + '</small></span>' + ni('go', 16) + '</button>' +
      '<button type="button" class="it" data-sub="pin"><span class="ic c6">' + ni('lock', 18) + '</span><span class="tx"><b>' + (st.me.mk ? 'Đổi mật khẩu' : 'Đổi mã PIN') + '</b><small>' + (st.me.mk ? 'Dùng chung cho app và trang quản trị' : 'Mã đăng nhập trang nhân viên') + '</small></span>' + ni('go', 16) + '</button>' +
      '<button type="button" class="it out" id="out-btn"><span class="ic bad">' + ni('out', 18) + '</span><span class="tx"><b>' + (DEMO ? 'Đổi người khác' : 'Đăng xuất') + '</b></span></button></section>';
    return h;
  }
  if (S === 'cert') {
    var certs = ((st.dt && st.dt.kh) || []).map(function (k) { return { k: k, e: dtEv(st, k) }; }).filter(function (x) { return x.e.st === 'dat'; });
    if (!certs.length) return '<section class="nvx-card nvx-empty">Bạn chưa có chứng nhận nào. Hoàn thành 100% bài học và bài kiểm tra đạt yêu cầu để nhận chứng nhận.</section>';
    return '<div class="nvx-sec">Chứng nhận đã đạt (' + certs.length + ')</div><section class="nvx-card nvx-list">' + certs.map(function (x) {
      var ng = x.e.r && (x.e.r.xong || x.e.r.xn) ? vnD(x.e.r.xong || x.e.r.xn) : vnD(isoVN0(st.now));
      return '<div class="it top"><span class="ic" style="background:#FFF2E8;color:#D9681F">' + ni('okc', 18) + '</span><span class="tx"><b>' + esc(x.k.ten) + '</b><small>Hoàn thành ngày ' + esc(ng) + '</small><div style="margin-top:6px"><button type="button" class="btn sm pri" data-dtcert="' + esc(x.k.id) + '">Xem & Tải chứng nhận</button></div></span></div>';
    }).join('') + '</section>';
  }
  if (S === 'help') return helpHtml(st);
  if (S === 'bp') return '<div id="bp"><section class="nvx-card nvx-empty">Đang tải dữ liệu bộ phận…</section></div>';
  if (S === 'org') return '<div id="org"><section class="nvx-card nvx-empty">Đang tải sơ đồ tổ chức…</section></div>';
  if (S === 'hs') {
    if (!HS) return '<section class="nvx-card nvx-empty">Hồ sơ sẽ hiện ở đây sau khi phòng nhân sự đồng bộ từ Phần mềm quản lý nhân sự toàn diện.</section>';
    var Kf = (st.kho || []).filter(function (f) { return f.kho === 'hoso'; });
    h += '<div class="nvx-sec">Thông tin của bạn</div><section class="nvx-card"><dl class="kv2"><dt>Họ và tên</dt><dd>' + esc(HS.ten) + '</dd><dt>Mã nhân viên</dt><dd>' + esc(st.me.ma) + '</dd><dt>Chức danh</dt><dd>' + cdFmt(HS.cd) + '</dd>' + (HS.info || []).map(function (x) { return '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>'; }).join('') + '</dl><p class="nvx-note" style="margin:8px 0 0">Số giấy tờ, tài khoản chỉ hiện 4 số cuối. Thông tin sai: báo phòng nhân sự để sửa.</p></section>';
    if ((HS.giay_to || []).length) h += '<div class="nvx-sec">Giấy tờ đã nộp</div><section class="nvx-card nvx-list">' + HS.giay_to.map(function (x) { var fs = Kf.filter(function (f) { return f.ref === x.ten; }); return '<div class="it top"><span class="ic' + (x.tt === 'Đã nộp' ? '' : ' bad') + '">' + ni(x.tt === 'Đã nộp' ? 'check' : 'x', 16) + '</span><span class="tx"><b>' + esc(x.ten) + '</b><small>' + esc(x.tt) + (x.ngay ? ' · ' + esc(x.ngay) : '') + (fs.length ? ' · ' + fs.length + ' bản scan' : '') + '</small>' + fs.map(fileRow).join('') + '</span></div>'; }).join('') +
      (!Kf.length && HS.kho && HS.kho.hoso ? '<p class="hint">Có ' + HS.kho.hoso + ' file scan lưu ở phòng nhân sự.</p>' : '') + '</section>' + (Kf.some(function (f) { return f.mau; }) ? '<p class="nvx-note">Bản thử: các bản scan là ảnh mẫu tự vẽ (dữ liệu hư cấu) để thử nút Xem, Tải.</p>' : '');
    return h;
  }
  if (S === 'vb') { // 16/11 anh: kho thông tin chung toàn công ty
    var VB = st.vb || {}, DSV = VB.ds || [];
    if (!DSV.length) return '<section class="nvx-card nvx-empty">Công ty chưa đưa tài liệu nào lên. Nội quy, quy định, quy chế sẽ hiện ở đây khi phòng nhân sự ban hành.</section>';
    var tIso0 = isoVN0(st.now), rc = function (d) { return d.ngay && (Date.parse(tIso0) - Date.parse(d.ngay)) / 864e5 <= 14; };
    var grs = (VB.nhom || []).concat(DSV.map(function (d) { return d.nhom; }).filter(function (g, i, a) { return (VB.nhom || []).indexOf(g) < 0 && a.indexOf(g) === i; }));
    h += '<p class="nvx-note" style="margin:0 2px">Tài liệu công ty ban hành để mọi nhân viên nắm và thực hiện. Bấm <b>Xem</b> để đọc, <b>Tải</b> để lưu về máy.</p>';
    grs.forEach(function (g) { var L = DSV.filter(function (d) { return d.nhom === g; }).sort(function (a, b) { return (a.tt === 'Hết hiệu lực') - (b.tt === 'Hết hiệu lực') || (b.ngay || '').localeCompare(a.ngay || ''); }); if (!L.length) return;
      h += '<div class="nvx-sec">' + esc(g) + ' (' + L.length + ')</div><section class="nvx-card nvx-list">' + L.map(function (d) { var het = d.tt === 'Hết hiệu lực'; return '<div class="it top vb-it' + (het ? ' het' : '') + '">' + (d.cv ? '<img class="vb-cvi" src="/api/vb-file?id=' + encodeURIComponent(d.cv) + '" alt="" loading="lazy">' : '<span class="ic c2">' + ni('doc', 18) + '</span>') + '<span class="tx"><b>' + esc(d.ten) + (rc(d) && !het ? ' <em class="tag ql">' + (d.ver > 1 ? 'Cập nhật' : 'Mới') + '</em>' : '') + '</b><small>' + (d.so ? esc(d.so) + ' · ' : '') + 'ban hành ' + vnD(d.ngay) + (d.hl ? ' · hiệu lực từ ' + vnD(d.hl) : '') + (d.het ? ' đến ' + vnD(d.het) : '') + '</small>' + (d.mota ? '<small>' + esc(d.mota) + '</small>' : '') + '<span class="vb-bt">' + (het ? '<span class="pill err">Hết hiệu lực</span>' : '<span class="pill ok">Đang hiệu lực</span>') + (d.fid ? '<a class="btn sm" href="/api/vb-file?id=' + encodeURIComponent(d.fid) + '" target="_blank" rel="noopener">Xem</a><a class="btn sm" href="/api/vb-file?id=' + encodeURIComponent(d.fid) + '&tai=1">Tải</a>' : '') + '</span></span></div>'; }).join('') + '</section>'; });
    return h;
  }
  if (S === 'ts') { // 16/11 anh: mục riêng Thiết bị, tài sản trong Hồ sơ của bạn
    var TSL = (HS && HS.ts) || [];
    if (!TSL.length) return '<section class="nvx-card nvx-empty">Bạn chưa được bàn giao tài sản, thiết bị hay phần mềm nào của công ty.</section>';
    [['vl', 'Thiết bị, đồ dùng'], ['dt', 'Phần mềm, tài khoản']].forEach(function (g) { var L = TSL.filter(function (x) { return (x.loai || 'vl') === g[0]; }); if (!L.length) return;
      h += '<div class="nvx-sec">' + g[1] + ' (' + L.length + ')</div><section class="nvx-card nvx-list">' + L.map(function (x) { return '<div class="it top"><span class="ic ' + (g[0] === 'dt' ? 'c2' : 'c3') + '">' + ni(g[0] === 'dt' ? 'doc' : 'pc', 18) + '</span><span class="tx"><b>' + esc(x.ten) + '</b><small>' + esc(x.ma) + (x.nhom ? ' · ' + esc(x.nhom) : '') + (x.tu ? ' · nhận ' + vnD(x.tu) : '') + '</small>' + (x.tk ? '<small>Tài khoản: ' + esc(x.tk) + '</small>' : '') + (x.gh ? '<small>Gia hạn tiếp theo: ' + vnD(x.gh) + '</small>' : '') + (x.ghi ? '<small>' + esc(x.ghi) + '</small>' : '') + (x.link ? '<a class="small" href="' + esc(x.link) + '" target="_blank" rel="noopener">Mở trang truy cập ↗</a>' : '') + '</span></div>'; }).join('') + '</section>'; });
    h += '<p class="nvx-note">Bảo quản, dùng đúng mục đích công việc; không chia sẻ tài khoản cho người ngoài. Làm mất, hư hỏng có trách nhiệm bồi thường theo giá trị tài sản. Bàn giao lại khi chuyển công tác hoặc nghỉ việc.</p>';
    return h;
  }
  if (S === 'hd') {
    var Kh = (st.kho || []).filter(function (f) { return f.kho === 'hd'; }), used = {};
    if (!HS || !(HS.hop_dong || []).length) return '<section class="nvx-card nvx-empty">Chưa có hợp đồng trên app.</section>';
    h += '<section class="nvx-card nvx-list">' + HS.hop_dong.map(function (x, i) { var fs = Kh.filter(function (f) { return f.ref && f.ref === x.so; }); fs.forEach(function (f) { used[f.id] = 1; });
      return '<div class="it top"><span class="ic">' + ni('doc', 18) + '</span><span class="tx"><span class="nvx-row" style="align-items:flex-start;row-gap:4px"><b>' + esc(x.loai) + '</b><span class="pill ' + (x.tt === 'Đang hiệu lực' ? 'ok' : 'inf') + '">' + esc(x.tt || '') + '</span></span><small>Số ' + esc(x.so) + '</small><small>' + (x.het ? vnD(x.hl) + ' – ' + vnD(x.het) : 'Từ ' + vnD(x.hl) + ' · không thời hạn') + '</small>' +
        (x.html ? '<button type="button" class="lnk" data-hdv="' + i + '">Xem nội dung hợp đồng</button>' : '') + fs.map(fileRow).join('') + '</span></div>'; }).join('') + '</section>';
    var rest = Kh.filter(function (f) { return !used[f.id]; });
    if (rest.length) h += '<div class="nvx-sec">Bản đã ký khác</div><section class="nvx-card">' + rest.map(fileRow).join('') + '</section>';
    else if (!Kh.length && HS.kho && HS.kho.hd) h += '<p class="nvx-note">Có ' + HS.kho.hd + ' file bản đã ký lưu ở phòng nhân sự.</p>';
    if (Kh.some(function (f) { return f.mau; })) h += '<p class="nvx-note">Bản thử: bản scan là ảnh mẫu tự vẽ (dữ liệu hư cấu).</p>';
    if (HS.hop_dong.some(function (x) { return !x.html; })) h += '<p class="nvx-note">Nội dung hợp đồng hiện sau khi phòng nhân sự bấm Đồng bộ trong Phần mềm quản lý nhân sự toàn diện.</p>';
    return h;
  }
  if (S === 'ht') {
    var TY = { vao: 'acc', tv: 'inf', hd: 'acc', luong: 'warn', kt: 'acc', kl: 'err', nghi: 'mut' };
    if (!HS || !(HS.hanh_trinh || []).length) return '<section class="nvx-card nvx-empty">Chưa có mốc nào.</section>';
    return '<section class="nvx-card"><ol class="nvx-tl">' + HS.hanh_trinh.map(function (x) { var ci = -1; if (x.so) (HS.hop_dong || []).forEach(function (c, k) { if (c.so === x.so) ci = k; }); var c = ci >= 0 ? HS.hop_dong[ci] : null, sc = c ? (st.kho || []).filter(function (f) { return f.kho === 'hd' && f.ref === c.so; })[0] : null, can = c && (c.html || sc);
      return '<li class="' + (TY[x.ty] || 'mut') + '">' + (can ? '<button type="button" class="tlb" data-htc="' + ci + '">' : '') + '<span class="dt">' + esc(x.t) + '</span><b>' + esc(x.b) + '</b>' + (x.s ? '<small>' + (x.ty === 'vao' ? cdFmt(x.s) : esc(x.s)) + '</small>' : '') + (can ? '<span class="go">' + ni('doc', 14) + 'Xem văn bản</span></button>' : '') + '</li>'; }).join('') + '</ol></section><p class="nvx-note">Các mốc có nút "Xem văn bản" mở được hợp đồng hoặc bản scan đã lưu.</p>';
  }
  if (S === 'pin' && st.me.mk) return '<section class="nvx-card"><p class="nvx-note" style="margin:0 0 6px">Tài khoản có quyền quản trị đăng nhập bằng mật khẩu. Mật khẩu dùng chung cho app này và trang quản trị.</p>' +
    '<label class="lbl" for="pn-cu">Mật khẩu hiện tại</label>' + pwField('<input id="pn-cu" type="password" autocomplete="current-password">') + '<label class="lbl" for="pn-moi">Mật khẩu mới (từ 8 ký tự, có chữ và số)</label>' + pwField('<input id="pn-moi" type="password" autocomplete="new-password">') + '<label class="lbl" for="pn-lai">Nhập lại mật khẩu mới</label>' + pwField('<input id="pn-lai" type="password" autocomplete="new-password">') +
    '<button class="btn pri full" id="pn-go" data-mk="1" style="margin-top:12px">Đổi mật khẩu</button><div id="pn-res"></div></section>';
  if (S === 'pin') return '<section class="nvx-card">' + (DEMO ? '<div class="msg inf" style="margin:0 0 10px">Bản thử dùng chung mã PIN 123456 nên không đổi được. Khi triển khai riêng cho công ty, nhân viên tự đổi ở đây.</div>' : '') +
    '<label class="lbl" for="pn-cu">Mã PIN hiện tại</label>' + pwField('<input id="pn-cu" type="password" inputmode="numeric" autocomplete="current-password" maxlength="8">') + '<label class="lbl" for="pn-moi">Mã PIN mới (4–8 chữ số)</label>' + pwField('<input id="pn-moi" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8">') + '<label class="lbl" for="pn-lai">Nhập lại mã PIN mới</label>' + pwField('<input id="pn-lai" type="password" inputmode="numeric" autocomplete="new-password" maxlength="8">') +
    '<button class="btn pri full" id="pn-go" style="margin-top:12px"' + (DEMO ? ' disabled' : '') + '>Đổi mã PIN</button><div id="pn-res"></div></section>';
  return h;
}
function phYears(P) { var o = {}; (P || []).forEach(function (p) { o[+p.ym.slice(0, 4)] = 1; }); return Object.keys(o).map(Number).sort(function (a, b) { return b - a; }); }
function yearChart(st, y) {
  y = y || vp(st.now).y; var P = {}, vals = [], YS = phYears(st.phieu); (st.phieu || []).forEach(function (p) { if (+p.ym.slice(0, 4) === y) P[+p.ym.slice(5)] = p.du_lieu || {}; });
  for (var m = 1; m <= 12; m++) vals.push(P[m] ? +P[m].tl || 0 : null); var have = vals.filter(function (v) { return v != null; }), mx = Math.max.apply(null, have.concat([1])), tot = have.reduce(function (a, b) { return a + b; }, 0), avg = have.length ? tot / have.length : 0;
  return (YS.length > 1 ? '<div class="chips ph-ys">' + YS.map(function (x) { return '<button class="chip' + (x === y ? ' on' : '') + '" data-ycy="' + x + '">Năm ' + x + '</button>'; }).join('') + '</div>' : '') +
    '<div class="nvx-yr">' + vals.map(function (v, i) { var ym = y + '-' + (i < 9 ? '0' : '') + (i + 1); return v == null ? '<div class="b na"><em></em><i style="height:3%"></i><span>T' + (i + 1) + '</span></div>' : '<button type="button" class="b" data-ycm="' + ym + '" aria-label="Xem phiếu lương tháng ' + (i + 1) + '/' + y + '"><em>' + num(v / 1e6, 1) + '</em><i style="height:' + Math.max(5, Math.round(v / mx * 100)) + '%"></i><span>T' + (i + 1) + '</span></button>'; }).join('') + '</div><p class="nvx-note" style="margin:6px 0 12px;text-align:center">Triệu đồng · chạm vào cột để xem phiếu lương tháng đó</p>' +
    '<dl class="kv2 nvx-dd"><dt>Số tháng có phiếu</dt><dd>' + have.length + '</dd><dt>Tổng thực lĩnh</dt><dd>' + money(tot) + ' đ</dd><dt>Bình quân / tháng</dt><dd>' + money(Math.round(avg)) + ' đ</dd>' + (have.length ? '<dt>Cao nhất</dt><dd>' + money(Math.max.apply(null, have)) + ' đ</dd><dt>Thấp nhất</dt><dd>' + money(Math.min.apply(null, have)) + ' đ</dd>' : '') + '</dl>';
}
function fileRow(f) { var u = '/api/kho-file?id=' + encodeURIComponent(f.id); return '<span class="nvx-fr" title="' + esc(f.ten) + '">' + ni('file', 15) + '<span class="nm">' + (f.kho === 'hd' ? 'Bản scan đã ký' : 'Bản scan') + '</span><a class="fb" href="' + u + '" target="_blank" rel="noopener">Xem</a><a class="fb" href="' + u + '&dl=1" download>Tải</a></span>'; }
/* ===== 13/11/2026 14:55: Bộ phận của tôi – dành cho người có quyền duyệt đơn (quản lý trực tiếp, trưởng bộ phận, Giám đốc hoặc người được chỉ định ở Phân quyền) ===== */
var BP = null, BP_LOADING = false;
function bpLoad(st, ym, donYm) {
  if (ym !== undefined) NVT.bpYm = ym;
  if (donYm !== undefined) NVT.bpDonYm = donYm;
  var qs = [];
  if (NVT.bpYm) qs.push('ym=' + encodeURIComponent(NVT.bpYm));
  if (NVT.bpDonYm && NVT.bpDonYm !== '30d') qs.push('don_ym=' + encodeURIComponent(NVT.bpDonYm));
  BP_LOADING = true;
  api('/api/bo-phan' + (qs.length ? '?' + qs.join('&') : '')).then(function (j) {
    BP_LOADING = false;
    var box = $('#bp');
    if (!j || !j.ok) {
      if (box) box.innerHTML = '<section class="nvx-card nvx-empty">' + esc((j && j.loi) || 'Không tải được dữ liệu bộ phận.') + '</section>';
      return;
    }
    BP = j;
    if (box) bpRender(st);
    else if (NVT.tab === 'don') { var y = scrY(); nvView(st); scrTop(y); }
  }, function () { BP_LOADING = false; });
}
function donSubKind(d) {
  if (!d) return 'nghi';
  if (d.kind === 'bs' || d.bs) return 'bs';
  if (d.kind === 'gt' || d.gt) return 'gt';
  if (d.kind === 'xm' || d.xm) return 'xm';
  if (d.kind === 'dk' || d.dk) return d.kieu === 'lt' ? 'lt' : d.kieu === 'dc' ? 'dc' : (d.kieu === 'tu' || d.kieu === 'ms') ? 'dx' : 'lt';
  return 'nghi';
}
function donWaitCard(st, d, opts) {
  opts = opts || {};
  var hl = opts.hl ? ' bp-hl' : '', ck = opts.ck ? '<input type="checkbox" class="du-ck" data-so="' + esc(d.so) + '" style="margin-right:6px" aria-label="Chọn đơn ' + esc(d.so) + '">' : '';
  var dyAttr = opts.bp ? 'data-bdy' : 'data-dy', dnAttr = opts.bp ? 'data-bdn' : 'data-dn', hcAttr = opts.bp ? 'data-bdhc' : 'data-dhc', fId = (opts.bp ? 'bdf-' : 'dyf-') + esc(d.so);
  var body = '';
  if (d.bs) {
    body = '<dl class="kv2"><dt>Loại</dt><dd>Báo sai công</dd><dt>Ngày</dt><dd>' + THU[isoDow(d.ngay)] + ', ' + vnD(d.ngay) + '</dd><dt>Nội dung</dt><dd>' + esc(d.ly_do || d.noi_dung || '') + '</dd></dl>';
  } else if (d.dk) {
    body = '<dl class="kv2"><dt>Loại đơn</dt><dd>' + esc(d.loai) + '</dd><dt>Ngày</dt><dd>' + THU[isoDow(d.ngay)] + ', ' + vnD(d.ngay) + '</dd>' +
      (d.kieu === 'tu' ? '<dt>Số tiền</dt><dd><b>' + tuMoney(d.gio) + '</b><small class="sub">trừ vào lương tháng ' + esc(String(d.tu || '').slice(5, 7) + '/' + String(d.tu || '').slice(0, 4)) + '</small></dd>'
        : d.kieu === 'ms' ? '<dt>Cần mua</dt><dd><b>' + esc(d.ca_moi) + '</b>' + (d.den ? ' × ' + esc(d.den) : '') + (+d.gio ? '<small class="sub">dự kiến ' + tuMoney(d.gio) + '</small>' : '') + '</dd>'
        : d.kieu === 'lt' ? '<dt>Làm thêm</dt><dd>' + esc(d.tu) + ' – ' + esc(d.den) + '<small class="sub">' + num(d.gio) + ' giờ</small></dd>'
        : '<dt>Đổi ca</dt><dd>' + esc(d.ca_cu || '–') + ' → ' + esc(d.ca_moi) + (d.ten_doi ? '<small class="sub">đổi với ' + esc(d.ten_doi) + ' (đã đồng ý)</small>' : '') + '</dd>') +
      (d.ly_do ? '<dt>' + (d.kieu === 'lt' ? 'Công việc' : d.kieu === 'ms' ? 'Mục đích' : 'Lý do') + '</dt><dd>' + esc(d.ly_do) + '</dd>' : '') + '</dl>';
  } else if (d.gt) {
    body = '<dl class="kv2"><dt>Loại đơn</dt><dd>Giải trình quên chấm</dd><dt>Ngày</dt><dd>' + THU[isoDow(d.ngay)] + ', ' + vnD(d.ngay) + '</dd><dt>Giờ bổ sung</dt><dd>' + [d.vao ? 'vào ' + esc(d.vao) : '', d.ra ? 'ra ' + esc(d.ra) : ''].filter(Boolean).join(' · ') + '</dd>' + (d.ly_do ? '<dt>Lý do</dt><dd>' + esc(d.ly_do) + '</dd>' : '') + '<dt>Ảnh</dt><dd>' + (+d.anh ? gtImgsS(d) : '<span class="muted" style="font-weight:500">Không kèm ảnh</span>') + '</dd></dl>';
  } else if (d.xm) {
    body = '<dl class="kv2"><dt>Loại đơn</dt><dd>' + esc(d.loai) + '</dd><dt>Ngày</dt><dd>' + THU[isoDow(d.ngay)] + ', ' + vnD(d.ngay) + '</dd><dt>' + (d.kieu === 'muon' ? 'Dự kiến đến' : 'Dự kiến về') + '</dt><dd>' + esc(d.gio) + (d.phut ? '<small class="sub">' + (d.kieu === 'muon' ? 'muộn ' : 'sớm ') + d.phut + ' phút</small>' : '') + '</dd>' + (d.ly_do ? '<dt>Lý do</dt><dd>' + esc(d.ly_do) + '</dd>' : '') + '</dl>';
  } else {
    var ccWaitTxt = String(d.ban_giao || '').split(',').map(function (p) { var a = p.trim().split('|'); return (a[1] || a[0] || '').trim(); }).filter(Boolean).join(', ');
    body = '<dl class="kv2"><dt>Loại đơn</dt><dd>' + esc(d.loai) + '</dd><dt>Thời gian</dt><dd><span class="nw">' + vnD(d.tu) + '</span>' + (d.den !== d.tu ? ' – <span class="nw">' + vnD(d.den) + '</span>' : '') + (d.buoi ? '<small class="sub">Nửa ngày – buổi ' + (d.buoi === 'S' ? 'sáng' : 'chiều') + '</small>' : d.so_ngay ? '<small class="sub">' + num(d.so_ngay) + ' ngày</small>' : '') + '</dd>' + (d.ke_hoach ? '<dt>Kế hoạch CV</dt><dd>' + esc(d.ke_hoach) + '</dd>' : '') + (d.ly_do ? '<dt>Lý do</dt><dd>' + esc(d.ly_do) + '</dd>' : '') + '<dt>Tiếp nhận TT</dt><dd>' + (ccWaitTxt ? esc(ccWaitTxt) : '<span class="muted" style="font-weight:500">Không chọn</span>') + '</dd></dl>';
  }
  var qpHtml = dqpHtml(d);
  return '<section class="nvx-card nvx-duyet' + hl + '" data-bpma="' + esc(d.ma) + '"><div class="nvx-row"><span class="who">' + ck + avHtml('', d.ten, 'sm') + '<span><b>' + esc(d.ten || d.ma) + '</b><small>' + esc(String(d.pb || '').split(' · ').pop()) + (d.tao ? ' · gửi ' + fDate(d.tao).slice(0, 5) : '') + '</small></span></span><span class="pill no">Chờ duyệt</span></div>' +
    '<div class="duyet-bd' + (qpHtml ? ' has-side' : '') + '">' + body + (qpHtml ? '<div class="duyet-qp">' + qpHtml + '</div>' : '') + '</div>' +
    ((d.cung || []).length ? '<p class="bp-cung">Cùng có quyền duyệt: <b>' + esc(d.cung.join(', ')) + '</b>. Ai duyệt trước thì đơn được xử lý.</p>' : '') +
    '<div class="duyet-ft">' + (d.bs ? '' : anLink(d.so, 1)) + '<div class="nvx-2 duyet-acts"><button class="btn pri" ' + dyAttr + '="' + esc(d.so) + '">Duyệt</button>' + (d.bs ? '<button class="btn" ' + hcAttr + '="' + esc(d.so) + '">Chuyển HCNS</button>' : '') + '<button class="btn" ' + dnAttr + '="' + esc(d.so) + '">Từ chối</button></div></div><div class="dy-f" id="' + fId + '"></div></section>';
}
function mgrDonBoxHtml(st, mode) {
  var choAll = (mode === 'bp' && BP && BP.don_cho) ? BP.don_cho : (st.duyet || []);
  var xongAll = (BP && BP.don_xong) ? BP.don_xong : [];
  var loadingHist = !BP && st.bp && st.bp.n > 0;
  var fSt = NVT.mgrSt || (choAll.length ? 'Chờ duyệt' : 'all');
  if (!choAll.length && NVT.mgrSt === undefined) fSt = 'all';
  var fKind = NVT.mgrKind || 'all', fNv = NVT.mgrNv || '';
  var curDYm = NVT.bpDonYm || (BP && BP.don_ym) || '30d';
  var donYms = (BP && BP.don_yms) || [];
  var kindOpts = [['all', 'Mọi loại đơn'], ['nghi', 'Nghỉ phép'], ['xm', 'Đi muộn / Về sớm'], ['gt', 'Giải trình'], ['bs', 'Báo sai công'], ['lt', 'Làm thêm'], ['dc', 'Đổi ca'], ['dx', 'Tạm ứng / Mua sắm']];
  var seenNv = {}, nvOpts = [];
  choAll.concat(xongAll).concat((BP && BP.ds) || []).forEach(function (x) {
    if (x && x.ma && !seenNv[x.ma]) { seenNv[x.ma] = 1; nvOpts.push([x.ma, x.ten || x.ma]); }
  });
  nvOpts.sort(function (a, b) { return a[1].localeCompare(b[1], 'vi'); });

  var matchItem = function (d) {
    if (fKind !== 'all' && donSubKind(d) !== fKind) return false;
    if (fNv && d.ma !== fNv) return false;
    if (curDYm !== '30d' && /^\d{4}-\d{2}$/.test(curDYm)) {
      var refD = String(d.ngay || d.tu || '');
      if (refD && d.trang_thai === 'Chờ duyệt' && refD.slice(0, 7) !== curDYm) return false;
    }
    return true;
  };
  var choF = (fSt === 'all' || fSt === 'Chờ duyệt') ? choAll.filter(matchItem) : [];
  if (mode === 'bp' && NVT.bpf) choF = choF.slice().sort(function (a, b) { return (b.ma === NVT.bpf ? 1 : 0) - (a.ma === NVT.bpf ? 1 : 0); });
  var xongF = (fSt === 'all' || fSt === 'Đã duyệt' || fSt === 'Từ chối')
    ? xongAll.filter(function (d) { return (fSt === 'all' || d.trang_thai === fSt || (fSt === 'Đã duyệt' && d.trang_thai === 'Chuyển HCNS')) && matchItem(d); })
    : [];

  var stTabs = [['Chờ duyệt', 'Chờ duyệt', choAll.length], ['Đã duyệt', 'Đã duyệt', 0], ['Từ chối', 'Từ chối', 0], ['all', 'Tất cả', 0]];
  var h = '<div id="bpmsg" hidden></div>';
  h += '<section class="nvx-card" style="padding:12px">' +
    '<div class="don-st-seg" role="tablist" aria-label="Lọc trạng thái đơn nhân viên">' + stTabs.map(function (t) { return '<button type="button" role="tab" aria-selected="' + (fSt === t[0]) + '" class="' + (fSt === t[0] ? 'on' : '') + '" data-mgrst="' + t[0] + '">' + esc(t[1]) + (t[2] ? '<em>' + t[2] + '</em>' : '') + '</button>'; }).join('') + '</div>' +
    '<div class="mgr-fil-grid">' +
      '<select id="mgr-kind" aria-label="Lọc theo hình thức đơn">' + kindOpts.map(function (k) { return '<option value="' + k[0] + '"' + (fKind === k[0] ? ' selected' : '') + '>' + esc(k[1]) + '</option>'; }).join('') + '</select>' +
      '<select id="mgr-ym" aria-label="Lọc theo thời gian"><option value="30d"' + (curDYm === '30d' ? ' selected' : '') + '>30 ngày qua</option>' + donYms.map(function (m) { return '<option value="' + esc(m) + '"' + (curDYm === m ? ' selected' : '') + '>Tháng ' + (+m.slice(5)) + '/' + m.slice(0, 4) + '</option>'; }).join('') + '</select>' +
      (nvOpts.length > 1 ? '<select id="mgr-nv" class="mgr-nv-sel" aria-label="Lọc theo nhân viên"><option value="">Mọi nhân viên (' + nvOpts.length + ')</option>' + nvOpts.map(function (n) { return '<option value="' + esc(n[0]) + '"' + (fNv === n[0] ? ' selected' : '') + '>' + esc(n[1]) + '</option>'; }).join('') + '</select>' : '') +
    '</div></section>';

  if (fSt === 'all' || fSt === 'Chờ duyệt') {
    var secTitle = fSt === 'Chờ duyệt' ? 'Cần xử lý (' + choF.length + ')' : 'Đơn chờ duyệt (' + choF.length + ')';
    h += '<div class="mgr-sec-row"><div class="nvx-sec">' + secTitle + '</div>' +
      (choF.length ? '<label class="mgr-all-ck"><input type="checkbox" id="du-all"> <span>Chọn tất cả</span></label>' : '') + '</div>';
    if (choF.length) {
      h += '<section class="du-bulk-bar" id="du-bulk" hidden><div class="du-bulk-top">' +
        '<span class="du-bulk-cnt" id="du-bulk-cnt">Đã chọn 0 đơn</span>' +
        '<div class="row" style="gap:6px"><button type="button" class="btn sm pri" id="du-ok-all" disabled>Duyệt</button><button type="button" class="btn sm" id="du-no-all" disabled>Từ chối</button></div>' +
      '</div><div id="du-bulk-re" style="margin-top:8px" hidden></div></section>';
      h += choF.map(function (d) { return donWaitCard(st, d, { bp: mode === 'bp', ck: true, hl: mode === 'bp' && NVT.bpf === d.ma }); }).join('');
    } else {
      h += '<section class="nvx-card nvx-empty">Không có đơn chờ duyệt phù hợp bộ lọc.</section>';
    }
  }
  if (fSt === 'all' || fSt === 'Đã duyệt' || fSt === 'Từ chối') {
    h += '<div class="nvx-sec">' + (curDYm === '30d' ? 'Đã xử lý trong 30 ngày' : 'Đã xử lý tháng ' + (+curDYm.slice(5)) + '/' + curDYm.slice(0, 4)) + ' (' + xongF.length + ')</div>';
    if (loadingHist) h += '<section class="nvx-card nvx-empty">Đang tải lịch sử xử lý…</section>';
    else h += xongF.length ? '<section class="nvx-card nvx-list">' + xongF.map(bpXongItem).join('') + '</section>' : '<section class="nvx-card nvx-empty">Không có đơn đã xử lý phù hợp bộ lọc.</section>';
  }
  return h;
}
function bindMgrDonBox(root, st, mode) {
  if (!root) return;
  var reRender = function () {
    if (mode === 'bp') bpRender(st);
    else { var y = scrY(); nvView(st); scrTop(y); }
  };
  root.querySelectorAll('[data-mgrst]').forEach(function (b) { b.onclick = function () { NVT.mgrSt = b.getAttribute('data-mgrst'); reRender(); }; });
  var kEl = root.querySelector('#mgr-kind'); if (kEl) kEl.onchange = function () { NVT.mgrKind = this.value; reRender(); };
  var nEl = root.querySelector('#mgr-nv'); if (nEl) nEl.onchange = function () { NVT.mgrNv = this.value; reRender(); };
  var yEl = root.querySelector('#mgr-ym'); if (yEl) yEl.onchange = function () { bpLoad(st, undefined, this.value); };
  var bulk = root.querySelector('#du-bulk');
  if (bulk) {
    var cks = [].slice.call(root.querySelectorAll('.du-ck')), allCk = root.querySelector('#du-all'), okAll = root.querySelector('#du-ok-all'), noAll = root.querySelector('#du-no-all'), reBox = root.querySelector('#du-bulk-re'), cntEl = root.querySelector('#du-bulk-cnt');
    var getSel = function () { return cks.filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-so'); }); };
    var syncBulk = function () {
      var n = getSel().length;
      if (allCk) { allCk.checked = n > 0 && n === cks.length; allCk.indeterminate = n > 0 && n < cks.length; }
      bulk.hidden = !n;
      if (cntEl) cntEl.textContent = 'Đã chọn ' + n + ' đơn';
      okAll.disabled = !n; noAll.disabled = !n;
      okAll.textContent = n ? 'Duyệt (' + n + ')' : 'Duyệt';
      noAll.textContent = n ? 'Từ chối (' + n + ')' : 'Từ chối';
      if (!n && reBox) reBox.hidden = true;
    };
    cks.forEach(function (c) { c.onchange = syncBulk; });
    if (allCk) allCk.onchange = function () { cks.forEach(function (c) { c.checked = allCk.checked; }); syncBulk(); };
    okAll.onclick = function () {
      var sos = getSel(); if (!sos.length) return;
      if (!confirmBox('Xác nhận duyệt ' + sos.length + ' đơn đã chọn?')) return;
      okAll.disabled = true; noAll.disabled = true; okAll.textContent = 'Đang duyệt…';
      api('/api/duyet-hang-loat', { sos: sos, dong_y: true }).then(function (j) {
        if (j.ok) { BP = null; boot('<div class="msg ok">Đã duyệt ' + j.done + ' đơn' + (j.skip ? ' (' + j.skip + ' đơn đã được xử lý trước đó)' : '') + '. Nhân viên thấy kết quả ngay trên app.</div>'); }
        else { syncBulk(); var m = root.querySelector('#bpmsg') || $('#gmsg'); if (m) { m.hidden = false; m.innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; } }
      });
    };
    noAll.onclick = function () {
      var sos = getSel(); if (!sos.length) return;
      reBox.hidden = false;
      reBox.innerHTML = '<label class="lbl" for="du-bulk-ly">Lý do từ chối chung cho ' + sos.length + ' đơn</label><textarea id="du-bulk-ly" rows="2" maxlength="300" placeholder="Nhập lý do từ chối…"></textarea><div class="row" style="gap:8px;margin-top:8px"><button type="button" class="btn pri" id="du-no-go">Gửi từ chối (' + sos.length + ')</button><button type="button" class="btn" id="du-no-x">Hủy</button></div>';
      var ta = root.querySelector('#du-bulk-ly'); ta.focus();
      root.querySelector('#du-no-x').onclick = function () { reBox.hidden = true; };
      root.querySelector('#du-no-go').onclick = function () {
        var ly = ta.value.trim(); if (!ly) { ta.focus(); return; }
        this.disabled = true; this.textContent = 'Đang gửi…';
        api('/api/duyet-hang-loat', { sos: getSel(), dong_y: false, ly_do: ly }).then(function (j) {
          if (j.ok) { BP = null; boot('<div class="msg ok">Đã từ chối ' + j.done + ' đơn' + (j.skip ? ' (' + j.skip + ' đơn đã được xử lý trước đó)' : '') + '.</div>'); }
          else { syncBulk(); var m = root.querySelector('#bpmsg') || $('#gmsg'); if (m) { m.hidden = false; m.innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; } }
        });
      };
    };
  }
}
// 13/11/2026 16:14 anh: bấm vào ô ngày trong lịch công của bộ phận → chi tiết chấm công ngày đó (hiện ngay dưới lịch)
function bpDay(st, r, K, LE, iso) { // 13/11 16:22 anh: chi tiết ngày hiện trong popup (bảng trượt lên như tab Công), không chèn dưới lịch
  var dd = iso.slice(8), k = (r.ngay || {})[dd] || '', ct = (r.ct || {})[dd], m = K[String(k).toUpperCase()], t = kType(K, k, null), rows = [['Nhân viên', '<span class="nw">' + esc(r.ten) + '</span>']];
  rows.push(['Ký hiệu', k ? '<span class="nvx-kc k-' + t + '">' + esc(k) + '</span> ' + esc(m ? m[1] : KT_TXT[t] || '') : LE[iso] ? 'Nghỉ lễ – ' + esc(LE[iso]) : '<span class="muted">Chưa có</span>']);
  if (ct) { rows.push(['Giờ vào', esc(ct[0] || '–')], ['Giờ ra', esc(ct[1] || '–')], ['Đi muộn', ct[2] ? '<b class="bad">' + ct[2] + ' phút</b>' : 'Không'], ['Về sớm', ct[3] ? '<b class="bad">' + ct[3] + ' phút</b>' : 'Không']); if (ct[4] != null) rows.push(['Giờ công', num(ct[4], 2) + ' giờ']); rows.push(['Tăng ca', ct[5] ? num(ct[5], 2) + ' giờ' : 'Không']); }
  else if (iso === BP.hom_nay) { var x = (BP.ds || []).filter(function (z) { return z.ma === r.ma; })[0] || {}; rows.push(['Giờ vào', esc(x.vao || '–')], ['Giờ ra', esc(x.ra || '–')]); if (x.nghi) rows.push(['Nghỉ', esc(x.nghi)]); }
  else rows.push(['Chấm công', k ? 'Bảng công chưa có giờ vào, giờ ra của ngày này' : 'Chưa có dữ liệu chấm công']);
  return { title: THU[isoDow(iso)] + ', ' + vnD(iso), body: '<dl class="kv2 nvx-dd">' + rows.map(function (z) { return '<dt>' + z[0] + '</dt><dd>' + z[1] + '</dd>'; }).join('') + '</dl>' };
}
function bpSheet(title, body) { var sh = $('#sheet'); if (!sh) return; $('#sh-t').textContent = title; $('#sh-b').innerHTML = body; sh.classList.remove('full'); sh.hidden = false; requestAnimationFrame(function () { sh.classList.add('on'); }); var f = sh.querySelector('[data-close].nvx-ib'); if (f) f.focus(); }
/* 10/12/2026 (1.0.11 – anh Tuấn): TRƯỞNG BỘ PHẬN XẾP CA TRÊN ĐIỆN THOẠI (Bộ phận của tôi → Xếp ca).
   Lấy / ghi lịch xếp ca của công ty trên máy chủ (/api/xep-ca) – cùng dữ liệu với Xếp ca làm ở phần mềm; mỗi lần chọn là lưu ngay 1 ô.
   Kỳ đã khóa chỉ xem (nhân sự sửa). Nhân sự khóa lịch và thông báo tới nhân viên như cũ. */
var XC = { tu: '', j: null };
function xcMon(iso) { var d = new Date(iso + 'T00:00:00Z'), w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); return d.toISOString().slice(0, 10); }
function xcAdd(iso, n) { var d = new Date(iso + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
function xcLoadW(st) { if (!XC.tu) XC.tu = xcMon(BP.hom_nay || new Date().toISOString().slice(0, 10)); api('/api/xep-ca?tu=' + XC.tu).then(function (j) { XC.j = j; xcDraw(st); }); }
function xcInfo(j, code) { if (!code) return null; var k = (j.kh || []).filter(function (x) { return x.k === code; })[0]; if (k) return { t: code === 'N' ? 'Nghỉ' : k.k, mau: k.mau, gio: 0, full: k.t }; var ps = String(code).split('+').map(function (id) { return (j.ca || []).filter(function (c) { return c.id === id; })[0]; }).filter(Boolean); if (!ps.length) return { t: code, mau: '#64748b', gio: 0, full: code }; return { t: code, mau: ps[0].mau, gio: ps.reduce(function (t, c) { return t + (+c.gio || 0); }, 0), full: ps.map(function (c) { return c.id + ' ' + (c.ten || '') + ' ' + c.vao + '–' + c.ra; }).join(' + ') }; }
function xcDraw(st) {
  var box = $('#bpxc'), j = XC.j; if (!box || !j) return;
  if (!j.ok) { box.innerHTML = '<section class="nvx-card nvx-empty">' + esc(j.loi || 'Chưa tải được lịch.') + '</section>'; return; }
  if (!j.xc) { box.innerHTML = '<section class="nvx-card nvx-empty">' + esc(j.ly || 'Bạn chưa được xếp ca cho bộ phận.') + '</section>'; return; }
  var days = []; for (var i = 0; i < 7; i++) days.push(xcAdd(XC.tu, i)); var KH = {}, td = j.hom_nay; (j.khoa || []).forEach(function (d) { KH[d] = 1; });
  var DN = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'], pb = '', allLk = days.every(function (d) { return KH[d]; });
  if (allLk && !XC.auto) { XC.auto = 1; XC.tu = xcAdd(XC.tu, 7); xcLoadW(st); return; } XC.auto = 1; // lần mở đầu: tuần này đã khóa thì chuyển sang tuần sau
  var h = '<div class="xc-nav"><button type="button" class="btn" data-xcw="-7" aria-label="Tuần trước">‹</button><b>' + vnD(days[0]).slice(0, 5) + ' – ' + vnD(days[6]).slice(0, 5) + '/' + days[6].slice(0, 4) + '</b><button type="button" class="btn" data-xcw="7" aria-label="Tuần sau">›</button></div>' +
    (allLk ? '<p class="nvx-note xc-lk">🔒 Tuần này nhân sự đã khóa lịch – chỉ xem. Cần đổi, báo phòng nhân sự.</p>' : '<div class="xc-tools"><button type="button" class="btn" id="xcCopy">Chép lịch tuần trước</button><span class="small muted">Bấm vào ô để chọn ca. Lưu ngay khi chọn.</span></div>') +
    '<div id="xcmsg"></div><section class="nvx-card xc-card"><div class="xc-wrap"><table class="xc"><colgroup><col class="n">' + days.map(function () { return '<col>'; }).join('') + '</colgroup><thead><tr><th class="xc-nm">Nhân viên</th>' + days.map(function (d, i) { return '<th class="' + (d === td ? 'td' : '') + (i > 4 ? ' we' : '') + '">' + DN[i] + '<small>' + (+d.slice(8)) + '</small>' + (KH[d] ? '<i>🔒</i>' : '') + '</th>'; }).join('') + '</tr></thead><tbody>' +
    j.ds.map(function (p) { var M = j.d[p.ma] || {}, gio = 0, hd = p.pb !== pb ? '<tr class="xc-pb"><td colspan="8">' + esc(String(p.pb || '').split(' · ').pop()) + '</td></tr>' : ''; pb = p.pb;
      var cells = days.map(function (d) { var c = M[d] || '', I = xcInfo(j, c); if (I) gio += I.gio; return '<td><button type="button" class="xc-c' + (KH[d] ? ' lk' : '') + (c ? '' : ' em') + '" data-xcc="' + esc(p.ma + '|' + d) + '"' + (I ? ' style="--c:' + esc(I.mau) + '"' : '') + ' aria-label="' + esc(p.ten + ' ' + vnD(d) + ': ' + (I ? I.full : 'chưa xếp')) + '"' + (KH[d] ? ' disabled' : '') + '>' + (I ? esc(I.t) : '–') + '</button></td>'; }).join('');
      return hd + '<tr><td class="xc-nm"><b title="' + esc(p.ten) + '">' + esc(String(p.ten || '').trim().split(/\s+/).slice(-2).join(' ')) + '</b><small class="' + (gio > 48 ? 'bad-t' : '') + '">' + (Math.round(gio * 10) / 10).toString().replace('.', ',') + ' giờ' + (gio > 48 ? ' · quá 48' : '') + '</small></td>' + cells + '</tr>'; }).join('') +
    '</tbody></table></div></section><p class="small muted" style="margin:0 4px">Số giờ là tổng giờ các ca trong tuần (quá 48 giờ/tuần tô đỏ – Điều 105 BLLĐ). Xếp xong báo phòng nhân sự khóa lịch và thông báo tới nhân viên.</p>';
  box.innerHTML = h;
  box.querySelectorAll('[data-xcw]').forEach(function (b) { b.onclick = function () { XC.tu = xcAdd(XC.tu, +b.getAttribute('data-xcw')); box.innerHTML = '<section class="nvx-card nvx-empty">Đang tải…</section>'; xcLoadW(st); }; });
  box.querySelectorAll('[data-xcc]').forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-xcc').split('|'); xcPick(st, v[0], v[1]); }; });
  var cp = $('#xcCopy'); if (cp) cp.onclick = function () { var items = []; j.ds.forEach(function (p) { var M = j.d[p.ma] || {}; days.forEach(function (d) { if (KH[d]) return; var src = M[xcAdd(d, -7)] || '', cur = M[d] || ''; if (src && src !== cur) /* ô tuần trước trống thì giữ ô tuần này */ items.push({ id: p.ma, iso: d, nw: src }); }); }); if (!items.length) { xcMsg('Lịch tuần này đã giống tuần trước.', 'inf'); return; } if (!confirmBox('Chép lịch tuần trước sang tuần ' + vnD(days[0]).slice(0, 5) + ' – ' + vnD(days[6]).slice(0, 5) + '? Chép ' + items.length + ' ô (ô tuần trước trống thì giữ nguyên).')) return; xcSend(st, items); };
}
function xcMsg(t, cls) { var m = $('#xcmsg'); if (m) m.innerHTML = '<div class="msg ' + (cls || 'ok') + '">' + esc(t) + '</div>'; }
function xcPick(st, ma, iso) {
  var j = XC.j, p = j.ds.filter(function (x) { return x.ma === ma; })[0] || { ten: ma }, cur = (j.d[ma] || {})[iso] || '';
  var opt = function (code, t, sub, mau) { return '<button type="button" class="xc-o' + (code === cur ? ' on' : '') + '" data-xco="' + esc(code) + '" style="--c:' + esc(mau || '#64748b') + '"><b>' + esc(t) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</button>'; };
  var body = '<div class="xc-os">' + (j.ca || []).filter(function (c) { return !(Array.isArray(c.dow) && c.dow.length && c.dow.indexOf(isoDow(iso)) < 0); }).map(function (c) { return opt(c.id, c.id + ' · ' + (c.ten || ''), c.vao + '–' + c.ra + (c.gio ? ' · ' + String(c.gio).replace('.', ',') + ' giờ' : ''), c.mau); }).join('') + '</div><div class="xc-os sm">' + (j.kh || []).map(function (k) { return opt(k.k, k.k === 'N' ? 'Nghỉ' : k.k, k.t, k.mau); }).join('') + opt('', 'Bỏ trống', 'chưa xếp', '#94a3b8') + '</div><p class="nvx-note" style="margin-top:10px">Nghỉ phép, nghỉ không lương nên có đơn đã duyệt.</p>';
  bpSheet(givenOf(p.ten) + ' · ' + THU[isoDow(iso)] + ' ' + vnD(iso).slice(0, 5), body);
  document.querySelectorAll('#sheet [data-xco]').forEach(function (b) { b.onclick = function () { var nw = b.getAttribute('data-xco'); var sh = $('#sheet'); if (sh) { sh.classList.remove('on'); setTimeout(function () { sh.hidden = true; }, 180); } if (nw === cur) return; xcSend(st, [{ id: ma, iso: iso, nw: nw }]); }; });
}
function xcSend(st, items) {
  var j = XC.j, old = {}; items.forEach(function (x) { var M = j.d[x.id] = j.d[x.id] || {}; old[x.id + '|' + x.iso] = M[x.iso] || ''; if (x.nw) M[x.iso] = x.nw; else delete M[x.iso]; }); xcDraw(st); xcMsg('Đang lưu…', 'inf');
  api('/api/xep-ca', { items: items }).then(function (r) {
    if (!r.ok) { items.forEach(function (x) { var o = old[x.id + '|' + x.iso]; if (o) j.d[x.id][x.iso] = o; else delete j.d[x.id][x.iso]; }); xcDraw(st); xcMsg(r.loi || 'Chưa lưu được.', 'err'); return; }
    xcDraw(st); xcMsg(r.bo ? 'Đã lưu ' + r.n + ' ô, bỏ qua ' + r.bo + ' ô – ' + (r.ly || '') : 'Đã lưu ' + r.n + ' ô.', r.bo ? 'inf' : 'ok');
  });
}
function bpRender(st) {
  var box = $('#bp'); if (!box || !BP) return; var D = BP.ds || [], v = NVT.bpv || 'nay', cho = BP.don_cho || [], xong = BP.don_xong || [];
  if (!D.length) { box.innerHTML = '<section class="nvx-card nvx-empty">Hiện bạn chưa được giao duyệt đơn cho ai.</section>'; return; }
  var tsList = D.filter(function (x) { return x.ts; }), activeList = D.filter(function (x) { return !x.ts; });
  var di = activeList.filter(function (x) { return x.vao && !x.nghi; }), ng = activeList.filter(function (x) { return x.nghi; }), chua = activeList.filter(function (x) { return !x.vao && !x.nghi && !x.off && !x.fut; });
  var h = '<section class="nvx-card"><div class="bp-st"><div><b>' + activeList.length + '</b><span>Người</span></div><div class="ok"><b>' + di.length + '</b><span>Đã vào ca</span></div><div class="inf"><b>' + ng.length + '</b><span>Đang nghỉ</span></div><div class="no"><b>' + chua.length + '</b><span>Chưa chấm</span></div></div></section>' +
    '<div class="chips nvx-months bp-tabs">' + [['nay', 'Hôm nay'], ['don', 'Đơn từ' + (cho.length ? ' (' + cho.length + ')' : '')], ['cong', 'Bảng công'], ['cc', 'Chuyên cần']].concat(BP.xc ? [['ca', 'Xếp ca']] : []).map(function (t) { return '<button class="chip' + (v === t[0] ? ' on' : '') + '" data-bpv="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>';
  if (v === 'nay') {
    var pb = '';
    var renderPerson = function (x, pill) {
      return '<' + (x.cho ? 'button type="button" class="it bp-p bp-tap" data-bpcho="' + esc(x.ma) + '" aria-label="Xem đơn chờ duyệt của ' + esc(x.ten) + '"' : 'div class="it bp-p"') + '>' + avHtml(x.anh && !DEMO ? '/api/anh?ma=' + encodeURIComponent(x.ma) + '&v=' + x.anh : '', x.ten, 'sm') + '<span class="tx"><b><span class="nw">' + esc(x.ten) + '</span>' + (x.truong ? ' <em class="tag ql">Trưởng bộ phận</em>' : '') + (x.cho ? ' <em class="tag me">Có đơn chờ</em>' : '') + '</b><small>' + cdFmt(x.cd || '') + '</small><span class="bp-pl">' + pill + '</span></span>' + (x.cho ? '<span class="bp-go2">' + ni('go', 18) + '</span></button>' : '</div>');
    };
    h += '<div class="nvx-sec">Ngày ' + vnD(BP.hom_nay) + '</div><section class="nvx-card nvx-list bp-list">' + (activeList.length ? activeList.map(function (x) {
      var hd = x.pb !== pb ? '<div class="bp-pb">' + esc(String(x.pb || '').split(' · ').pop()) + '</div>' : ''; pb = x.pb;
      var pill = x.nghi ? '<span class="pill inf">' + esc(x.nghi) + '</span>' : x.vao ? '<span class="pill ok">Vào ' + esc(x.vao) + (x.ra ? ' · Ra ' + esc(x.ra) : '') + '</span>' : x.nghi_cho ? '<span class="pill no">Chờ duyệt · ' + esc(x.nghi_cho) + '</span>' : x.fut ? '<span class="pill off">Chưa vào làm</span>' : x.off ? '<span class="pill off">Không có lịch làm</span>' : '<span class="pill no">Chưa có lượt chấm</span>';
      return hd + renderPerson(x, pill);
    }).join('') : '<div class="nvx-empty" style="padding:18px 12px">Không có nhân sự đang làm việc trong danh sách hôm nay.</div>') + '</section>' +
    (tsList.length ? '<details class="nvx-card bp-ts" style="margin-top:10px"><summary>Đang nghỉ thai sản (' + tsList.length + ' · không tính vào quân số chấm công)</summary><div class="nvx-list bp-list">' + tsList.map(function (x) { return renderPerson(x, '<span class="pill ts">Nghỉ thai sản</span>'); }).join('') + '</div></details>' : '') +
    '<p class="small muted" style="margin:6px 4px 0">Số “Chưa chấm” chỉ tính nhân sự có lịch làm hôm nay. Người có nhãn Có đơn chờ: bấm vào để mở đơn.</p>';
  } else if (v === 'don') {
    h += mgrDonBoxHtml(st, 'bp');
  } else if (v === 'cc') {
    var ccListAll = BP.chuyen_can || [], ccYm = BP.cc_ym || (BP.cong && BP.cong.ym) || (BP.hom_nay ? BP.hom_nay.slice(0, 7) : '');
    var ccQ = (NVT.bpCcQ || '').trim().toLowerCase();
    var ccList = ccQ ? ccListAll.filter(function (r) { return ((r.ten || '') + ' ' + (r.ma || '') + ' ' + (r.pb || '')).toLowerCase().indexOf(ccQ) >= 0; }) : ccListAll;
    h += '<div class="nvx-sec nvx-row"><span>Thống kê chuyên cần' + (ccYm ? ' tháng ' + (+ccYm.slice(5)) + '/' + ccYm.slice(0, 4) : '') + '</span><span class="pill inf">' + ccList.length + '/' + ccListAll.length + ' nhân sự</span></div>';
    if (ccListAll.length > 5) h += '<div style="margin-bottom:10px"><input id="bp-cc-q" type="search" value="' + esc(NVT.bpCcQ || '') + '" placeholder="Tìm tên nhân sự, phòng ban…" style="width:100%;padding:9px 12px;border-radius:12px;border:1px solid var(--mline);background:var(--mcard);color:var(--mtx);font-size:16px"></div>';
    if (!ccList.length) {
      h += '<section class="nvx-card nvx-empty">' + (ccQ ? 'Không tìm thấy nhân sự phù hợp.' : 'Chưa có dữ liệu chuyên cần cho tháng này.') + '</section>';
    } else {
      var totMuon = 0, totMuonPhut = 0, totMuonNguoi = 0;
      ccList.forEach(function (r) { var dm = +(r.di_muon || 0); if (dm > 0) { totMuon += dm; totMuonPhut += +(r.di_muon_phut || 0); totMuonNguoi++; } });
      h += '<div class="nvx-qbadge ' + (totMuon > 0 ? 'warn' : 'ok') + '" style="margin-bottom:10px">' + ni('clock', 16) + '<span>Cả team' + (ccYm ? ' tháng ' + (+ccYm.slice(5)) : '') + ': ' + (totMuon > 0 ? '<b>' + totMuon + ' lượt đi muộn</b> (' + totMuonNguoi + ' nhân sự · tổng ' + totMuonPhut + ' phút)' : '<b>Chưa có lượt đi muộn nào</b>') + '</span></div>';
      h += '<section class="nvx-card cc-tbl-wrap"><table class="cc-tbl"><thead><tr><th>Nhân sự</th><th class="num">Đi muộn</th><th class="num">Nghỉ phép</th><th class="num">Đơn muộn/sớm</th><th class="num">Quên chấm</th><th class="num">Từ chối</th></tr></thead><tbody>' +
        ccList.map(function (r) {
          var dm = +(r.di_muon || 0), dmp = +(r.di_muon_phut || 0);
          var np = +(r.nghi_ngay != null ? r.nghi_ngay : r.nghi_phep != null ? r.nghi_phep : r.nghi || 0);
          var xm = +(r.xm_duyet != null ? r.xm_duyet : r.xm != null ? r.xm : r.muon_som || 0);
          var gt = +(r.gt_duyet != null ? r.gt_duyet : r.gt != null ? r.gt : r.giai_trinh || 0);
          var tc = +(r.tu_choi != null ? r.tu_choi : r.tc || 0);
          var cell = function (val, cls, lbl, extra) { return '<td class="num" data-lbl="' + lbl + '"><span class="cc-num ' + (val > 0 ? cls : 'z') + '">' + num(val) + '</span>' + (extra || '') + '</td>'; };
          return '<tr><td><b>' + esc(r.ten || r.ma) + '</b>' + (r.pb ? '<br><small class="muted">' + esc(String(r.pb).split(' · ').pop()) + '</small>' : '') + '</td>' +
            cell(dm, dm > 3 ? 'err' : 'warn', 'Đi muộn (lần)', dm > 0 && dmp > 0 ? '<br><small class="muted">' + dmp + 'p</small>' : '') +
            cell(np, 'ok', 'Nghỉ phép (ngày)') + cell(xm, 'warn', 'Đơn muộn/sớm (lượt)') + cell(gt, 'warn', 'Quên chấm (lượt)') + cell(tc, 'err', 'Bị từ chối') + '</tr>';
        }).join('') +
        '</tbody></table></section><p class="small muted" style="margin:6px 4px 0">Cột <b>Đi muộn</b> thống kê số lần đi muộn thực tế trong tháng (theo bảng công hoặc dữ liệu chấm công). Các cột còn lại thống kê đơn đã duyệt và đơn bị từ chối.</p>';
    }
  } else if (v === 'ca' && BP.xc) {
    h += '<div id="bpxc"><section class="nvx-card nvx-empty">Đang tải lịch xếp ca…</section></div>'; // 1.0.11
  } else {
    var C = BP.cong;
    if (!C || !C.ds.length) h += '<section class="nvx-card nvx-empty">Chưa có bảng công nào được gửi lên ứng dụng.</section>';
    else {
      // 13/11/2026 16:06 anh: bảng công của bộ phận xem dạng lịch như tab Công của từng người – mỗi người một thẻ, bấm để mở lịch tháng
      var K = khMap(st.hs), LE = leMap(st.hs), tIso = BP.hom_nay, open = NVT.bpc === '-' ? '' : C.ds.some(function (r) { return r.ma === NVT.bpc; }) ? NVT.bpc : C.ds[0].ma;
      h += '<div class="chips nvx-months">' + C.thang.map(function (m) { return '<button class="chip' + (m === C.ym ? ' on' : '') + '" data-bpym="' + m + '">Tháng ' + (+m.slice(5)) + '/' + m.slice(0, 4) + '</button>'; }).join('') + '</div>' +
        '<div class="nvx-sec nvx-row"><span>Bảng công tháng ' + (+C.ym.slice(5)) + '/' + C.ym.slice(0, 4) + '</span><span class="pill inf">Chỉ xem</span></div>' +
        C.ds.map(function (r) {
          var on = r.ma === open, ng = r.ngay || {}, off = 0; Object.keys(ng).forEach(function (dd) { var t = kType(K, ng[dd], null); if (t === 'paid' || t === 'bh' || t === 'unpaid' || t === 'hol') off++; });
          var xn = r.tam ? '<span class="pill inf">Tạm tính</span>' : r.xn === 1 ? '<span class="pill ok">Đã xác nhận</span>' : r.xn === 2 ? '<span class="pill err">Báo sai</span>' : '<span class="pill no">Chưa xác nhận</span>';
          return '<section class="nvx-card bp-cc' + (on ? ' on' : '') + '"><button type="button" class="bp-cch" data-bpc="' + esc(r.ma) + '" aria-expanded="' + on + '">' + avHtml('', r.ten, 'sm') + '<span class="tx"><b><span class="nw">' + esc(r.ten) + '</span></b><span class="bp-ccr"><small><span class="nw">' + (r.theo_gio && r.gio != null ? num(r.gio, 2) + ' giờ' : r.cong != null ? num(r.cong, 2) + ' công' : 'Chưa có công') + '</span>' + (off ? ' · <span class="nw">' + off + ' ngày nghỉ</span>' : '') + '</small>' + xn + '</span></span><span class="cv">' + ni('go', 18) + '</span></button>' +
            (on ? '<div class="bp-ccb">' + monthGrid(C.ym, function (iso) { var dd = iso.slice(8), k = ng[dd] || '', t = kType(K, k, null), cls = [t ? 'k-' + t : '']; if (!k && !LE[iso] && [1, 2, 3, 4, 5].indexOf(isoDow(iso)) < 0) cls.push('off'); if (iso === tIso) cls.push('today'); if (LE[iso] && !k) cls.push('k-hol'); var can = k || (r.ct || {})[dd] || iso <= tIso; if (can) cls.push('tap'); return { c: cls.join(' '), t: k || (LE[iso] ? 'Lễ' : ''), a: can ? 'data-bcd="' + esc(r.ma) + '|' + iso + '"' : '' }; }) +
              '<div class="nvx-leg two">' + legendOf(K, ng, null) + '<span><i class="off"></i>Ngày nghỉ</span></div><p class="nvx-note" style="margin:10px 0 0">Bấm vào một ngày để xem giờ vào, giờ ra, đi muộn, tăng ca của ngày đó.</p></div>' : '') + '</section>';
        }).join('') + '<p class="small muted" style="margin:0 4px">Bảng công do phòng nhân sự chốt. Thấy sai, báo phòng nhân sự để sửa trước khi tính lương.</p>';
    }
  }
  box.innerHTML = h; if (v === 'ca' && BP.xc) xcLoadW(st);
  if (v === 'don') bindMgrDonBox(box, st, 'bp');
  if ($('#bp-cc-q')) $('#bp-cc-q').oninput = function () { NVT.bpCcQ = this.value; var pos = this.selectionStart; bpRender(st); var el = $('#bp-cc-q'); if (el) { el.focus(); try { el.setSelectionRange(pos, pos); } catch (e) {} } };
  box.querySelectorAll('[data-bpv]').forEach(function (b) { b.onclick = function () { NVT.bpv = b.getAttribute('data-bpv'); NVT.bpf = ''; bpRender(st); }; });
  box.querySelectorAll('[data-bpcho]').forEach(function (b) { b.onclick = function () { NVT.bpv = 'don'; NVT.mgrSt = 'Chờ duyệt'; NVT.bpf = b.getAttribute('data-bpcho'); bpRender(st); var c = document.querySelector('#bp [data-bpma="' + NVT.bpf + '"]'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'center' }); }; });
  box.querySelectorAll('[data-bcd]').forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-bcd').split('|'), r = ((BP.cong || {}).ds || []).filter(function (z) { return z.ma === v[0]; })[0]; if (!r) return; var d = bpDay(st, r, khMap(st.hs), leMap(st.hs), v[1]); bpSheet(d.title, d.body); }; });
  box.querySelectorAll('[data-bpc]').forEach(function (b) { b.onclick = function () { var m = b.getAttribute('data-bpc'); NVT.bpc = NVT.bpc === m && b.getAttribute('aria-expanded') === 'true' ? '-' : m; bpRender(st); }; });
  box.querySelectorAll('[data-bpym]').forEach(function (b) { b.onclick = function () { bpLoad(st, b.getAttribute('data-bpym')); }; });
  function fail(j) { var m = $('#bpmsg'); if (m) { m.hidden = false; m.innerHTML = '<div class="msg err">' + esc(j.loi || 'Chưa xử lý được.') + '</div>'; } bpLoad(st); }
  box.querySelectorAll('[data-bdy]').forEach(function (b) { b.onclick = function () { b.disabled = true; api('/api/duyet-don', { so: b.getAttribute('data-bdy'), dong_y: true }).then(function (j) { if (j.ok) boot('<div class="msg ok">Đã duyệt đơn. Đơn ghi tên bạn là người duyệt.</div>'); else fail(j); }); }; });
  box.querySelectorAll('[data-bdhc]').forEach(function (b) { b.onclick = function () { var so = b.getAttribute('data-bdhc'), f = document.getElementById('bdf-' + so); f.innerHTML = '<label class="lbl" for="bdh-' + esc(so) + '">Ghi chú cho HCNS / Nhân viên (không bắt buộc)</label><textarea id="bdh-' + esc(so) + '" rows="2" maxlength="300"></textarea><button class="btn pri full" style="margin-top:8px" data-bdhco="1">Xác nhận chuyển HCNS</button>'; var ta = document.getElementById('bdh-' + so); ta.focus();
    f.querySelector('[data-bdhco]').onclick = function () { this.disabled = true; api('/api/duyet-don', { so: so, chuyen_hcns: true, ly_do: ta.value.trim() }).then(function (j) { if (j.ok) boot('<div class="msg ok">Đã chuyển HCNS rà soát và gửi thông báo cho nhân viên.</div>'); else fail(j); }); }; }; });
  box.querySelectorAll('[data-bdn]').forEach(function (b) { b.onclick = function () { var so = b.getAttribute('data-bdn'), f = document.getElementById('bdf-' + so); f.innerHTML = '<label class="lbl" for="bdl-' + esc(so) + '">Lý do từ chối</label><textarea id="bdl-' + esc(so) + '" rows="2" maxlength="300"></textarea><button class="btn full" style="margin-top:8px" data-bdno="1">Gửi từ chối</button>'; var ta = document.getElementById('bdl-' + so); ta.focus();
    f.querySelector('[data-bdno]').onclick = function () { var ly = ta.value.trim(); if (!ly) { ta.focus(); return; } this.disabled = true; api('/api/duyet-don', { so: so, dong_y: false, ly_do: ly }).then(function (j) { if (j.ok) boot('<div class="msg ok">Đã từ chối đơn và gửi lý do cho nhân viên.</div>'); else fail(j); }); }; }; });
}
var ORG = null;
function orgPic(st, x, av) { return x.ma === st.me.ma ? av : x.anh && !DEMO ? '/api/anh?ma=' + encodeURIComponent(x.ma) + '&v=' + x.anh : ''; }
function orgRow(st, HS, av, x) { var ql = HS && HS.ql; return '<div class="p' + (x.ma === st.me.ma ? ' me' : '') + '">' + avHtml(orgPic(st, x, av), x.ten, 'sm') + '<span class="tx"><b>' + esc(x.ten) + (x.ma === st.me.ma ? ' <em class="tag me">Bạn</em>' : '') + (x.ma === ql ? ' <em class="tag ql">Quản lý trực tiếp</em>' : '') + '</b><small>' + cdFmt(x.cd || x.cv || '') + '</small></span></div>'; }
function orgData() { var by = {}, pbs = []; ORG.list.forEach(function (x) { if (!by[x.pb]) { by[x.pb] = []; pbs.push(x.pb); } by[x.pb].push(x); }); pbs.forEach(function (pb) { by[pb].sort(function (a, b) { return b.truong - a.truong || a.ten.localeCompare(b.ten, 'vi'); }); });
  var gd = ORG.list.filter(function (x) { return /^giám đốc/i.test(x.cv || ''); })[0] || ORG.list.filter(function (x) { return !x.ql; })[0]; return { by: by, pbs: pbs, gd: gd }; }
// 11/11 16:12 anh: chỉ hiện bộ phận của mình + nút xem sơ đồ cả công ty (dạng cây như trang quản trị)
function orgNest(ds, rowFn) { // cấp dưới lùi vào trong theo quản lý trực tiếp (nhiều cấp)
  var ids = {}; ds.forEach(function (x) { ids[x.ma] = 1; }); var kids = {}; ds.forEach(function (x) { if (x.ql && ids[x.ql] && x.ql !== x.ma) (kids[x.ql] = kids[x.ql] || []).push(x); });
  var seen = {}, walk = function (x, d) { if (seen[x.ma] || d > 6) return ''; seen[x.ma] = 1; var k = kids[x.ma] || []; return '<li>' + rowFn(x) + (k.length ? '<ul class="nest">' + k.map(function (y) { return walk(y, d + 1); }).join('') + '</ul>' : '') + '</li>'; };
  var tops = ds.filter(function (x) { return !(x.ql && ids[x.ql] && x.ql !== x.ma); }); return '<ul class="otree">' + tops.map(function (x) { return walk(x, 0); }).join('') + ds.filter(function (x) { return !seen[x.ma]; }).map(function (x) { return walk(x, 0); }).join('') + '</ul>';
}
// 11/11 16:12 anh: chỉ hiện bộ phận của mình + nút xem sơ đồ cả công ty (dạng cây như trang quản trị)
function orgRender(st, HS, av) {
  var box = $('#org'); if (!box || !ORG) return; var O = orgData(), myPb = (HS && HS.pb) || '', ds = O.by[myPb] || [], ql = HS && HS.ql, qlx = ORG.list.filter(function (x) { return x.ma === ql; })[0];
  var h = '<section class="nvx-card nvx-org-top"><span class="nvx-lbl">' + esc(ORG.cty || '') + '</span><span class="small muted">' + ORG.list.length + ' người · ' + O.pbs.length + ' bộ phận</span>' +
    (qlx && qlx.pb !== myPb ? '<div class="gdir"><span class="small muted">Quản lý trực tiếp của bạn</span>' + orgRow(st, HS, av, qlx) + '</div>' : '') + '</section>';
  h += '<section class="nvx-card"><div class="nvx-row" style="margin-bottom:6px"><span class="tx"><b style="font-size:16px">' + esc(myPb) + '</b> <em class="tag me">Bộ phận của bạn</em></span><span class="small muted">' + ds.length + ' người</span></div>' + orgNest(ds, function (x) { return orgRow(st, HS, av, x); }) + '</section>';
  h += '<button type="button" class="nvx-big" id="org-tree">' + ni('org', 20) + 'Xem sơ đồ tổ chức công ty</button>';
  box.innerHTML = h;
}
function orgTree(st, HS, av) {
  var O = orgData(), myPb = (HS && HS.pb) || '', gd = O.gd, root = gd ? gd.pb : '', kids = O.pbs.filter(function (pb) { return pb !== root || O.by[pb].length > 1; });
  kids.sort(function (a, b) { return (a === myPb ? -1 : b === myPb ? 1 : 0); });
  var box = function (x) { return '<span class="ot-p' + (x.ma === st.me.ma ? ' me' : '') + (x.truong ? ' tr' : '') + '">' + avHtml(orgPic(st, x, av), x.ten, 'xs') + '<span><b>' + esc(x.ten) + (x.ma === st.me.ma ? ' <em class="tag me">Bạn</em>' : '') + '</b><small>' + cdFmt(x.cd || x.cv || '') + '</small></span></span>'; };
  return '<p class="nvx-note" style="margin:0 0 10px">Kéo sang phải để xem các bộ phận khác · ★ trưởng bộ phận · cấp dưới lùi vào trong.</p><div class="ot-wrap"><div class="ot"><div class="ot-root"><span class="ot-cty">' + esc(ORG.cty || '') + '</span>' + (gd ? box(gd) : '') + '</div><div class="ot-kids">' +
    kids.map(function (pb) { var ds = O.by[pb].filter(function (x) { return !gd || x.ma !== gd.ma; }); return '<div class="ot-kid"><div class="ot-d' + (pb === myPb ? ' mine' : '') + '"><b>' + esc(pb) + '</b><small>' + O.by[pb].length + ' người' + (pb === myPb ? ' · bộ phận của bạn' : '') + '</small>' + orgNest(ds, box) + (gd && O.by[pb].some(function (x) { return x.ma === gd.ma; }) ? '<small class="ot-n">Giám đốc phụ trách trực tiếp</small>' : '') + '</div></div>'; }).join('') + '</div></div></div>';
}
// 11/11 16:12 anh: Chấm công bằng mã QR → mở camera ngay trong app (không chuyển sang trang mã QR của quản lý)
var QRS = null;
function qrStop() { if (!QRS) return; QRS.stop = true; try { QRS.stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { } QRS = null; }
function qrScan(st, open, close) {
  open('Quét mã QR chấm công', '<div class="qr-v"><video id="qr-vid" playsinline muted></video><span class="qr-f"></span></div><p class="nvx-note" id="qr-m" style="margin:10px 0 0;text-align:center">Đưa camera vào mã QR trên màn hình chấm công của công ty.</p>');
  var msg = function (t, bad) { var m = $('#qr-m'); if (m) { m.textContent = t; m.style.color = bad ? 'var(--merrt)' : ''; } };
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { msg('Trình duyệt này không mở được camera. Dùng ứng dụng Camera của điện thoại quét mã.', 1); return; }
  var need = typeof window.BarcodeDetector === 'function' ? Promise.resolve() : (window.jsQR ? Promise.resolve() : new Promise(function (ok, no) { var sc = document.createElement('script'); sc.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'; sc.onload = ok; sc.onerror = no; document.head.appendChild(sc); })); need.catch(function () { });
  navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }).then(function (stream) {
    var v = $('#qr-vid'); if (!v) { stream.getTracks().forEach(function (t) { t.stop(); }); return; } QRS = { stream: stream, stop: false }; v.srcObject = stream; v.play();
    return need.then(function () {
      var det = typeof window.BarcodeDetector === 'function' ? new window.BarcodeDetector({ formats: ['qr_code'] }) : null, cv = document.createElement('canvas'), g = cv.getContext('2d', { willReadFrequently: true }), me = QRS;
      var done = function (txt) {
        var m = /[?&]t=([^&#]+)/.exec(txt || ''); if (!m || !/\/q\b/.test(txt)) { msg('Mã này không phải mã chấm công của công ty.', 1); return false; }
        qrStop(); close(); qrToken = decodeURIComponent(m[1]); if (navigator.vibrate) navigator.vibrate(60); boot('<div class="msg ok">Đã quét mã QR. Bấm <b>Chấm vào ca</b> hoặc <b>Ra ca</b> trong 2 phút.</div>'); return true;
      };
      var tick = function () { if (!QRS || QRS !== me || QRS.stop) return; if (v.readyState < 2) return requestAnimationFrame(tick);
        if (det) det.detect(v).then(function (r) { if (r && r[0] && done(r[0].rawValue)) return; setTimeout(tick, 180); }, function () { setTimeout(tick, 300); });
        else { var w = v.videoWidth, hh = v.videoHeight, k = Math.min(1, 640 / Math.max(w, hh)); cv.width = w * k; cv.height = hh * k; g.drawImage(v, 0, 0, cv.width, cv.height); var r = window.jsQR(g.getImageData(0, 0, cv.width, cv.height).data, cv.width, cv.height, { inversionAttempts: 'dontInvert' }); if (r && done(r.data)) return; setTimeout(tick, 200); } };
      tick();
    }, function () { msg('Không tải được bộ đọc mã QR. Dùng ứng dụng Camera của điện thoại quét mã.', 1); });
  }, function () { msg('Chưa được phép dùng camera. Cho phép camera trong cài đặt trình duyệt rồi thử lại.', 1); });
}

/* ===== 12/11 (0.6.1) – HÀNH TRÌNH HỘI NHẬP =====
   st.hn: hành trình của người đăng nhập (phần mềm gửi kèm hồ sơ); st.hn_xong: việc người mới đã tự xác nhận trên app.
   Nút ở Home ẩn khi hn.xong = 1 (đã ký HĐLĐ chính thức / kết thúc hội nhập). Người mới chỉ tự xác nhận việc mình phụ trách (moi = 'own').
   12:33 anh: chỉ hiện việc của chính người mới (bỏ bộ lọc "Tất cả", bỏ thanh giai đoạn – gộp vào tiêu đề từng giai đoạn); "kèm cặp" → "người đồng hành";
   phần chào mừng chữ viết tay; bước có biểu mẫu (Kho biểu mẫu hội nhập) có nút mở xem / tải. */
var HNR = { hcns: 'Chuyên viên nhân sự', tbp: 'Trưởng bộ phận', kc: 'Người đồng hành', kt: 'Kế toán', bgd: 'Ban giám đốc', it: 'Phụ trách thiết bị, tài khoản', nv: 'Bạn' };
NI.flag = '<path d="M5 21V4.5"/><path d="M5 4.5h11l-2 3.5 2 3.5H5"/>';
NI.form = '<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5V8h4M9.5 12h5M9.5 15.5h5"/>';
NI.dl = '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M4.5 15.5V19a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-3.5"/>';
NI.bld = '<path d="M4.5 20.5V6.5l7-3v17M11.5 9.5h8v11M2.5 20.5h19M7 9h2M7 12.5h2M7 16h2M14.5 13h2M14.5 16.5h2"/>';
NI.cal = '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/>';
NI.leaf = '<path d="M5 19c0-8 5-13 14-14-1 9-6 14-14 14z"/><path d="M5 19 13 11"/>';
function hnToday(st) { var q = vp(st.now); return q.y + '-' + q.m + '-' + q.d; }
function hnTick(st, sid) { return (st.hn_xong || []).filter(function (r) { return r.sid === sid; })[0]; }
function hnState(st, s) {
  var tk = hnTick(st, s.id), t0 = hnToday(st);
  if (s.x === 'done') return { k: 'done', d: s.dAt };
  if (s.x === 'skip') return { k: 'skip' };
  if (tk && +tk.x) { var q = vp(tk.at); return { k: 'done', d: q.y + '-' + q.m + '-' + q.d, app: 1 }; }
  return { k: s.due && s.due < t0 ? 'late' : 'todo' };
}
function hnFin(st, s) { var k = hnState(st, s).k; return k === 'done' || k === 'skip'; }
function hnRel(st, iso) { if (!iso) return ''; var a = Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)), t = hnToday(st), b = Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10)), d = Math.round((a - b) / 864e5); return d === 0 ? 'hôm nay' : d === 1 ? 'ngày mai' : d === -1 ? 'hôm qua' : d < 0 ? 'quá ' + (-d) + ' ngày' : 'còn ' + d + ' ngày'; }
function hnMine(st) { return st.hn.steps.filter(function (s) { return s.moi; }); }
function hnStat(st) {
  var all = st.hn.steps, mine = hnMine(st);
  var next = mine.filter(function (s) { return !hnFin(st, s); })[0] || null;
  return { all: all.length, allDone: all.filter(function (s) { return hnFin(st, s); }).length, mine: mine.length, mineDone: mine.filter(function (s) { return hnFin(st, s); }).length, next: next, late: mine.filter(function (s) { return hnState(st, s).k === 'late'; }).length };
}
function hnHomeBtn(st) {
  var S = hnStat(st), pct = S.all ? Math.round(S.allDone * 100 / S.all) : 0;
  return '<button type="button" class="nvx-hn" id="hn-open"><span class="r"><span class="ic">' + ni('flag', 22) + '</span><span class="tx"><b>HOÀN THIỆN<br>HÀNH TRÌNH HỘI NHẬP</b><small><span class="nw">' + S.mineDone + '/' + S.mine + ' việc của bạn</span> · <span class="nw">cả hành trình ' + pct + '%</span></small>' + (S.late ? '<small><span class="lt">' + S.late + ' việc quá hạn</span></small>' : '') + '</span><span class="go">' + ni('go', 20) + '</span></span>' +
    '<span class="bar"><i style="width:' + pct + '%"></i></span>' + (S.next ? '<span class="nx"><em>Tiếp theo' + (S.next.due ? ' · ' + vnD(S.next.due).slice(0, 5) + ' (' + hnRel(st, S.next.due) + ')' : '') + '</em><strong>' + esc(S.next.title) + '</strong></span>' : '') + '</button>';
}
function hnWho(H, s) { var r = s.own; return r === 'nv' ? 'Bạn' : (H.who && H.who[r] ? H.who[r] + ' (' + HNR[r] + ')' : HNR[r] || r); }
function hnStHtml(st, s, k) {
  var x = hnState(st, s), H = st.hn, own = s.moi === 'own' && !H.xong;
  var lab = x.k === 'done' ? '<span class="hnx-st ok">✓ Xong ' + vnD(x.d).slice(0, 5) + (x.app ? ' (bạn xác nhận)' : '') + '</span>' : x.k === 'skip' ? '<span class="hnx-st mut">Không thực hiện</span>' : x.k === 'late' ? '<span class="hnx-st late">Quá hạn ' + hnRel(st, s.due).replace('quá ', '') + '</span>' : '<span class="hnx-st mut">' + (s.due ? hnRel(st, s.due) : 'Chưa làm') + '</span>';
  var btn = !own ? '' : x.k === 'todo' || x.k === 'late' ? '<button type="button" class="hnx-do" data-hn="' + esc(s.id) + '" data-x="1">' + ni('check', 14) + 'Tôi đã làm xong</button>' : x.app ? '<button type="button" class="hnx-do un" data-hn="' + esc(s.id) + '" data-x="0">Hoàn tác</button>' : '';
  return k === 'card' ? [lab, btn] : lab + (btn ? '<br>' + btn : '');
}
function hnDet(s) { var t = [s.desc, s.doc ? 'Cần chuẩn bị: ' + s.doc : '', s.law ? 'Căn cứ: ' + s.law : ''].filter(Boolean).join('\n'); return t ? '<details class="hnx-det"><summary>Xem chi tiết ›</summary><div>' + esc(t) + '</div></details>' : ''; }
function hnTags(s) { return (s.moi === 'own' ? '<span class="hnx-tag own">Bạn thực hiện</span>' : s.moi === 'co' ? '<span class="hnx-tag co">Bạn cùng tham gia</span>' : '') + (s.req ? '<span class="hnx-tag req">Bắt buộc</span>' : ''); }
function hnBmBtns(H, s) { var L = (s.bm || []).filter(function (id) { return H.bm && H.bm[id]; }); return L.length ? '<div class="hnx-bms">' + L.map(function (id) { return '<button type="button" class="hnx-bm" data-bm="' + esc(id) + '">' + ni('form', 15) + esc(H.bm[id].ten) + '</button>'; }).join('') + '</div>' : ''; }
function hnSlug(t) { return String(t || 'bieu-mau').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
function hnSave(name, blob) { try { var url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 30000); } catch (e) { alertMsg('Chưa tải được biểu mẫu.'); } }
function hnB64(d) { var bin = atob(d), u8 = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i); return u8; }
// biểu mẫu → file Word (.doc dạng HTML – Word, WPS, Google Docs mở được, người mới điền rồi in / gửi lại)
function hnWordDoc(b) {
  var d = document.createElement('div'); d.innerHTML = b.html || '';
  d.querySelectorAll('.tp-sign').forEach(function (x) { var c = x.children, t = '<table style="width:100%;border:0;margin-top:14pt"><tr>' + [].map.call(c, function (y) { return '<td style="width:50%;text-align:center;vertical-align:top;border:0">' + y.innerHTML.replace(/<\/b>/, '</b><br>').replace(/<\/i>/, '</i><br><br><br><br>') + '</td>'; }).join('') + '</tr></table>'; x.outerHTML = t; });
  d.querySelectorAll('.tf-blank,.tf-v').forEach(function (x) { x.removeAttribute('class'); });
  var html = '<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + esc(b.ten) + '</title><style>@page{size:21cm 29.7cm;margin:2cm 2cm 2cm 3cm}body{font-family:"Times New Roman",serif;font-size:13pt;line-height:1.4}p{margin:0 0 4pt;text-align:justify}.tp-c,.tp-h1{text-align:center}.tp-h1{font-size:15pt;font-weight:bold;margin-top:6pt}.tp-h2{font-weight:bold;margin-top:8pt}table{border-collapse:collapse}</style></head><body>' + d.innerHTML + '</body></html>';
  hnSave(hnSlug(b.ten) + '.doc', new Blob(['﻿', html], { type: 'application/msword' }));
}
function hnBmOpen(H, id) {
  var b = H.bm && H.bm[id]; if (!b) return;
  var img = b.f && /^image\//.test(b.f.t), m = document.createElement('div'); m.className = 'hnx-dv'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  var body = b.f && !img ? '<div style="flex:1;display:flex;align-items:center;justify-content:center;padding:20px;text-align:center;color:var(--mmut);font-size:13px">' + ni('form', 34) + '<br><b style="color:var(--mtx)">' + esc(b.f.n) + '</b><br>File biểu mẫu – bấm Tải về để mở trên điện thoại</div>' : '<div class="fr"><iframe sandbox title="' + esc(b.ten) + '"></iframe></div>';
  m.innerHTML = '<div class="bx"><div class="hd2"><b>' + esc(b.ten) + '</b><button type="button" class="nvx-ib" data-x aria-label="Đóng">' + ni('x', 18) + '</button></div>' + (b.ghi ? '<div class="gd">' + esc(b.ghi) + '</div>' : '') + body +
    (b.f ? '' : '<div class="sw">↔ Kéo hoặc vuốt ngang để xem hết trang</div>') + '<div class="ft2"><button type="button" data-x>Đóng</button>' + (b.nguoi === 'hcns' ? '' : '<button type="button" class="pr" data-dl>' + ni('dl', 15) + (b.f ? 'Tải về' : 'Tải về (Word)') + '</button>') + '</div></div>';
  (document.querySelector('.nvx') || document.body).appendChild(m);
  var f = m.querySelector('iframe');
  if (f) f.srcdoc = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html{overflow:auto}body{margin:0;background:#fff;color:#111;font-family:"Times New Roman",Times,serif;font-size:13px;line-height:1.5;padding:18px 22px 30px;width:600px;box-sizing:border-box}::-webkit-scrollbar{width:10px;height:10px}::-webkit-scrollbar-thumb{background:#B9B3A3;border-radius:6px;border:2px solid #fff}::-webkit-scrollbar-track{background:#F1EEE6}p{white-space:pre-wrap}p{margin:0 0 3px;text-align:justify}.tp-c,.tp-h1{text-align:center;margin:0}.tp-h1{font-weight:700;font-size:14.5px;margin-top:4px}.tp-h2{font-weight:700;margin-top:6px}.tf-blank{color:#9A3B2E}.tp-sign{display:grid;grid-template-columns:1fr 1fr;text-align:center;margin-top:12px;gap:8px}.tp-sign div{display:flex;flex-direction:column;gap:2px}.tp-sign i{font-size:11px;margin-bottom:34px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:3px 5px}img{max-width:100%}</style>' +
    (img ? '<img alt="" src="data:' + esc(b.f.t) + ';base64,' + b.f.d + '">' : (b.html || '<p>Biểu mẫu trống.</p>'));
  var close = function () { m.remove(); document.removeEventListener('keydown', k); }, k = function (e) { if (e.key === 'Escape') close(); };
  m.querySelectorAll('[data-x]').forEach(function (x) { x.onclick = close; }); m.onclick = function (e) { if (e.target === m) close(); }; document.addEventListener('keydown', k);
  if (m.querySelector('[data-dl]')) m.querySelector('[data-dl]').onclick = function () { if (b.f) hnSave(b.f.n, new Blob([hnB64(b.f.d)], { type: b.f.t })); else hnWordDoc(b); };
}
function hnSheetBody(st) {
  var H = st.hn, S = hnStat(st), v = NVT.hnv || 'card', cty = H.cty || st.cty || '', who = H.who || {}, mine = hnMine(st);
  var ppl = [['tbp', 'Trưởng bộ phận'], ['kc', 'Người đồng hành'], ['hcns', 'Chuyên viên nhân sự']].filter(function (x) { return who[x[0]]; });
  var h = '<div class="hnx-wel"><div class="k">' + ni('leaf', 14) + 'Chào mừng gia nhập</div><h3>Chào mừng ' + esc(givenOf(H.ten)) + '!</h3><span class="co">' + esc(cty) + '</span>' +
    '<p class="hnx-letter">Rất vui được đồng hành cùng bạn! Hành trình hội nhập giúp bạn làm quen công việc, đồng nghiệp và quy định của công ty từ ngày ' + vnD(H.start) + (H.pe ? ' đến khi kết thúc thử việc (' + vnD(H.pe) + ') và ký hợp đồng chính thức' : '') + '.</p><p class="hnx-letter">Dưới đây là những việc bạn cần làm hoặc cùng tham gia theo từng giai đoạn – có gì chưa rõ, cứ hỏi ' + (who.kc ? 'người đồng hành của bạn' : 'phòng nhân sự') + ' nhé.</p><p class="hnx-wish">Chúc bạn có một khởi đầu thật vui, học được nhiều điều mới và sớm thấy nơi đây là ngôi nhà thứ hai của mình!</p><p class="hnx-sign">— Phòng Nhân sự</p>' +
    (ppl.length ? '<dl class="hnx-ppl">' + ppl.map(function (x) { return '<div><dt>' + x[1] + '</dt><dd>' + esc(who[x[0]]) + '</dd></div>'; }).join('') + '</dl>' : '') + '</div>';
  h += '<div class="hnx-bar"><span class="sum">' + S.mine + ' việc của bạn · ' + S.mineDone + ' đã xong</span><span class="sp"></span><div class="hnx-seg"><button type="button" data-hnv="card" class="' + (v !== 'tbl' ? 'on' : '') + '">Thẻ</button><button type="button" data-hnv="tbl" class="' + (v === 'tbl' ? 'on' : '') + '">Bảng</button></div></div>';
  var curPh = (mine.filter(function (s) { return !hnFin(st, s); })[0] || {}).ph;
  var phs = H.ph.map(function (p, i) {
    var ss = mine.filter(function (s) { return s.ph === p[0]; }); if (!ss.length) return null;
    var dn = ss.filter(function (s) { return hnFin(st, s); }).length, lt = ss.filter(function (s) { return hnState(st, s).k === 'late'; }).length;
    return { p: p, i: i + 1, ss: ss, dn: dn, lt: lt, fin: dn === ss.length, cur: p[0] === curPh, tag: dn === ss.length ? 'Đã xong' : lt ? lt + ' việc quá hạn' : p[0] === curPh ? 'Đang diễn ra' : 'Sắp tới' };
  }).filter(Boolean);
  if (v === 'tbl') {
    h += '<div class="hnx-tw"><table class="hnx-t"><colgroup><col style="width:64px"><col><col style="width:100px"></colgroup><thead><tr><th>Hạn</th><th>Việc</th><th>Trạng thái</th></tr></thead><tbody>' + phs.map(function (g) {
      var open = !g.fin || (NVT.hnTo || {})[g.p[0]];
      return '<tr class="ph"><td colspan="3"><div><span>' + g.i + '. ' + esc(g.p[1]) + ' <small>· ' + g.dn + '/' + g.ss.length + ' xong' + (g.fin ? '' : ' · ' + g.tag) + '</small></span>' + (g.fin ? '<button type="button" class="tg" data-hnto="' + g.p[0] + '">' + (open ? 'Thu gọn ▴' : 'Xem lại ▾') + '</button>' : '') + '</div></td></tr>' + (open ? g.ss.map(function (s) { var k = hnState(st, s).k; return '<tr class="' + (k === 'late' ? 'late' : k === 'done' || k === 'skip' ? 'fin' : '') + '"><td class="due">' + (s.due ? vnD(s.due).slice(0, 5) : '–') + (s.ph === 'd1' && s.t1 ? '<small>' + esc(s.t1) + (s.t2 ? '–<br>' + esc(s.t2) : '') + '</small>' : '') + '</td><td><b>' + esc(s.title) + '</b><span class="wh">Phụ trách: ' + esc(hnWho(H, s)) + '</span>' + hnTags(s) + hnBmBtns(H, s) + hnDet(s) + (function () { var sh = hnStHtml(st, s, 'card'); s._st = sh[0]; return sh[1] ? '<div class="tbtn">' + sh[1] + '</div>' : ''; })() + '</td><td>' + s._st + '</td></tr>'; }).join('') : '');
    }).join('') + '</tbody></table></div>';
  } else {
    h += phs.map(function (g) {
      var cards = '<div class="hnx-cards">' + g.ss.map(function (s) {
        var k = hnState(st, s).k, sh = hnStHtml(st, s, 'card');
        return '<div class="hnx-c' + (s.moi === 'own' ? ' own' : '') + (k === 'late' ? ' late' : k === 'done' || k === 'skip' ? ' fin' : '') + '"><div class="t"><span>' + ni('clock', 13) + ' <b>' + (s.due ? vnD(s.due).slice(0, 5) : '–') + '</b>' + (s.ph === 'd1' && s.t1 ? ' · ' + esc(s.t1) + (s.t2 ? '–' + esc(s.t2) : '') : '') + '</span>' + sh[0] + '</div><div class="tt">' + esc(s.title) + '</div>' + hnTags(s) +
          '<div class="who">Phụ trách: ' + esc(hnWho(H, s)) + '</div>' + hnBmBtns(H, s) + hnDet(s) + (sh[1] ? '<div class="ft">' + sh[1] + '</div>' : '') + '</div>';
      }).join('') + '</div>';
      return g.fin ? '<details class="hnx-fold"><summary>' + ni('check', 15) + g.i + '. ' + esc(g.p[1]) + '<small>' + g.dn + '/' + g.ss.length + ' xong · xem lại</small></summary>' + cards + '</details>'
        : '<div class="hnx-h' + (g.lt ? ' late' : g.cur ? ' cur' : '') + '"><span class="n">' + g.i + '</span>' + esc(g.p[1]) + '<small>' + g.dn + '/' + g.ss.length + ' xong</small><span class="st">' + g.tag + '</span></div>' + cards;
    }).join('');
  }
  if (!phs.length) h += '<div class="nvx-card nvx-empty">Chưa có việc nào cho bạn trong hành trình.</div>';
  h += '<p class="hnx-note">Việc ghi “Bạn thực hiện”: làm xong thì bấm <b>Tôi đã làm xong</b> để phòng nhân sự biết. Việc “Bạn cùng tham gia” do người phụ trách đánh dấu. Bấm tên biểu mẫu để xem, tải về.</p>';
  return h;
}
function hnSheetBind(st) {
  var b = $('#sh-b'); if (!b) return;
  function redraw() { var pn = $('.nvx-sheet .pn'), y = pn.scrollTop; b.innerHTML = hnSheetBody(st); hnSheetBind(st); pn.scrollTop = y; var hb = $('#hn-open'); if (hb && st.hn && !st.hn.xong) { var tmp = document.createElement('div'); tmp.innerHTML = hnHomeBtn(st); hb.innerHTML = tmp.firstChild.innerHTML; } }
  b.querySelectorAll('[data-hnv]').forEach(function (x) { x.onclick = function () { NVT.hnv = x.getAttribute('data-hnv'); ls('nv-hnv', NVT.hnv); redraw(); }; });
  b.querySelectorAll('[data-hnto]').forEach(function (x) { x.onclick = function () { var k = x.getAttribute('data-hnto'); NVT.hnTo = NVT.hnTo || {}; NVT.hnTo[k] = !NVT.hnTo[k]; redraw(); }; });
  b.querySelectorAll('[data-bm]').forEach(function (x) { x.onclick = function () { hnBmOpen(st.hn, x.getAttribute('data-bm')); }; });
  b.querySelectorAll('[data-hn]').forEach(function (x) { x.onclick = function () {
    x.disabled = true; api('/api/hoi-nhap', { sid: x.getAttribute('data-hn'), xong: x.getAttribute('data-x') === '1' }).then(function (j) {
      if (!j.ok) { x.disabled = false; alertMsg(j.loi || 'Chưa lưu được.'); return; } st.hn_xong = j.list || []; redraw();
    });
  }; });
}
/* ===== 12/11/2026 16:30 (0.6.1) – KHÓA HỌC NỘI BỘ (Đào tạo nội bộ B2) =====
   st.dt: { f: giá trị trường liên kết của người đăng nhập, kh: [khóa được giao – đã bỏ đáp án, kèm due, cd (cài đặt), kq (kết quả phần mềm đang có)] }
   st.dt_kq: { mã khóa: { bd, bai: [], tests: { mã: { ans, pct, wait, lan, at } }, xn } } – tiến độ trên app (máy chủ chấm trắc nghiệm, quản lý chấm tự luận). */
NI.form = NI.form || '<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z"/><path d="M14 3.5v4h4M9.5 12h5M9.5 15.5h5"/>';
NI.cal = NI.cal || '<rect x="4" y="5" width="16" height="15" rx="2.5"/><path d="M4 10h16M8.5 3v4M15.5 3v4"/>';
NI.hoc = '<path d="M3 9.2 12 5l9 4.2-9 4.2z"/><path d="M7 11.3v4.2c1.4 1.3 3.1 2 5 2s3.6-.7 5-2v-4.2M21 9.2v5.3"/>';
NI.book = '<path d="M4 5.5h6.5a2 2 0 0 1 2 2V20a1.5 1.5 0 0 0-1.5-1.5H4zM20 5.5h-6.5a2 2 0 0 0-2 2V20a1.5 1.5 0 0 1 1.5-1.5H20z"/>';
NI.play = '<circle cx="12" cy="12" r="8.5"/><path d="m10 8.8 5.2 3.2-5.2 3.2z"/>';
NI.link = '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>';
NI.quiz = '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 1 1 3.4 2.3c-.6.3-1 .8-1 1.5v.4M12 16.6v.1"/>';
NI.okc = '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12.3 2.4 2.4 4.6-4.9"/>';
NI.sign = '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8.5 12.3 2.4 2.4 4.6-4.9"/>';
var DTB = { doc: 'Bài đọc', link: 'Tài liệu', video: 'Video' }, DTFB = { so_do_to_chuc: 1, ngay_nghi_le: 1 };
function dtNeedA(k, lv) { var d = k.cd || {}; return ((lv === 'khoa' ? (d.hk || {}).kt : (d.hb || {}).kt) || 0) / (d.thang || 10) * 100; }
function dtFmtA(k, pct) { var th = (k.cd || {}).thang || 10; if (pct == null) return '–'; return String(Math.round(pct / 100 * th * 10) / 10).replace('.', ',') + '/' + th; }
function dtTAt(k, l, id) { return (k.tests || []).filter(function (t) { return t.gan.l === l && (l === 'khoa' || t.gan.id === id); }); }
function dtLsA(k) { var o = []; (k.ch || []).forEach(function (c, ci) { (c.bai || []).forEach(function (b, bi) { o.push({ c: c, b: b, ci: ci, bi: bi }); }); }); return o; }
// kết quả = tiến độ trên app + kết quả phần mềm đã có (tự luận đã chấm, ghi nhận ngoài app)
function dtRes(st, k) {
  var a = (st.dt_kq || {})[k.id] || {}, q = k.kq || {}, r = { bd: a.bd || '', bai: (a.bai || []).slice(), tests: {}, xn: a.xn || q.xn || '', xong: a.xong || q.xong || '', tay: q.tay };
  (q.bai || []).forEach(function (b) { if (r.bai.indexOf(b) < 0) r.bai.push(b); });
  (k.tests || []).forEach(function (t) { var x = (a.tests || {})[t.id], y = (q.tests || {})[t.id]; if (y && !y.wait && (!x || x.wait || (y.at || '') >= (x.at || ''))) r.tests[t.id] = { pct: y.pct, wait: 0, lan: Math.max(y.lan || 1, x ? x.lan : 0), nx: y.nx, ans: x && x.ans }; else if (x) r.tests[t.id] = x; else if (y) r.tests[t.id] = y; });
  return r;
}
function dtEv(st, k) {
  var d = k.cd || {}, r = dtRes(st, k), items = 0, ok = 0, wait = false, started = r.bai.length || Object.keys(r.tests).length;
  var pass = function (t, lv) { var x = r.tests[t.id]; if (!x) return null; if (x.wait) { wait = true; return 'wait'; } return x.pct >= dtNeedA(k, lv) ? 'ok' : 'bad'; };
  dtLsA(k).forEach(function (l) { items++; if (r.bai.indexOf(l.b.id) >= 0 && dtTAt(k, 'bai', l.b.id).every(function (t) { return pass(t, 'bai') === 'ok'; })) ok++; });
  (k.ch || []).forEach(function (c) { dtTAt(k, 'chuong', c.id).forEach(function (t) { items++; if (pass(t, 'chuong') === 'ok') ok++; }); });
  var prog = r.tay ? 100 : items ? Math.round(ok / items * 100) : 0, fin = dtTAt(k, 'khoa'), fs = fin.map(function (t) { return r.tests[t.id] || null; });
  var fWait = fs.some(function (x) { return x && x.wait; }), fDone = fs.every(function (x) { return x && !x.wait; }), fOk = !fin.length || (fDone && fs.every(function (x) { return x.pct >= dtNeedA(k, 'khoa'); }));
  var fPct = fs.filter(Boolean).length ? fs.filter(Boolean).reduce(function (s, x) { return s + (x.pct || 0); }, 0) / fs.filter(Boolean).length : null;
  var xnOk = !(d.hk && d.hk.xn && d.hk.xn.on) || !!r.xn;
  var stt = r.tay ? 'dat' : !started ? 'chua' : (wait || fWait) ? 'cho' : (prog >= ((d.hk || {}).pct || 0) && fOk && xnOk) ? 'dat' : (fDone && fin.length && !fOk) ? 'khong' : 'hoc';
  return { r: r, st: stt, prog: prog, fPct: r.tay ? 100 : fPct };
}
var DTST = { chua: ['Chưa học', 'mut'], hoc: ['Đang học', 'inf'], cho: ['Chờ chấm', 'warn'], dat: ['Hoàn thành', 'ok'], khong: ['Chưa đạt', 'err'] };
function dtDue(st, k) { if (!k.due) return ''; var t0 = hnToday(st), d = Math.round((Date.UTC(+k.due.slice(0, 4), +k.due.slice(5, 7) - 1, +k.due.slice(8, 10)) - Date.UTC(+t0.slice(0, 4), +t0.slice(5, 7) - 1, +t0.slice(8, 10))) / 864e5); return d < 0 ? 'quá hạn ' + (-d) + ' ngày' : d === 0 ? 'hạn hôm nay' : 'còn ' + d + ' ngày'; }
function dtB() { return $('#dt-b') || $('#sh-b'); }
function dtPane() { return $('#dt-b') ? null : $('.nvx-sheet .pn'); }
function dtGY() { var p = dtPane(); if (p) return p.scrollTop; var s = scr(); return s && s.scrollHeight > s.clientHeight + 2 && getComputedStyle(s).overflowY !== 'visible' ? s.scrollTop : window.scrollY; }
function dtSY(y) { var p = dtPane(); if (p) p.scrollTop = y; else scrTop(y); }
function dtLoadV(st) {
  if (!st.me || !st.me.ma || NVT._dtVMa === st.me.ma) return;
  NVT._dtVMa = st.me.ma;
  try { var raw = localStorage.getItem('nv-dtv-' + st.me.ma); if (raw) { var o = JSON.parse(raw); if (o && typeof o === 'object') Object.keys(o).forEach(function (k) { NVT.dtV[k] = Math.max(NVT.dtV[k] || 0, +o[k] || 0); }); } } catch (e) { }
}
function dtSaveV(st) {
  if (!st.me || !st.me.ma) return;
  try { localStorage.setItem('nv-dtv-' + st.me.ma, JSON.stringify(NVT.dtV)); } catch (e) { }
}
function dtSortedTodo(st) {
  var L = ((st.dt && st.dt.kh) || []).map(function (k) { return { k: k, e: dtEv(st, k) }; });
  var todo = L.filter(function (x) { return x.e.st !== 'dat'; });
  todo.sort(function (a, b) {
    var la = a.k.due && /quá/.test(dtDue(st, a.k)) ? 1 : 0, lb = b.k.due && /quá/.test(dtDue(st, b.k)) ? 1 : 0;
    if (la !== lb) return lb - la;
    var ba = a.k.cd && a.k.cd.bb ? 1 : 0, bb = b.k.cd && b.k.cd.bb ? 1 : 0;
    return bb - ba;
  });
  return { all: L, todo: todo };
}
function dtGo(st) {
  var info = dtSortedTodo(st), nx = info.todo[0] || info.all[0];
  if (nx && info.todo.length) {
    var steps = dtSteps(nx.k), nxStep = steps.filter(function (s) { return dtStepOk(st, nx.k, s, nx.e) !== 1 && s.t !== 'end'; })[0];
    NVT.dtK = nx.k.id;
    NVT.dtI = nxStep ? steps.indexOf(nxStep) : -1;
  } else {
    NVT.dtK = info.all.length === 1 ? info.all[0].k.id : null;
    NVT.dtI = -1;
  }
  NVT.tab = 'hoc'; NVT.sub = '';
  try { sessionStorage.setItem('nv-tab', 'hoc'); } catch (e) { }
  nvView(st); scrTop(0);
}
function dtMsg(t) { var b = dtB(); if (!b) return; var o = b.querySelector('.dtx-msg'); if (o) o.remove(); var m = document.createElement('div'); m.className = 'msg err dtx-msg'; m.textContent = t; b.insertBefore(m, b.firstChild); setTimeout(function () { if (m.parentNode) m.remove(); }, 6000); }
function dtHomeBtn(st) {
  var info = dtSortedTodo(st), L = info.all, todo = info.todo, nx = todo[0];
  var ctaTxt = !nx ? 'Xem lại' : nx.e.st === 'chua' ? 'Bắt đầu học' : 'Học tiếp';
  return '<button type="button" class="nvx-dt" id="dt-open"><span class="r"><span class="ic">' + ni('hoc', 22) + '</span><span class="tx"><b>HỌC TẬP NỘI BỘ</b><small>' + L.length + ' khóa học · ' + (todo.length ? todo.length + ' khóa cần hoàn thành' : 'đã hoàn thành tất cả') + '</small></span>' + (!nx ? '<span class="cta">' + ctaTxt + ni('go', 14) + '</span>' : '') + '</span>' +
    (nx ? '<span class="bar"><i style="width:' + nx.e.prog + '%"></i></span><span class="ft"><span class="nx"><em>' + (nx.e.st === 'chua' ? 'Chưa học' : nx.e.st === 'cho' ? 'Chờ chấm bài tự luận' : nx.e.st === 'khong' ? 'Chưa đạt – làm lại bài kiểm tra' : 'Đang học · ' + nx.e.prog + '%') + (nx.k.cd && nx.k.cd.bb ? ' · Bắt buộc' : '') + (nx.k.due ? ' · ' + dtDue(st, nx.k) : '') + '</em><strong>' + esc(nx.k.ten) + '</strong></span><span class="cta">' + ctaTxt + ni('go', 14) + '</span></span>' : '') + '</button>';
}
// thay trường liên kết bằng dữ liệu của người học
function dtRenderA(st, k, html) {
  var box = document.createElement('div'), F = (st.dt && st.dt.f) || {}; box.innerHTML = html || '';
  box.querySelectorAll('[data-dtf]').forEach(function (s) {
    var key = s.getAttribute('data-dtf'), v = key === 'ten_khoa' ? k.ten : key === 'giang_vien' ? k.gv : F[key];
    if (DTFB[key]) { var w = document.createElement('div'); w.className = 'dtx-blk'; w.innerHTML = v || ''; var p = s.parentNode; if (p && p.tagName === 'P' && p.textContent.trim() === s.textContent.trim()) p.parentNode.replaceChild(w, p); else s.parentNode.replaceChild(w, s); }
    else { var t = document.createElement('b'); t.textContent = v || ''; s.parentNode.replaceChild(t, s); }
  });
  return box.innerHTML;
}
function dtEmb(url) { var s = String(url || ''), m, org = (typeof location !== 'undefined' && /^https?:/.test(location.origin || '')) ? '&origin=' + encodeURIComponent(location.origin) : ''; if ((m = /(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/.exec(s))) return { src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?enablejsapi=1&rel=0&iv_load_policy=3&playsinline=1' + org, tr: 1, yt: m[1] }; if ((m = /drive\.google\.com\/file\/d\/([\w-]+)/.exec(s))) return { src: 'https://drive.google.com/file/d/' + m[1] + '/preview' }; if ((m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(s))) return { src: 'https://player.vimeo.com/video/' + m[1] + '?api=1', tr: 2 }; return null; }
function dtVidHtml(em, idAttr, title) {
  if (!em) return '';
  if (em.yt) return '<div class="dtx-vid"><iframe' + (idAttr ? ' id="' + idAttr + '"' : '') + ' data-src="' + esc(em.src + '&autoplay=1') + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen title="' + esc(title) + '"></iframe><button type="button" class="dtx-vcover" aria-label="Phát video" style="background-image:url(\'https://i.ytimg.com/vi/' + esc(em.yt) + '/hqdefault.jpg\')" onclick="var f=this.previousElementSibling;if(f&&!f.src)f.src=f.getAttribute(\'data-src\');this.remove()"><span class="dtx-vplay">' + ni('play', 28) + '</span></button></div>';
  return '<div class="dtx-vid"><iframe' + (idAttr ? ' id="' + idAttr + '"' : '') + ' src="' + esc(em.src) + '" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen title="' + esc(title) + '"></iframe></div>';
}
function dtSteps(k) { var o = []; (k.ch || []).forEach(function (c, ci) { (c.bai || []).forEach(function (b, bi) { o.push({ t: 'b', b: b, ci: ci, bi: bi }); dtTAt(k, 'bai', b.id).forEach(function (x) { o.push({ t: 'kt', x: x, lv: 'bai', ci: ci }); }); }); dtTAt(k, 'chuong', c.id).forEach(function (x) { o.push({ t: 'kt', x: x, lv: 'chuong', ci: ci }); }); }); dtTAt(k, 'khoa').forEach(function (x) { o.push({ t: 'kt', x: x, lv: 'khoa', ci: -1 }); }); if (k.cd && k.cd.hk && k.cd.hk.xn && k.cd.hk.xn.on) o.push({ t: 'xn' }); o.push({ t: 'end' }); return o; }
function dtStepOk(st, k, s, e) { var r = e.r; if (s.t === 'b') return r.bai.indexOf(s.b.id) >= 0; if (s.t === 'kt') { var x = r.tests[s.x.id]; return x && !x.wait && x.pct >= dtNeedA(k, s.lv) ? 1 : x && x.wait ? 'w' : 0; } if (s.t === 'xn') return !!r.xn; return e.st === 'dat'; }
/* 16/11/2026: phần chào mừng ở trang Học (giao diện máy tính) */
function dtWelcome(st, ten, cty) {
  var ks = st.dt.kh || [], n = { dat: 0, can: 0, bb: 0 }; ks.forEach(function (k) { var e = dtEv(st, k); if (e.st === 'dat') n.dat++; else n.can++; if (k.cd && k.cd.bb && e.st !== 'dat') n.bb++; });
  var pct = ks.length ? Math.round(n.dat * 100 / ks.length) : 0, ctyN = String(cty || '').replace(/^Công ty\s+(TNHH|CP|Cổ phần)\s+/i, '');
  return '<section class="dtw"><div class="dtw-tx"><span class="ey">Đào tạo nội bộ · ' + esc(ctyN) + '</span><h2>' + nbw('Chào mừng ' + esc(givenOf(ten)) + ' đến với hệ thống đào tạo nội bộ') + '</h2>' +
    '<p>' + nbw('Nơi công ty gửi tới bạn những khóa học cần cho công việc: hội nhập, quy trình, kỹ năng. Học lúc nào rảnh, trên máy tính hay điện thoại đều được, tiến độ tự lưu.') + '</p>' +
    '<div class="dtw-st"><span><b>' + ks.length + '</b>khóa được\u00a0giao</span><span><b>' + n.dat + '</b>đã hoàn\u00a0thành</span><span><b>' + n.can + '</b>cần hoàn\u00a0thành</span>' + (n.bb ? '<span class="w"><b>' + n.bb + '</b>bắt buộc chưa\u00a0xong</span>' : '') + '</div></div>' +
    '<div class="dtw-art" aria-hidden="true"><svg viewBox="0 0 260 200"><circle cx="150" cy="96" r="84" fill="#fff" opacity=".1"/><circle cx="150" cy="96" r="56" fill="#fff" opacity=".1"/>' +
    '<path d="M64 132 L150 108 L236 132 L236 176 L150 152 L64 176Z" fill="#fff" opacity=".22"/><path d="M78 70 C110 60 136 64 150 76 L150 154 C136 142 110 138 78 148Z" fill="#F7F2E3"/><path d="M222 70 C190 60 164 64 150 76 L150 154 C164 142 190 138 222 148Z" fill="#fff"/>' +
    '<g fill="none" stroke="#B9CDB4" stroke-width="2.4" stroke-linecap="round"><path d="M92 88 C108 84 124 85 138 92"/><path d="M92 102 C108 98 124 99 138 106"/><path d="M92 116 C108 112 124 113 138 120"/></g><g fill="none" stroke="#C9D7E8" stroke-width="2.4" stroke-linecap="round"><path d="M162 92 C176 85 192 84 208 88"/><path d="M162 106 C176 99 192 98 208 102"/></g>' +
    '<path d="M150 22 L196 40 L150 58 L104 40Z" fill="#2B3A55"/><path d="M122 47 V62 C134 72 166 72 178 62 V47 L150 58Z" fill="#33476A"/><path d="M196 40 V64" stroke="#F2C14E" stroke-width="3"/><circle cx="196" cy="67" r="5" fill="#F2C14E"/>' +
    '<g fill="#F2C14E"><path d="M48 52 l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/><path d="M234 26 l3 6 6 3-6 3-3 6-3-6-6-3 6-3z"/></g></svg>' +
    '<div class="dtw-ring" style="--p:' + pct + '"><b>' + pct + '%</b><small>hoàn thành</small></div></div></section><div class="nvx-sec dtw-h">Khóa học của bạn</div>';
}
function dtMyStats(st) {
  var kh = (st.dt && st.dt.kh) || [], done = 0, mins = 0, pts = 0;
  var tlMap = { phut: 1, gio: 60, buoi: 120, ngay: 480 };
  kh.forEach(function (k) {
    var e = dtEv(st, k), r = e.r || {};
    var t80 = Object.keys(r.tests || {}).filter(function (id) { var x = r.tests[id]; return x && !x.wait && x.pct >= 80; }).length;
    pts += (r.bai || []).length * 10 + t80 * 20 + (e.st === 'dat' ? 50 : 0);
    if (e.st === 'dat') { done++; if (k.tl && k.tl.n) mins += (+k.tl.n || 0) * (tlMap[k.tl.dv] || 1); }
  });
  var durTxt = mins >= 60 ? Math.round(mins / 6) / 10 + ' giờ' : mins + ' phút';
  return { done: done, total: kh.length, mins: mins, durTxt: durTxt, pts: pts };
}
function dtCertDraw(st, k, e, cb) {
  var ten = String((st.hs && st.hs.ten) || (st.me && st.me.ten) || '').trim();
  var pb = (st.hs && st.hs.pb) || (st.ho_so && st.ho_so.pb) || '';
  var ngay = e.r && (e.r.xong || e.r.xn) ? vnD(e.r.xong || e.r.xn) : vnD(isoVN0(st.now));
  var kTen = String(k.ten || ''), kLines = [kTen];
  if (kTen.length > 40) {
    var mid = kTen.lastIndexOf(' ', 42); if (mid < 16) mid = 40;
    kLines = [kTen.slice(0, mid).trim(), kTen.slice(mid).trim()];
  }
  var img = new Image();
  img.onload = function () {
    var w = img.naturalWidth || 1024, h = img.naturalHeight || 724;
    var sc = 2, cv = document.createElement('canvas');
    cv.width = w * sc; cv.height = h * sc;
    var ctx = cv.getContext('2d');
    ctx.scale(sc, sc);
    ctx.drawImage(img, 0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    // Tên nhân sự
    ctx.font = 'italic 700 46px "Times New Roman", Georgia, serif';
    ctx.fillStyle = '#D9681F';
    ctx.fillText(ten, w / 2, 326);
    // Mã NV
    ctx.font = '500 16px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#636A5F';
    ctx.fillText('Mã NV: ' + st.me.ma + (pb ? ' · ' + pb : ''), w / 2, 364);
    // Tên khóa học
    ctx.font = '700 24px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#1F2933';
    if (kLines.length > 1) {
      ctx.fillText(kLines[0], w / 2, 452);
      ctx.fillText(kLines[1], w / 2, 486);
    } else {
      ctx.fillText(kLines[0], w / 2, 466);
    }
    // Ngày hoàn thành
    ctx.font = '700 19px "Be Vietnam Pro", system-ui, sans-serif';
    ctx.fillStyle = '#1F2933';
    ctx.fillText(ngay, 314, 602);
    cb(cv.toDataURL('image/png'));
  };
  img.src = '/chung-nhan-bg.jpg';
}
function dtOpenCert(st, id) {
  var k = ((st.dt && st.dt.kh) || []).filter(function (y) { return y.id === id; })[0];
  if (!k || typeof window.openSheet !== 'function') return;
  var e = dtEv(st, k);
  window.openSheet('Chứng nhận hoàn thành', '<div id="dt-cert-box"><div class="nvx-empty">Đang tạo chứng nhận…</div></div><div class="dtx-cert-act"><button type="button" class="btn" id="dt-cert-pr">In chứng nhận</button><button type="button" class="btn pri" id="dt-cert-dl" disabled>Tải ảnh (PNG)</button></div>', 'full');
  dtCertDraw(st, k, e, function (url) {
    var box = $('#dt-cert-box'), pr = $('#dt-cert-pr'), dl = $('#dt-cert-dl');
    if (box) box.innerHTML = '<img class="dtx-cert-svg" src="' + url + '" alt="Chứng nhận hoàn thành">';
    if (pr) pr.onclick = function () { window.print(); };
    if (dl) { dl.disabled = false; dl.onclick = function () { var a = document.createElement('a'); a.download = 'chung-nhan-' + id + '.png'; a.href = url; a.click(); }; }
  });
}
function dtShareUrl(khId, baiId) {
  var base = (typeof location !== 'undefined' && /^https?:/.test(location.origin || '')) ? location.origin : '';
  return base + '/?tab=hoc&kh=' + encodeURIComponent(khId) + (baiId ? '&bai=' + encodeURIComponent(baiId) : '');
}
function dtCopyLink(btn, khId, baiId) {
  var url = dtShareUrl(khId, baiId), old = btn ? btn.innerHTML : '';
  var done = function (ok) {
    if (!btn) return;
    btn.classList.toggle('ok', ok);
    btn.textContent = ok ? '✓ Đã sao chép link' : 'Không sao chép được';
    setTimeout(function () { if (btn.isConnected) { btn.classList.remove('ok'); btn.innerHTML = old; } }, 2200);
  };
  var fb = function () {
    var ta = document.createElement('textarea'); ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(true); } catch (e) { done(false); }
    ta.remove();
  };
  try { if (navigator.clipboard && window.isSecureContext !== false) navigator.clipboard.writeText(url).then(function () { done(true); }, fb); else fb(); } catch (e) { fb(); }
}
function dtFindStepByBai(k, baiId) {
  if (!k || !baiId) return -1;
  var steps = dtSteps(k);
  for (var i = 0; i < steps.length; i++) {
    var s = steps[i];
    if ((s.t === 'b' && s.b && s.b.id === baiId) || (s.t === 'kt' && s.x && s.x.id === baiId)) return i;
  }
  return -1;
}
function dtClearDeepLink() {
  NVT.dtBai = '';
  try { sessionStorage.removeItem('nv-dtk'); sessionStorage.removeItem('nv-dtbai'); } catch (e) { }
}
function dtSheetBody(st) {
  dtLoadV(st);
  var D = st.dt || { kh: [] }, K = NVT.dtK ? (D.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0] : null;
  if (NVT.dtK && !K) {
    var openMatch = (st.dt_open || []).filter(function (k) { return k.id === NVT.dtK; })[0];
    if (openMatch) return '<div class="nvx-empty">Đang mở khóa học <b>' + esc(openMatch.ten) + '</b>…</div>';
    NVT.dtErr = 'Không tìm thấy khóa học được chia sẻ hoặc bạn chưa được phân công tham gia khóa học này.';
    NVT.dtK = null; NVT.dtI = -1; dtClearDeepLink();
  }
  if (K && NVT.dtBai) {
    var idxBai = dtFindStepByBai(K, NVT.dtBai);
    if (idxBai >= 0) NVT.dtI = idxBai;
    else { NVT.dtI = -1; NVT.dtErr = 'Bài học được chia sẻ không còn tồn tại trong khóa học này.'; }
    dtClearDeepLink();
  } else if (K) {
    dtClearDeepLink();
  }
  var errBanner = NVT.dtErr ? '<div class="msg inf dtx-msg" style="margin-bottom:12px">' + esc(NVT.dtErr) + '</div>' : '';
  NVT.dtErr = '';
  if (!K) {
    var sub = NVT.dtSub || 'mine', openL = st.dt_open || [];
    var tabs = '<div class="dtx-tabs">' +
      '<button type="button" class="' + (sub === 'mine' ? 'on' : '') + '" data-dtsubtab="mine">Khóa của tôi' + ((D.kh || []).length ? '<em>' + (D.kh || []).length + '</em>' : '') + '</button>' +
      '<button type="button" class="' + (sub === 'open' ? 'on' : '') + '" data-dtsubtab="open">Khám phá' + (openL.length ? '<em>' + openL.length + '</em>' : '') + '</button>' +
      '<button type="button" class="' + (sub === 'rank' ? 'on' : '') + '" data-dtsubtab="rank">Vinh danh</button></div>';
    if (sub === 'open') {
      if (!openL.length) return errBanner + tabs + '<div class="nvx-empty">Hiện chưa có khóa học tự chọn nào mới. Tất cả khóa học mở bạn đã đăng ký hoặc chưa có khóa mới.</div>';
      return errBanner + tabs + '<p class="dtx-lead">Các khóa học tự chọn do công ty mở để bạn chủ động nâng cao năng lực.</p><div class="dtx-list">' + openL.map(function (k) {
        return '<div class="dtx-card"><span class="dcv" style="' + (k.bia ? 'background-image:url(\'' + esc(k.bia) + '\')' : 'background:linear-gradient(135deg,' + (k.mau_c || '#3F6B35') + ',#9DBB86)') + '">' + (k.bia ? '' : '<b>' + esc(k.ten) + '</b>') + '</span><span class="dbd"><span class="tg"><span class="dpl inf">Tự chọn</span></span><b>' + esc(k.ten) + '</b><small>' + [(k.ch || []).length + ' chương · ' + dtLsA(k).length + ' bài', k.tl && k.tl.n ? k.tl.n + ' ' + ({ phut: 'phút', gio: 'giờ', buoi: 'buổi', ngay: 'ngày' })[k.tl.dv] : '', k.gv].filter(Boolean).map(esc).join(' · ') + '</small><div class="dtx-enr"><span class="small muted">Học tự do, tiến độ tự lưu</span><button type="button" class="btn sm pri" data-dtenroll="' + esc(k.id) + '">Đăng ký học</button></div></span></div>';
      }).join('') + '</div>';
    }
    if (sub === 'rank') {
      var rk = NVT.dtRank;
      if (!rk) return tabs + '<div class="nvx-empty">Đang tải bảng vinh danh…</div>';
      var me = rk.me || { rank: 0, pts: 0, courses: 0, lessons: 0 };
      return tabs + '<div class="dtx-rank-me"><div><b>' + (me.rank ? 'Hạng #' + me.rank : 'Chưa có hạng') + ' · ' + me.pts + ' điểm</b><small>' + me.courses + ' khóa xong · ' + me.lessons + ' bài học · (+10đ/bài, +50đ/khóa, +20đ bài thi ≥ 80%)</small></div></div>' +
        (rk.top && rk.top.length ? '<div class="dtx-rk">' + rk.top.map(function (x, idx) {
          var pos = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : '#' + (idx + 1);
          return '<div class="dtx-rki' + (x.ma === st.me.ma ? ' me' : '') + '"><span class="pos">' + pos + '</span><span class="tx"><b>' + esc(x.ten) + (x.ma === st.me.ma ? ' (Bạn)' : '') + '</b><small>' + (x.pb ? esc(x.pb) + ' · ' : '') + x.courses + ' khóa · ' + x.lessons + ' bài</small></span><span class="pts">' + x.pts + ' đ</span></div>';
        }).join('') + '</div>' : '<div class="nvx-empty">Chưa có dữ liệu điểm học tập. Hãy hoàn thành bài học đầu tiên để ghi danh!</div>');
    }
    var ltHtml = '';
    if (st.dt_lt && st.dt_lt.length) {
      var khById = {}; (D.kh || []).forEach(function (k) { khById[k.id] = k; });
      (st.dt_open || []).forEach(function (k) { if (!khById[k.id]) khById[k.id] = Object.assign({ _open: 1 }, k); });
      ltHtml = '<div class="dtx-sec" style="margin-top:4px">Lộ trình học tập của bạn</div><div class="dtx-lt-wrap">' + st.dt_lt.map(function (p) {
        var valid = (p.kh || []).filter(function (id) { return !!khById[id]; });
        var doneN = valid.filter(function (id) { return !khById[id]._open && dtEv(st, khById[id]).st === 'dat'; }).length;
        return '<div class="dtx-lt-card"><div class="dtx-lt-hd"><b>' + esc(p.ten) + '</b><span class="dpl ' + (doneN === valid.length && valid.length ? 'ok' : 'inf') + '">' + doneN + '/' + valid.length + ' khóa</span></div>' +
          (p.mo_ta ? '<small class="muted">' + esc(p.mo_ta) + '</small>' : '') +
          '<div class="dtx-lt-steps">' + (p.kh || []).map(function (id, idx) {
            var kk = khById[id]; if (!kk) return '<span class="dtx-lt-st off">' + (idx + 1) + '. Khóa chưa mở</span>';
            var isDone = !kk._open && dtEv(st, kk).st === 'dat';
            var attr = kk._open ? 'data-dtenroll="' + esc(id) + '"' : 'data-dtk="' + esc(id) + '"';
            return '<button type="button" class="dtx-lt-st' + (isDone ? ' ok' : '') + '" ' + attr + '>' + (isDone ? '✓ ' : (idx + 1) + '. ') + esc(kk.ten) + '</button>';
          }).join('') + '</div></div>';
      }).join('') + '</div>';
    }
    if (!(D.kh || []).length && !ltHtml) return errBanner + tabs + '<div class="nvx-empty">Bạn chưa được giao khóa học nào. Bấm sang tab <b>Khám phá</b> để tự đăng ký khóa học mở.</div>';
    return errBanner + tabs + ltHtml + '<p class="dtx-lead">Chương trình học tập nội bộ dành cho bạn. Học trên điện thoại hay máy tính đều được – tiến độ tự lưu.</p><div class="dtx-list">' + (D.kh || []).map(function (k) {
      var e = dtEv(st, k), s = DTST[e.st];
      return '<div class="dtx-card" data-dtk="' + esc(k.id) + '" role="button" tabindex="0"><span class="dcv" style="' + (k.bia ? 'background-image:url(\'' + esc(k.bia) + '\')' : 'background:linear-gradient(135deg,' + (k.mau_c || '#3F6B35') + ',#9DBB86)') + '">' + (k.bia ? '' : '<b>' + esc(k.ten) + '</b>') + '</span><span class="dbd"><span class="tg"><span class="dpl ' + s[1] + '">' + s[0] + '</span>' + (k.enrolled ? '<span class="dpl inf">Tự đăng ký</span>' : '') + (k.cd && k.cd.bb ? '<span class="dpl warn">Bắt buộc</span>' : '') + (k.due && e.st !== 'dat' ? '<span class="dd' + (/quá/.test(dtDue(st, k)) ? ' late' : '') + '">' + dtDue(st, k) + '</span>' : '') + '</span><b>' + esc(k.ten) + '</b><small>' + [(k.ch || []).length + ' chương · ' + dtLsA(k).length + ' bài', k.tl && k.tl.n ? k.tl.n + ' ' + ({ phut: 'phút', gio: 'giờ', buoi: 'buổi', ngay: 'ngày' })[k.tl.dv] : '', k.gv].filter(Boolean).map(esc).join(' · ') + '</small><span class="bar"><i style="width:' + e.prog + '%"></i></span><small>' + e.prog + '% bài học' + (e.fPct != null && e.st !== 'cho' ? ' · điểm ' + dtFmtA(k, e.fPct) : '') + '</small>' + (e.st === 'dat' ? '<div style="margin-top:8px"><button type="button" class="btn sm" data-dtcert="' + esc(k.id) + '">Xem chứng nhận</button></div>' : '') + '</span></div>';
    }).join('') + '</div>';
  }
  var e = dtEv(st, K), steps = dtSteps(K), d = K.cd || {};
  if (NVT.dtI == null || NVT.dtI < 0) {
    var nx = steps.filter(function (s) { return dtStepOk(st, K, s, e) !== 1 && s.t !== 'end'; })[0], nxi = nx ? steps.indexOf(nx) : steps.length - 1;
    var ol = (K.ch || []).map(function (c, ci) {
      var items = steps.map(function (s, i) { return { s: s, i: i }; }).filter(function (x) { return x.s.ci === ci; });
      return '<div class="dtx-ch"><div class="h"><span class="n">' + (ci + 1) + '</span><b>' + esc(c.t) + '</b></div>' + (c.mo ? '<p>' + esc(c.mo) + '</p>' : '') + items.map(function (x) { var ok = dtStepOk(st, K, x.s, e), s = x.s; return '<button type="button" class="dtx-it' + (ok === 1 ? ' ok' : '') + '" data-dti="' + x.i + '">' + ni(ok === 1 ? 'okc' : s.t === 'kt' ? 'quiz' : s.b.loai === 'video' ? 'play' : s.b.loai === 'link' ? 'link' : 'form', 17) + '<span>' + esc(s.t === 'kt' ? s.x.ten : (s.ci + 1) + '.' + (s.bi + 1) + ' ' + s.b.t) + (s.t === 'b' && s.b.ph ? '<small>' + DTB[s.b.loai] + ' · ' + s.b.ph + ' phút</small>' : s.t === 'kt' ? '<small>Bài kiểm tra · ' + s.x.cau.length + ' câu' + (ok === 'w' ? ' · chờ chấm' : '') + '</small>' : '<small>' + DTB[s.b.loai] + '</small>') + '</span></button>'; }).join('') + '</div>';
    }).join('') + steps.map(function (s, i) { return { s: s, i: i }; }).filter(function (x) { return x.s.ci === -1 || x.s.t === 'xn'; }).map(function (x) { var ok = dtStepOk(st, K, x.s, e); return '<button type="button" class="dtx-it fin' + (ok === 1 ? ' ok' : '') + '" data-dti="' + x.i + '">' + ni(ok === 1 ? 'okc' : x.s.t === 'xn' ? 'sign' : 'quiz', 17) + '<span>' + (x.s.t === 'xn' ? 'Xác nhận cuối khóa' : esc(x.s.x.ten) + '<small>Cuối khóa · ' + x.s.x.cau.length + ' câu' + (x.s.x.tg ? ' · ' + x.s.x.tg + ' phút' : '') + (ok === 'w' ? ' · chờ chấm' : '') + '</small>') + '</span></button>'; }).join('');
    var em = K.vid ? dtEmb(K.vid) : null;
    return errBanner + '<div class="dtx-top" style="margin-bottom:4px"><button type="button" class="dtx-back" data-dtk="">' + ni('back', 16) + 'Khóa học của bạn</button><button type="button" class="dtx-shbtn" data-dtshare="' + esc(K.id) + '">' + ni('link', 14) + 'Chia sẻ khóa</button></div>' +
      (K.bia ? '<div class="dtx-cov" style="background-image:url(\'' + esc(K.bia) + '\')"></div>' : '') + '<h2 class="dtx-t">' + esc(K.ten) + '</h2>' +
      '<div class="dtx-meta">' + [K.tl && K.tl.n ? ni('clock', 14) + K.tl.n + ' ' + ({ phut: 'phút', gio: 'giờ', buoi: 'buổi', ngay: 'ngày' })[K.tl.dv] : '', K.gv ? ni('user', 14) + esc(K.gv) : '', K.due ? ni('cal', 14) + 'Hạn ' + vnD(K.due) + ' (' + dtDue(st, K) + ')' : ''].filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div>' +
      '<div class="dtx-prog"><div class="r"><span class="dpl ' + DTST[e.st][1] + '">' + DTST[e.st][0] + '</span><b>' + e.prog + '%</b></div><span class="bar"><i style="width:' + e.prog + '%"></i></span>' + (e.st === 'cho' ? '<p class="dtx-note">Bạn đã làm xong. Câu tự luận đang chờ người quản lý chấm – kết quả sẽ hiện ở đây.</p>' : e.st === 'dat' ? '<button type="button" class="btn pri dtx-go" data-dtcert="' + esc(K.id) + '">Xem chứng nhận hoàn thành</button>' : '<button type="button" class="btn pri dtx-go" data-dti="' + nxi + '">' + ni('play', 17) + (e.st === 'chua' ? 'Bắt đầu học' : 'Học tiếp') + '</button>') + '</div>' +
      dtVidHtml(em, '', 'Video giới thiệu') +
      (K.gt ? '<div class="dtx-md">' + dtRenderA(st, K, K.gt) + '</div>' : '') +
      ((K.lt || []).length ? '<div class="dtx-sec">Học xong bạn sẽ</div><ul class="dtx-ben">' + K.lt.map(function (x) { return '<li>' + ni('okc', 16) + '<span>' + esc(x) + '</span></li>'; }).join('') + '</ul>' : '') +
      '<div class="dtx-sec">Nội dung khóa học</div>' + ol;
  }
  var i = Math.min(NVT.dtI, steps.length - 1), s = steps[i], nav = function (extra) { var p = i - 1, n = i + 1; return '<div class="dtx-foot">' + (p >= 0 ? '<button type="button" class="btn" data-dti="' + p + '">' + ni('back', 15) + 'Trước</button>' : '<span></span>') + (extra || '') + (n < steps.length ? '<button type="button" class="btn pri" data-dti="' + n + '">' + (steps[n].t === 'kt' ? 'Làm bài kiểm tra' : steps[n].t === 'end' ? 'Xem kết quả' : 'Tiếp') + ni('go', 15) + '</button>' : '') + '</div>'; };
  var top = '<div class="dtx-top"><button type="button" class="dtx-back" data-dti="-1">' + ni('back', 16) + 'Nội dung khóa</button><span class="dtx-pc">' + e.prog + '%</span></div><span class="bar dtx-tb"><i style="width:' + e.prog + '%"></i></span>';
  if (s.t === 'b') {
    var b = s.b, done = e.r.bai.indexOf(b.id) >= 0, em2 = b.loai === 'video' ? dtEmb(b.url) : null, body = '', act = '';
    if (b.loai === 'video') { body = em2 ? dtVidHtml(em2, 'dtx-vf', b.t) + (em2.tr && !done ? '<div class="dtx-vp" id="dtx-vp"><span class="bar"><i style="width:' + Math.round((NVT.dtV[b.id] || 0) * 100) + '%"></i></span><small>Đã xem ' + Math.round((NVT.dtV[b.id] || 0) * 100) + '% · xem đủ ' + ((d.hb || {}).vid || 0) + '% để hoàn thành bài</small></div>' : '') : b.url ? '<a class="btn pri" href="' + esc(b.url) + '" target="_blank" rel="noopener">' + ni('play', 16) + 'Mở video</a>' : '<div class="dtx-ph">' + ni('play', 30) + '<b>Video sẽ sớm có</b><small>Phòng nhân sự đang cập nhật link video cho bài này.</small></div>'; if (!done && (!em2 || !em2.tr)) act = '<button type="button" class="btn" data-dtmark="' + esc(b.id) + '">' + ni('okc', 15) + 'Đã xem xong</button>'; }
    if (b.loai === 'link') { body = b.url ? '<a class="dtx-lnk" href="' + esc(b.url) + '" target="_blank" rel="noopener" data-dtopen="' + esc(b.id) + '">' + ni('link', 20) + '<span><b>' + esc(b.t) + '</b><small>Bấm để mở tài liệu</small></span>' + ni('go', 16) + '</a>' : '<div class="dtx-ph">' + ni('link', 28) + '<b>Tài liệu sẽ sớm có</b><small>Phòng nhân sự đang cập nhật link tài liệu.</small></div>'; if (!done && ((d.hb || {}).link === 'xn' || !b.url)) act = '<button type="button" class="btn" data-dtmark="' + esc(b.id) + '">' + ni('okc', 15) + 'Đã xem xong</button>'; }
    if (b.loai === 'doc' && !done) { if ((d.hb || {}).doc === 'mo') NVT.dtAuto = b.id; else act = '<button type="button" class="btn" data-dtmark="' + esc(b.id) + '">' + ni('okc', 15) + 'Tôi đã đọc xong</button>'; }
    var qaBox = '<div class="dtx-qa" id="dtx-qa"><div class="dtx-sec" style="margin:0 0 6px">Hỏi đáp & Thảo luận</div><div class="dtx-qa-form"><input type="text" id="dtx-qa-in" maxlength="1000" placeholder="Đặt câu hỏi hoặc chia sẻ thảo luận về bài học…"><button type="button" class="btn sm pri" id="dtx-qa-send">Gửi</button></div><div id="dtx-qa-list"><small class="muted">Đang tải thảo luận…</small></div></div>';
    return top + '<div class="dtx-vh"><div class="dtx-vh-r"><small>Chương ' + (s.ci + 1) + ' · Bài ' + (s.ci + 1) + '.' + (s.bi + 1) + ' · ' + DTB[b.loai] + (b.ph ? ' · ' + b.ph + ' phút' : '') + '</small><button type="button" class="dtx-shbtn" data-dtshare="' + esc(K.id) + '" data-dtshareb="' + esc(b.id) + '">' + ni('link', 14) + 'Chia sẻ bài</button></div><h2>' + esc(b.t) + '</h2>' + (done ? '<span class="dpl ok">' + ni('check', 12) + 'Đã xong</span>' : '') + '</div>' + body + (b.html ? '<div class="dtx-md">' + dtRenderA(st, K, b.html) + '</div>' : '') + qaBox + nav(act);
  }
  if (s.t === 'kt') {
    var x = s.x, tr = e.r.tests[x.id], nd = dtNeedA(K, s.lv), lanMax = +d.lan || 0, lan = tr ? tr.lan || 1 : 0, thr = String((s.lv === 'khoa' ? (d.hk || {}).kt : (d.hb || {}).kt) || 0).replace('.', ',') + '/' + (d.thang || 10);
    var hd = '<div class="dtx-vh"><div class="dtx-vh-r"><small>' + (s.lv === 'khoa' ? 'Cuối khóa' : s.lv === 'chuong' ? 'Cuối chương ' + (s.ci + 1) : 'Sau bài học') + ' · ' + x.cau.length + ' câu' + (x.tg ? ' · ' + x.tg + ' phút' : '') + ' · đạt từ ' + thr + '</small><button type="button" class="dtx-shbtn" data-dtshare="' + esc(K.id) + '" data-dtshareb="' + esc(x.id) + '">' + ni('link', 14) + 'Chia sẻ bài</button></div><h2>' + esc(x.ten) + '</h2></div>';
    if (tr && !NVT.dtRedo) {
      var cls = tr.wait ? 'wait' : tr.pct >= nd ? 'ok' : 'bad', can = !tr.wait && tr.pct < nd && (!lanMax || lan < lanMax);
      return top + hd + '<div class="dtx-score ' + cls + '"><b>' + (tr.wait ? 'Chờ chấm' : dtFmtA(K, tr.pct)) + '</b><span>' + (tr.wait ? 'Phần trắc nghiệm đã chấm; câu tự luận chờ người quản lý chấm – kết quả hiện ở đây khi có.' : (tr.pct >= nd ? 'Đạt – giỏi lắm!' : 'Chưa đạt – xem lại bài rồi làm lại nhé.')) + '<small>Lần làm ' + lan + (lanMax ? '/' + lanMax : '') + (tr.nx ? ' · Nhận xét: ' + esc(tr.nx) : '') + '</small></span></div>' + (NVT.dtDap && NVT.dtDap[x.id] && tr.ans ? dtReviewA(x, tr.ans, NVT.dtDap[x.id]) : '') + nav(can ? '<button type="button" class="btn" data-dtredo="1">Làm lại</button>' : '');
    }
    var A = NVT.dtA[x.id] = NVT.dtA[x.id] || {};
    return top + hd + (x.tg ? '<div class="dtx-timer" id="dtx-tm"></div>' : '') + '<div class="dtx-qz">' + x.cau.map(function (q, qi) {
      return '<div class="dtx-q"><div class="qh"><b>Câu ' + (qi + 1) + '.</b> ' + esc(q.hoi) + ' <small>(' + (q.loai === 'nhieu' ? 'chọn nhiều đáp án' : q.loai === 'mot' ? 'chọn 1' : 'tự luận') + ' · ' + (q.diem || 1) + ' điểm)</small></div>' +
        (q.loai === 'tl' ? '<textarea rows="3" data-dta="' + esc(q.id) + '" placeholder="Viết câu trả lời của bạn…">' + esc(A[q.id] || '') + '</textarea>' : (q.pa || []).map(function (p, j) { return '<label class="dtx-op"><input type="' + (q.loai === 'mot' ? 'radio' : 'checkbox') + '" name="q' + esc(q.id) + '" data-dtq="' + esc(q.id) + '" value="' + j + '"' + ((A[q.id] || []).indexOf(j) >= 0 ? ' checked' : '') + '><span>' + String.fromCharCode(65 + j) + '. ' + esc(p) + '</span></label>'; }).join('')) + '</div>';
    }).join('') + '</div>' + '<div class="dtx-foot"><button type="button" class="btn" data-dti="' + Math.max(0, i - 1) + '">' + ni('back', 15) + 'Trước</button><button type="button" class="btn pri" data-dtsub="' + esc(x.id) + '">Nộp bài</button></div>';
  }
  if (s.t === 'xn') return top + '<div class="dtx-vh"><small>Bước cuối</small><h2>Xác nhận cuối khóa</h2></div><label class="dtx-xn"><input type="checkbox" id="dtx-xn"' + (e.r.xn ? ' checked disabled' : '') + '><span>' + esc(((d.hk || {}).xn || {}).nd || '') + '</span></label>' + (e.r.xn ? '<p class="small muted">Đã xác nhận ngày ' + vnD(e.r.xn) + '.</p>' : '<button type="button" class="btn pri" id="dtx-xnok" disabled>Xác nhận</button>') + nav();
  var ok = e.st === 'dat', fin = dtTAt(K, 'khoa');
  return top + '<div class="dtx-end">' + ni(ok ? 'okc' : 'clock', 48) + '<h2>' + (ok ? 'Chúc mừng bạn đã hoàn thành khóa học!' : e.st === 'cho' ? 'Đang chờ chấm bài tự luận' : 'Còn chút nữa thôi') + '</h2>' +
    '<ul class="dtx-cond"><li class="' + (e.prog >= ((d.hk || {}).pct || 0) ? 'ok' : '') + '">Hoàn thành ' + e.prog + '% bài học (cần ' + ((d.hk || {}).pct || 0) + '%)</li>' + (fin.length ? '<li class="' + (e.st !== 'cho' && e.fPct != null && e.fPct >= dtNeedA(K, 'khoa') ? 'ok' : e.st === 'cho' ? 'w' : '') + '">Bài kiểm tra cuối khóa: ' + (e.fPct != null ? (e.st === 'cho' ? 'chờ chấm' : dtFmtA(K, e.fPct)) : 'chưa làm') + ' (cần ' + String((d.hk || {}).kt || 0).replace('.', ',') + '/' + (d.thang || 10) + ')</li>' : '') + ((d.hk || {}).xn && d.hk.xn.on ? '<li class="' + (e.r.xn ? 'ok' : '') + '">Xác nhận cuối khóa</li>' : '') + '</ul>' +
    '<div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">' + (ok ? '<button type="button" class="btn pri" data-dtcert="' + esc(K.id) + '">Xem chứng nhận</button>' : '') + '<button type="button" class="btn ' + (ok ? '' : 'pri') + '" data-dti="-1">Về nội dung khóa</button></div></div>';
}
function dtReviewA(x, ans, dap) { return '<div class="dtx-rv">' + x.cau.map(function (q, qi) { if (q.loai === 'tl') return '<div class="it"><b>Câu ' + (qi + 1) + '.</b> ' + esc(q.hoi) + '<div class="tl">' + esc(ans[q.id] || '') + '</div><small class="w">Tự luận – chờ chấm</small></div>'; var a = (ans[q.id] || []).slice().sort().join(','), d = (dap[q.id] || []).slice().sort().join(','), ok = a === d; return '<div class="it ' + (ok ? 'ok' : 'bad') + '"><b>Câu ' + (qi + 1) + '.</b> ' + esc(q.hoi) + '<ul>' + (q.pa || []).map(function (p, j) { var my = (ans[q.id] || []).indexOf(j) >= 0, cr = (dap[q.id] || []).indexOf(j) >= 0; return '<li class="' + (cr ? 'cr' : my ? 'my' : '') + '">' + String.fromCharCode(65 + j) + '. ' + esc(p) + (cr ? ' ✓' : my ? ' ✗' : '') + '</li>'; }).join('') + '</ul></div>'; }).join('') + '</div>'; }
function dtSheetBind(st) {
  var b = dtB(); if (!b) return; clearInterval(NVT.dtTm);
  function syncShell() {
    if (b.id !== 'dt-b') return;
    b.classList.toggle('dtx-home', !NVT.dtK);
    var showW = !NVT.dtK && (!NVT.dtSub || NVT.dtSub === 'mine');
    document.querySelectorAll('.dtw, .dtw-h').forEach(function (el) { el.style.display = showW ? '' : 'none'; });
  }
  syncShell();
  function redraw(top) { var y = dtGY(); b.innerHTML = dtSheetBody(st); dtSheetBind(st); dtSY(top ? 0 : y); var hb = $('#dt-open'); if (hb) { var tmp = document.createElement('div'); tmp.innerHTML = dtHomeBtn(st); hb.innerHTML = tmp.firstChild.innerHTML; } }
  if (NVT.dtK && !(st.dt && st.dt.kh && st.dt.kh.some(function (k) { return k.id === NVT.dtK; }))) {
    var openTarget = (st.dt_open || []).filter(function (k) { return k.id === NVT.dtK; })[0];
    if (openTarget && NVT._dtEnrolling !== NVT.dtK) {
      NVT._dtEnrolling = NVT.dtK;
      api('/api/hoc-dang-ky', { kh: NVT.dtK }).then(function (j) {
        NVT._dtEnrolling = null;
        if (!j.ok) { NVT.dtErr = j.loi || 'Không mở được khóa học.'; NVT.dtK = null; NVT.dtI = -1; dtClearDeepLink(); redraw(1); return; }
        st.dt = st.dt || { v: 1, f: {}, kh: [] }; st.dt.kh = st.dt.kh || [];
        if (!st.dt.kh.some(function (k) { return k.id === j.kh.id; })) st.dt.kh.push(j.kh);
        st.dt_open = (st.dt_open || []).filter(function (k) { return k.id !== j.kh.id; });
        NVT.dtSub = 'mine'; NVT.dtK = j.kh.id;
        NVT.dtErr = 'Đã tự động đăng ký khóa học "' + j.kh.ten + '" để bạn vào học.';
        redraw(1);
      });
      return;
    }
  }
  b.querySelectorAll('[data-dtshare]').forEach(function (x) { x.onclick = function (ev) { ev.stopPropagation(); dtCopyLink(x, x.getAttribute('data-dtshare'), x.getAttribute('data-dtshareb') || ''); }; });
  function save(body, after, top) { return api('/api/hoc', body).then(function (j) { if (!j.ok) { dtMsg(j.loi || 'Chưa lưu được.'); var g = $('#sh-b .dtx-err'); return; } st.dt_kq = st.dt_kq || {}; st.dt_kq[body.kh] = j.kq; NVT.dtRank = null; if (after) after(j); redraw(top); }); }
  b.querySelectorAll('[data-dtsubtab]').forEach(function (x) { x.onclick = function () { NVT.dtSub = x.getAttribute('data-dtsubtab'); if (NVT.dtSub === 'rank' && !NVT.dtRank) { api('/api/hoc-vinh-danh').then(function (j) { if (j.ok) { NVT.dtRank = j; redraw(1); } }); } redraw(1); }; });
  if (NVT.dtSub === 'rank' && !NVT.dtRank && !NVT._dtRankReq) { NVT._dtRankReq = 1; api('/api/hoc-vinh-danh').then(function (j) { NVT._dtRankReq = 0; if (j.ok) { NVT.dtRank = j; redraw(1); } }); }
  b.querySelectorAll('[data-dtenroll]').forEach(function (x) { x.onclick = function (ev) { ev.stopPropagation(); var id = x.getAttribute('data-dtenroll'); x.disabled = true; x.textContent = 'Đang đăng ký…'; api('/api/hoc-dang-ky', { kh: id }).then(function (j) { if (!j.ok) { x.disabled = false; x.textContent = 'Đăng ký học'; dtMsg(j.loi || 'Không đăng ký được.'); return; } st.dt = st.dt || { v: 1, f: {}, kh: [] }; st.dt.kh = st.dt.kh || []; if (!st.dt.kh.some(function (k) { return k.id === id; })) st.dt.kh.push(j.kh); st.dt_open = (st.dt_open || []).filter(function (k) { return k.id !== id; }); NVT.dtSub = 'mine'; NVT.dtK = id; NVT.dtI = -1; redraw(1); }); }; });
  b.querySelectorAll('[data-dtcert]').forEach(function (x) { x.onclick = function (ev) { ev.stopPropagation(); dtOpenCert(st, x.getAttribute('data-dtcert')); }; });
  b.querySelectorAll('[data-dtk]').forEach(function (x) { x.onclick = function () { NVT.dtK = x.getAttribute('data-dtk') || null; NVT.dtI = -1; redraw(1); }; });
  b.querySelectorAll('[data-dti]').forEach(function (x) { x.onclick = function () { NVT.dtI = +x.getAttribute('data-dti'); NVT.dtRedo = false; redraw(1); }; });
  b.querySelectorAll('[data-dtmark]').forEach(function (x) { x.onclick = function () { x.disabled = true; save({ kh: NVT.dtK, loai: 'bai', id: x.getAttribute('data-dtmark') }); }; });
  b.querySelectorAll('[data-dtopen]').forEach(function (x) { x.addEventListener('click', function () { var K = (st.dt.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0]; if (K && ((K.cd || {}).hb || {}).link !== 'xn') setTimeout(function () { save({ kh: NVT.dtK, loai: 'bai', id: x.getAttribute('data-dtopen') }); }, 400); }); });
  if (NVT.dtAuto) { var au = NVT.dtAuto; NVT.dtAuto = null; save({ kh: NVT.dtK, loai: 'bai', id: au }); return; }
  b.querySelectorAll('[data-dta]').forEach(function (t) { t.oninput = function () { var x = (st.dt.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0], s = x && dtSteps(x)[NVT.dtI]; if (s && s.x) NVT.dtA[s.x.id][t.getAttribute('data-dta')] = t.value; }; });
  b.querySelectorAll('[data-dtq]').forEach(function (c) { c.onchange = function () { var x = (st.dt.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0], s = x && dtSteps(x)[NVT.dtI], q = c.getAttribute('data-dtq'); if (s && s.x) NVT.dtA[s.x.id][q] = Array.prototype.filter.call(b.querySelectorAll('[data-dtq="' + q + '"]'), function (y) { return y.checked; }).map(function (y) { return +y.value; }); }; });
  b.querySelectorAll('[data-dtredo]').forEach(function (x) { x.onclick = function () { var K = (st.dt.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0], s = dtSteps(K)[NVT.dtI]; NVT.dtA[s.x.id] = {}; NVT.dtRedo = true; redraw(1); }; });
  b.querySelectorAll('[data-dtsub]').forEach(function (x) { x.onclick = function () {
    var K = (st.dt.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0], t = (K.tests || []).filter(function (y) { return y.id === x.getAttribute('data-dtsub'); })[0], A = NVT.dtA[t.id] || {};
    var tm = $('#dtx-tm'), timeUp = tm && /0:00$/.test(tm.textContent), miss = t.cau.filter(function (q) { var a = A[q.id]; return q.loai === 'tl' ? !String(a || '').trim() : !(a || []).length; });
    if (miss.length && !timeUp) { dtMsg('Còn ' + miss.length + ' câu chưa trả lời: câu ' + miss.map(function (q) { return t.cau.indexOf(q) + 1; }).join(', ') + '.'); dtSY(0); return; }
    x.disabled = true; x.textContent = 'Đang chấm…';
    save({ kh: K.id, loai: 'kt', id: t.id, ans: A }, function (j) { NVT.dtDap = NVT.dtDap || {}; if (j.dap) NVT.dtDap[t.id] = j.dap; NVT.dtRedo = false; }, 1);
  }; });
  var xn = $('#dtx-xn'), xb = $('#dtx-xnok'); if (xn && xb) { xn.onchange = function () { xb.disabled = !xn.checked; }; xb.onclick = function () { xb.disabled = true; save({ kh: NVT.dtK, loai: 'xn' }); }; }
  var tmEl = $('#dtx-tm'); if (tmEl) { var K2 = (st.dt.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0], s2 = dtSteps(K2)[NVT.dtI], end = NVT.dtEnd = NVT.dtEnd && NVT.dtEndT === s2.x.id ? NVT.dtEnd : Date.now() + s2.x.tg * 60000; NVT.dtEndT = s2.x.id; var tick = function () { var r = Math.max(0, end - Date.now()); if (!document.body.contains(tmEl)) return clearInterval(NVT.dtTm); tmEl.textContent = 'Còn ' + Math.floor(r / 60000) + ':' + pad(Math.floor(r % 60000 / 1000)); if (!r) { clearInterval(NVT.dtTm); var sb = $('[data-dtsub]'); if (sb) sb.click(); } }; tick(); NVT.dtTm = setInterval(tick, 1000); }
  var qaEl = $('#dtx-qa');
  if (qaEl && NVT.dtK && NVT.dtI >= 0) {
    var qK = (st.dt && st.dt.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0];
    var qS = qK && dtSteps(qK)[NVT.dtI];
    if (qS && qS.t === 'b') {
      var qKey = qK.id + '|' + qS.b.id;
      NVT.dtQa = NVT.dtQa || {};
      var renderQa = function () {
        var lstEl = $('#dtx-qa-list'); if (!lstEl) return;
        var items = NVT.dtQa[qKey] || [];
        var roots = items.filter(function (x) { return !x.parent; }), reps = {};
        items.filter(function (x) { return x.parent; }).forEach(function (x) { (reps[x.parent] = reps[x.parent] || []).push(x); });
        if (!roots.length) { lstEl.innerHTML = '<small class="muted">Chưa có câu hỏi nào. Hãy là người đầu tiên đặt câu hỏi!</small>'; return; }
        lstEl.innerHTML = '<div class="dtx-qa-list">' + roots.map(function (r) {
          var rs = reps[r.id] || [];
          return '<div class="dtx-qa-it"><div class="dtx-qa-hd"><b>' + esc(r.ten) + '</b>' + (r.qt ? '<span class="dpl warn">Giảng viên / HR</span>' : '') + '<small>' + fDate(r.at) + ' ' + fTime(r.at) + '</small></div><div class="dtx-qa-nd">' + esc(r.nd) + '</div><button type="button" class="dtx-qa-rbtn" data-qarep="' + r.id + '">Trả lời' + (rs.length ? ' (' + rs.length + ')' : '') + '</button><div id="qarep-box-' + r.id + '"></div>' +
            (rs.length ? '<div class="dtx-qa-rep">' + rs.map(function (c) { return '<div><div class="dtx-qa-hd"><b>' + esc(c.ten) + '</b>' + (c.qt ? '<span class="dpl warn">Giảng viên / HR</span>' : '') + '<small>' + fDate(c.at) + ' ' + fTime(c.at) + '</small></div><div class="dtx-qa-nd">' + esc(c.nd) + '</div></div>'; }).join('') + '</div>' : '') + '</div>';
        }).join('') + '</div>';
        lstEl.querySelectorAll('[data-qarep]').forEach(function (rb) {
          rb.onclick = function () {
            var pid = +rb.getAttribute('data-qarep'), box = $('#qarep-box-' + pid); if (!box) return;
            box.innerHTML = '<div class="dtx-qa-form" style="margin:6px 0 0"><input type="text" id="qarep-in-' + pid + '" maxlength="1000" placeholder="Viết câu trả lời…"><button type="button" class="btn sm pri" id="qarep-go-' + pid + '">Gửi</button></div>';
            var inp = $('#qarep-in-' + pid), go = $('#qarep-go-' + pid); if (inp) { inp.focus(); inp.onkeydown = function (ev) { if (ev.key === 'Enter' && go) go.click(); }; }
            if (go) go.onclick = function () {
              var nd = String(inp && inp.value || '').trim(); if (!nd) return;
              go.disabled = true;
              api('/api/hoc-qa', { kh: qK.id, bai: qS.b.id, parent: pid, nd: nd }).then(function (j) {
                if (j.ok && j.item) { (NVT.dtQa[qKey] = NVT.dtQa[qKey] || []).push(j.item); renderQa(); }
                else { go.disabled = false; dtMsg(j.loi || 'Không gửi được.'); }
              });
            };
          };
        });
      };
      var qSend = $('#dtx-qa-send'), qIn = $('#dtx-qa-in');
      if (qSend && qIn) {
        qIn.onkeydown = function (ev) { if (ev.key === 'Enter') qSend.click(); };
        qSend.onclick = function () {
          var nd = String(qIn.value || '').trim(); if (!nd) return;
          qSend.disabled = true;
          api('/api/hoc-qa', { kh: qK.id, bai: qS.b.id, parent: 0, nd: nd }).then(function (j) {
            qSend.disabled = false;
            if (j.ok && j.item) { qIn.value = ''; (NVT.dtQa[qKey] = NVT.dtQa[qKey] || []).push(j.item); renderQa(); }
            else dtMsg(j.loi || 'Không gửi được.');
          });
        };
      }
      if (NVT.dtQa[qKey]) renderQa();
      else api('/api/hoc-qa?kh=' + encodeURIComponent(qK.id) + '&bai=' + encodeURIComponent(qS.b.id)).then(function (j) {
        if (j.ok) { NVT.dtQa[qKey] = j.list || []; renderQa(); }
      });
    }
  }
  var vf = $('#dtx-vf'); if (vf) vf.addEventListener('load', function () { try { vf.contentWindow.postMessage(/youtube/.test(vf.src) ? JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }) : JSON.stringify({ method: 'addEventListener', value: 'timeupdate' }), '*'); } catch (e) { } });
  if (!window._dtMsg) { window._dtMsg = function (ev) {
    var K = st.dt && (st.dt.kh || []).filter(function (k) { return k.id === NVT.dtK; })[0]; if (!K || NVT.dtI == null || NVT.dtI < 0) return; var s = dtSteps(K)[NVT.dtI]; if (!s || s.t !== 'b' || s.b.loai !== 'video') return;
    var dd; try { dd = typeof ev.data === 'string' ? JSON.parse(ev.data) : ev.data; } catch (e) { return; } var p = null;
    if (dd && dd.event === 'infoDelivery' && dd.info && dd.info.currentTime != null && dd.info.duration) p = dd.info.currentTime / dd.info.duration; if (dd && dd.event === 'timeupdate' && dd.data && dd.data.percent != null) p = dd.data.percent; if (p == null) return;
    var prevV = NVT.dtV[s.b.id] || 0; NVT.dtV[s.b.id] = Math.max(prevV, p); if (NVT.dtV[s.b.id] - prevV >= 0.02 || NVT.dtV[s.b.id] >= 0.99) dtSaveV(st); var vp = $('#dtx-vp'); if (vp) vp.innerHTML = '<span class="bar"><i style="width:' + Math.round(NVT.dtV[s.b.id] * 100) + '%"></i></span><small>Đã xem ' + Math.round(NVT.dtV[s.b.id] * 100) + '% · xem đủ ' + ((K.cd.hb || {}).vid || 0) + '% để hoàn thành bài</small>';
    if (!NVT.dtVs[s.b.id] && NVT.dtV[s.b.id] * 100 >= ((K.cd.hb || {}).vid || 0) && dtRes(st, K).bai.indexOf(s.b.id) < 0) { NVT.dtVs[s.b.id] = 1; api('/api/hoc', { kh: K.id, loai: 'bai', id: s.b.id }).then(function (j) { if (j.ok) { st.dt_kq[K.id] = j.kq; var hb = $('#dt-open'); if (hb) { var tmp = document.createElement('div'); tmp.innerHTML = dtHomeBtn(st); hb.innerHTML = tmp.firstChild.innerHTML; } var vp2 = $('#dtx-vp'); if (vp2) vp2.innerHTML = '<span class="dpl ok">✓ Đã xem đủ – bài học hoàn thành</span>'; } }); }
  }; window.addEventListener('message', window._dtMsg); }
}
function alertMsg(t) { var g = $('#gmsg'); if (g) { g.innerHTML = '<div class="msg err">' + esc(t) + '</div>'; setTimeout(function () { if (g) g.innerHTML = ''; }, 5000); } }

function nvBind(st, X) {
  var HS = X.HS, T = NVT.tab, sh = $('#sheet');
  var bpg = $('#bp-go'); if (bpg) bpg.onclick = function () { NVT.tab = 'toi'; NVT.sub = 'bp'; nvView(st); scrTop(0); };
  app.querySelectorAll('[data-qt]').forEach(function (b) { b.onclick = function () { qtOpen(st, b); }; }); // 13/11 (0.8.1): mục Quản trị
  app.querySelectorAll('[data-view]').forEach(function (b) { b.onclick = function () { dkSet(b.getAttribute('data-view')); }; }); // giao diện máy tính / điện thoại
  if (T === 'toi' && NVT.sub === 'bp') bpLoad(st);
  function openSheet(title, body, cls) { var tEl = $('#sh-t'); if (typeof title === 'string' && title.indexOf('<') >= 0) tEl.innerHTML = title; else tEl.textContent = title; $('#sh-b').innerHTML = body; sh.className = 'nvx-sheet' + (cls ? ' ' + cls : ''); sh.hidden = false; void sh.offsetWidth; requestAnimationFrame(function () { sh.classList.add('on'); }); var f = sh.querySelector('[data-close].nvx-ib'); if (f && f.focus) try { f.focus({ preventScroll: true }); } catch (e) {} }
  window.openSheet = openSheet;
  /* 16/11/2026 anh: CHUÔNG THÔNG BÁO – tổng hợp thông báo công ty (mới, chưa đọc, đã đọc), xóa; popup khi mở app */
  var TBL = st.tb || [];
  function tbReadLocal() { try { var a = JSON.parse(ls('nv-tb-seen') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function tbSaveLocal(id) { if (!id) return; var a = tbReadLocal(); if (a.indexOf(id) < 0) { a.push(id); if (a.length > 300) a = a.slice(-300); ls('nv-tb-seen', JSON.stringify(a)); } }
  function tbDoc(x) {
    if (!x) return;
    tbSaveLocal(x.id);
    if (TB_SEEN.indexOf(x.id) < 0) TB_SEEN.push(x.id);
    if (x.doc_at) return;
    x.doc_at = Date.now();
    api('/api/tb', { id: x.id });
  }
  var tbLocalSeen = tbReadLocal();
  if (tbLocalSeen.length) {
    TBL.forEach(function (x) { if (!x.doc_at && tbLocalSeen.indexOf(x.id) >= 0) { x.doc_at = x.at || Date.now(); if (TB_SEEN.indexOf(x.id) < 0) TB_SEEN.push(x.id); } });
  }
  function tbAgo(t) {
    if (!t) return '';
    var refNow = (LAST_ST && LAST_ST.now) || Date.now();
    var m = Math.floor(Math.max(0, refNow - t) / 60000);
    if (m < 1) return 'vừa xong';
    if (m < 60) return m + ' phút trước';
    if (m < 1440) return Math.floor(m / 60) + ' giờ trước';
    return fDate(t).slice(0, 5) + ' ' + fTime(t);
  }
  function markNvState(ids, isDel) {
    if (!ids || !ids.length) return;
    var key = isDel ? 'nv-del-noti' : 'nv-seen-noti', arr = [];
    try { arr = JSON.parse(ls(key) || '[]'); } catch (e) { arr = []; }
    ids.forEach(function (id) { if (arr.indexOf(id) < 0) arr.push(id); });
    ls(key, JSON.stringify(arr.slice(-300)));
    if (!st.tb_nv) st.tb_nv = { seen: [], del: [] };
    var dst = isDel ? (st.tb_nv.del = st.tb_nv.del || []) : (st.tb_nv.seen = st.tb_nv.seen || []);
    ids.forEach(function (id) { if (dst.indexOf(id) < 0) dst.push(id); });
  }
  function tbList(f) {
    var allN = allNotis(st);
    var nNv = allN.filter(function (x) { return x.nhom === 'nv'; }).length;
    var nCty = allN.filter(function (x) { return x.nhom === 'cty'; }).length;
    var nCd = allN.filter(function (x) { return !x.doc_at; }).length;
    var L = allN.filter(function (x) {
      if (f === 'nv') return x.nhom === 'nv';
      if (f === 'cty') return x.nhom === 'cty';
      if (f === 'cd') return !x.doc_at;
      return true;
    });
    var b = '<div class="tb-filter-bar">' +
      '<button type="button" class="tb-chip' + (!f ? ' on' : '') + '" data-tbf="">Tất cả <span class="num">' + allN.length + '</span></button>' +
      '<button type="button" class="tb-chip' + (f === 'cd' ? ' on' : '') + '" data-tbf="cd">Chưa đọc <span class="num">' + nCd + '</span></button>' +
      '<button type="button" class="tb-chip' + (f === 'nv' ? ' on' : '') + '" data-tbf="nv">Xét duyệt <span class="num">' + nNv + '</span></button>' +
      '<button type="button" class="tb-chip' + (f === 'cty' ? ' on' : '') + '" data-tbf="cty">Tin công ty <span class="num">' + nCty + '</span></button>' +
      '</div>';
    if (!L.length) {
      b += '<div class="nvx-empty" style="padding:36px 12px;text-align:center">' + (f === 'cd' ? 'Tuyệt vời! Bạn đã đọc hết tất cả thông báo.' : f === 'nv' ? 'Chưa có thông báo xét duyệt hay việc cá nhân nào.' : f === 'cty' ? 'Chưa có thông báo nội bộ nào từ công ty.' : 'Chưa có thông báo nào.') + '</div>';
    } else {
      b += '<div class="tb-list">' + L.map(function (x) {
        var isNv = x.nhom === 'nv';
        var icClass = isNv ? ('ic ' + (x.status || 'don')) : ('ic' + (x.loai === 'vb' || x.loai === 'tbf' ? ' vb' : x.loai === 'bc' ? ' bc' : ' inf'));
        var icIcon = isNv ? (x.status === 'ok' ? ni('check', 18) : x.status === 'err' ? ni('x', 18) : x.loai === 'luong' ? ni('luong', 18) : ni('don', 18)) : (x.loai === 'vb' || x.loai === 'tbf' ? ni('doc', 18) : x.loai === 'bc' ? ni('cong', 18) : ni('bell', 18));
        var tagH = isNv ? '<span class="tag-nhom nv">Xét duyệt</span>' : '<span class="tag-nhom cty">Công ty</span>';
        var attr = isNv ? 'data-tbnv="' + esc(x.id) + '"' : 'data-tbo="' + esc(x.id) + '"';
        var snippet = String(x.noi_dung || '').replace(/\s+/g, ' ');
        if (snippet.length > 95) snippet = snippet.slice(0, 92) + '…';
        return '<button type="button" class="tb-it' + (x.doc_at ? '' : ' moi') + '" ' + attr + '>' +
          '<span class="' + icClass + '">' + icIcon + '</span>' +
          '<span class="tx">' +
            '<span class="top-row"><b class="tb-title">' + esc(x.tieu_de) + '</b><span class="tb-time">' + tbAgo(x.at) + '</span></span>' +
            '<small class="tb-desc">' + esc(snippet) + '</small>' +
            '<span class="bottom-row">' +
              tagH +
              (x.nguoi ? '<span class="tb-by">· ' + esc(x.nguoi) + '</span>' : '') +
              '<span class="tb-stt">' + (x.doc_at ? '· đã đọc' : '· mới') + '</span>' +
              '<span class="tb-arrow">›</span>' +
            '</span>' +
          '</span>' +
          (x.doc_at ? '' : '<i class="dot" aria-label="Chưa đọc"></i>') +
        '</button>';
      }).join('') + '</div>';
    }
    if (allN.some(function (x) { return x.doc_at; })) b += '<div class="tb-foot"><button type="button" class="lnk tb-xdd" id="tb-xdd">Xóa các thông báo đã đọc</button></div>';
    return b;
  }
  function tbOpen(f) {
    var allN = allNotis(st);
    var nCd = allN.filter(function (x) { return !x.doc_at; }).length;
    var tHtml = '<div class="tb-head-wrap">' +
      '<span class="tb-head-t">Thông báo' + (nCd ? '<span class="tb-count">' + nCd + '</span>' : '') + '</span>' +
      '<div class="tb-head-acts">' +
        (nCd ? '<button type="button" class="tb-btn-sub" id="tb-all" title="Đánh dấu tất cả là đã đọc">✓ Đã đọc hết</button>' : '') +
        '<button type="button" class="tb-btn-sub" data-tbluu title="Kho lưu trữ thông báo">' + ni('doc', 14) + '<span>Lưu trữ</span></button>' +
      '</div></div>';
    openSheet(tHtml, tbList(f), 'is-tb');
    var B = $('#sh-b'), H = $('#sheet .hd');
    B.querySelectorAll('[data-tbf]').forEach(function (c) { c.onclick = function () { tbOpen(c.getAttribute('data-tbf')); }; });
    B.querySelectorAll('[data-tbo]').forEach(function (c) { c.onclick = function () { tbShow(c.getAttribute('data-tbo'), f); }; });
    B.querySelectorAll('[data-tbnv]').forEach(function (c) {
      c.onclick = function () {
        var id = c.getAttribute('data-tbnv'), aList = allNotis(st), x = aList.filter(function (z) { return z.id === id; })[0];
        if (x) {
          markNvState([id], false);
          api('/api/tb', { id: id });
          tbBadge();
          closeSheet();
          if (x.tab) { NVT.tab = x.tab; NVT.sub = ''; try { sessionStorage.setItem('nv-tab', NVT.tab); } catch (e) { } nvView(st); scrTop(0); }
        }
      };
    });
    var bindHeaderActs = function (ctx) {
      if (!ctx) return;
      ctx.querySelectorAll('[data-tbluu]').forEach(function (c) { c.onclick = function () { tbLuu(''); }; });
      var a = ctx.querySelector('#tb-all');
      if (a) a.onclick = function () {
        TBL.forEach(function (x) { if (!x.doc_at) x.doc_at = Date.now(); });
        var aList = allNotis(st), nvIds = aList.filter(function (x) { return x.nhom === 'nv' && !x.doc_at; }).map(function (x) { return x.id; });
        markNvState(nvIds, false);
        api('/api/tb', { tat_ca: 1, nv_ids: nvIds });
        tbBadge();
        tbOpen(f);
      };
    };
    bindHeaderActs(H);
    bindHeaderActs(B);
    var xd = $('#tb-xdd'); if (xd) xd.onclick = function () {
      if (!confirmBox('Xóa các thông báo đã đọc khỏi danh sách của bạn?')) return;
      var aList = allNotis(st), nvDelIds = aList.filter(function (x) { return x.nhom === 'nv' && x.doc_at; }).map(function (x) { return x.id; });
      markNvState(nvDelIds, true);
      api('/api/tb', { xoa_da_doc: 1, nv_ids: nvDelIds });
      TBL = st.tb = TBL.filter(function (x) { return !x.doc_at; });
      tbBadge();
      tbOpen(f);
    };
  }
  function bcHtml(R) { // 16/11 13:29: báo cáo định kỳ
    var tone = { ok: '#2E7D32', bad: '#C0392B', warn: '#B7791F' };
    return '<div class="bcr"><div class="bcr-h"><b>' + esc(R.ten) + '</b><span>' + esc(R.ky.ten) + ' · ' + esc(R.pv) + '</span><p>' + esc(R.tom) + '</p></div>' + (R.muc || []).map(function (s) {
      return '<section class="bcr-s"><h4>' + esc(s.t) + '</h4><div class="bcr-k">' + (s.kpi || []).map(function (k) { return '<div><b' + (tone[k[2]] ? ' style="color:' + tone[k[2]] + '"' : '') + '>' + esc(String(k[1])) + '</b><span>' + esc(k[0]) + '</span></div>'; }).join('') + '</div>' +
        (s.bang && s.bang.dong.length ? '<div class="bcr-t"><table><thead><tr>' + s.bang.cot.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') + '</tr></thead><tbody>' + s.bang.dong.slice(0, 120).map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + esc(c == null ? '' : String(c)) + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>' : s.trong ? '<p class="bcr-e">' + esc(s.trong) + '</p>' : '') + (s.ghi ? '<small class="bcr-g">' + esc(s.ghi) + '</small>' : '') + '</section>';
    }).join('') + (R.ghi ? '<small class="bcr-g">' + esc(R.ghi) + '</small>' : '') + '</div>';
  }
  function tbFirstUrl(s) {
    var m = String(s || '').match(/https?:\/\/[^\s<>"']+/i);
    return m ? m[0].replace(/[.,;:!?)\]]+$/, '') : '';
  }
  function tbLinkify(s) {
    var re = /https?:\/\/[^\s<>"']+/gi, out = '', last = 0, m;
    s = String(s || '');
    while ((m = re.exec(s)) !== null) {
      out += esc(s.slice(last, m.index));
      var raw = m[0], clean = raw.replace(/[.,;:!?)\]]+$/, ''), tail = raw.slice(clean.length);
      out += '<a class="tb-lnk" href="' + esc(clean) + '" target="_blank" rel="noopener noreferrer">' + esc(clean) + '</a>' + esc(tail);
      last = m.index + raw.length;
    }
    out += esc(s.slice(last));
    return out;
  }
  // 17/11: Lưu trữ thông báo nội bộ – không mất khi xóa khỏi danh sách Mới; tìm theo từ khóa (không cần gõ dấu)
  var TBA = { q: '', trang: 0, list: [] };
  function tbLuu(q, them) {
    if (!them) { TBA = { q: q, trang: 0, list: [] }; }
    var head = '<div class="tb-head-wrap">' +
      '<button type="button" class="tb-btn-sub" data-tbmoi>← Quay lại</button>' +
      '<span class="tb-head-t">Kho lưu trữ</span>' +
      '</div>';
    var formHtml = '<form class="tb-find" id="tba-f"><input type="search" id="tba-q" value="' + esc(TBA.q) + '" placeholder="Gõ từ cần tìm, VD: nghỉ lễ, lương…" autocomplete="off"><button type="submit" class="btn pri">Tìm</button></form>';
    if (!them) openSheet(head, formHtml + '<p class="tba-m">Đang tải…</p>', 'is-tb');
    api('/api/tb-luu?q=' + encodeURIComponent(TBA.q) + '&trang=' + TBA.trang).then(function (j) {
      if (sh.hidden) return;
      if (!j.ok) { $('#sh-b').innerHTML = formHtml + '<p class="tba-m">' + esc(j.loi || 'Chưa tải được lưu trữ.') + '</p>'; tbLuuBind(); return; }
      TBA.list = TBA.list.concat(j.list || []); TBA.het = j.het; TBA.n = j.n; TBA.thang = j.thang;
      var L = TBA.list, b = formHtml + '<p class="tba-m">' + (TBA.q ? 'Tìm thấy <b>' + TBA.n + '</b> thông báo có “' + esc(TBA.q) + '”' : '<b>' + TBA.n + '</b> thông báo nội bộ đã nhận') + ' · lưu ' + (TBA.thang ? TBA.thang + ' tháng gần nhất' : 'không giới hạn') + '</p>';
      b += L.length ? '<div class="tb-list">' + L.map(function (x) { return '<button type="button" class="tb-it" data-tba="' + x.id + '"><span class="ic">' + ni('bell', 18) + '</span><span class="tx"><b class="tb-title">' + esc(x.tieu_de) + '</b><small class="tb-desc">' + esc(String(x.noi_dung || '').replace(/\s+/g, ' ').slice(0, 180)) + '</small><span class="bottom-row"><span class="tb-when">' + fDate(x.at) + (x.nguoi ? ' · ' + esc(x.nguoi) : '') + '</span><span class="tb-arrow">›</span></span></span></button>'; }).join('') + '</div>' : '<p class="tba-m">' + (TBA.q ? 'Không có thông báo nào khớp. Thử từ khác.' : 'Chưa có thông báo nội bộ nào.') + '</p>';
      if (!TBA.het) b += '<button type="button" class="btn full" id="tba-more" style="margin-top:10px">Xem thêm</button>';
      $('#sh-b').innerHTML = b; tbLuuBind();
    }).catch(function () { if (!sh.hidden) { $('#sh-b').innerHTML = formHtml + '<p class="tba-m">Chưa tải được – kiểm tra mạng rồi thử lại.</p>'; tbLuuBind(); } });
  }
  function tbLuuBind() {
    var B = $('#sh-b'), H = $('#sheet .hd'), fm = $('#tba-f');
    if (fm) fm.onsubmit = function (e) { e.preventDefault(); tbLuu($('#tba-q').value.trim()); };
    var bindBack = function (ctx) {
      if (!ctx) return;
      ctx.querySelectorAll('[data-tbmoi]').forEach(function (c) { c.onclick = function () { tbOpen(''); }; });
    };
    bindBack(H);
    bindBack(B);
    var mo = $('#tba-more'); if (mo) mo.onclick = function () { TBA.trang++; tbLuu(TBA.q, 1); };
    B.querySelectorAll('[data-tba]').forEach(function (c) {
      c.onclick = function () {
        var x = TBA.list.filter(function (z) { return z.id === c.getAttribute('data-tba'); })[0]; if (!x) return;
        var aLnk = x.loai !== 'vb' ? tbFirstUrl(x.noi_dung) : '';
        openSheet('Chi tiết thông báo', '<div class="tb-dt">' + (x.co_anh ? '<img src="/api/tb-anh?id=' + encodeURIComponent(x.id) + '" alt="Ảnh kèm thông báo">' : '') + '<h3>' + esc(x.tieu_de) + '</h3><p class="meta">' + fDate(x.at) + ' ' + fTime(x.at) + (x.nguoi ? ' · ' + esc(x.nguoi) : '') + '</p><p class="nd">' + tbLinkify(x.noi_dung || '').replace(/\n/g, '<br>') + '</p>' + (aLnk ? '<a class="btn pri full" style="margin-bottom:10px" href="' + esc(aLnk) + '" target="_blank" rel="noopener noreferrer">Truy cập Link ↗</a>' : '') + '<button type="button" class="btn full" id="tba-back">← Quay lại kho lưu trữ</button></div>', 'is-tb');
        $('#tba-back').onclick = function () { tbLuu(TBA.q); };
      };
    });
  }
  function tbShow(id, f) {
    var x = TBL.filter(function (z) { return z.id === id; })[0];
    if (!x) { tbOpen(f); return; }
    tbDoc(x); tbBadge();
    if (x.loai === 'bc') {
      openSheet('Báo cáo định kỳ', '<p class="bcr-e">Đang tải báo cáo…</p>', 'is-tb');
      api('/api/bc?id=' + encodeURIComponent(x.ref)).then(function (j) {
        if (sh.hidden) return;
        $('#sh-b').innerHTML = (j.ok ? bcHtml(j.bc) : '<p class="bcr-e">' + esc(j.loi || 'Không tải được báo cáo.') + '</p>') + '<div class="nvx-2" style="margin-top:12px"><button type="button" class="btn" id="tb-back">← Tất cả thông báo</button><button type="button" class="btn" id="tb-del">Xóa thông báo</button></div>';
        $('#tb-back').onclick = function () { tbOpen(f); };
        $('#tb-del').onclick = function () { api('/api/tb', { id: x.id, xoa: 1 }); TBL = st.tb = TBL.filter(function (z) { return z !== x; }); tbBadge(); tbOpen(f); };
      });
      return;
    }
    var d = x.loai === 'vb' && st.vb && (st.vb.ds || []).filter(function (z) { return z.id === x.ref; })[0];
    var fid = (d && d.fid) || (x.loai === 'tbf' ? x.ref : '');
    var xLnk = !fid ? tbFirstUrl(x.noi_dung) : '';
    openSheet('Chi tiết thông báo', '<div class="tb-dt">' + (x.co_anh ? '<img src="/api/tb-anh?id=' + encodeURIComponent(x.id) + '" alt="Ảnh kèm thông báo">' : '') + '<h3>' + esc(x.tieu_de) + '</h3><p class="meta">' + fDate(x.at) + ' ' + fTime(x.at) + (x.nguoi ? ' · ' + esc(x.nguoi) : '') + '</p><p class="nd">' + tbLinkify(x.noi_dung || '') + '</p>' +
      (fid ? '<a class="btn pri full" href="/api/vb-file?id=' + encodeURIComponent(fid) + '" target="_blank" rel="noopener">' + ni('doc', 16) + 'Xem tài liệu</a>' : xLnk ? '<a class="btn pri full" href="' + esc(xLnk) + '" target="_blank" rel="noopener noreferrer">Truy cập Link ↗</a>' : '') + '<div class="nvx-2" style="margin-top:12px"><button type="button" class="btn" id="tb-back">← Tất cả thông báo</button><button type="button" class="btn" id="tb-del">Xóa thông báo</button></div></div>', 'is-tb');
    $('#tb-back').onclick = function () { tbOpen(f); };
    $('#tb-del').onclick = function () { api('/api/tb', { id: x.id, xoa: 1 }); TBL = st.tb = TBL.filter(function (z) { return z !== x; }); tbBadge(); tbOpen(f); };
  }
  function tbBadge() {
    var allN = allNotis(st), n = allN.filter(function (x) { return !x.doc_at; }).length;
    app.querySelectorAll('.nvx-bell').forEach(function (b) {
      var i = b.querySelector('i');
      if (n) { if (!i) { i = document.createElement('i'); b.appendChild(i); } i.textContent = n > 9 ? '9+' : n; }
      else if (i) i.remove();
    });
    app.querySelectorAll('.dk-tb').forEach(function (b) {
      var dot = b.querySelector('.dot');
      if (n) { if (!dot) { dot = document.createElement('i'); dot.className = 'dot'; b.appendChild(dot); } dot.setAttribute('aria-label', n + ' chưa đọc'); }
      else if (dot) dot.remove();
    });
  }
  app.querySelectorAll('[data-bell]').forEach(function (b) { b.onclick = function () { var allN = allNotis(st); tbOpen(allN.some(function (x) { return !x.doc_at; }) ? 'cd' : ''); }; });
  if (TB_OPEN) { var tid = TB_OPEN; TB_OPEN = ''; setTimeout(function () { tbShow(tid, ''); }, 50); }
  else { var popSeen = tbReadLocal(), popLater = []; try { popLater = JSON.parse(sessionStorage.getItem('nv-tbp-later') || '[]'); } catch (e) { popLater = []; }
    var pop = TBL.filter(function (x) { return x.popup && !x.doc_at && TB_SEEN.indexOf(x.id) < 0 && popSeen.indexOf(x.id) < 0 && popLater.indexOf(x.id) < 0; })[0]; // popup: 1 lần mỗi phiên cho tới khi bấm Đã xem
    if (pop && !document.querySelector('.tbp')) { TB_SEEN.push(pop.id); var pd = pop.loai === 'vb' && st.vb && (st.vb.ds || []).filter(function (z) { return z.id === pop.ref; })[0], pfid = (pd && pd.fid) || (pop.loai === 'tbf' ? pop.ref : ''), pLnk = !pfid ? tbFirstUrl(pop.noi_dung) : '', ov = document.createElement('div'); ov.className = 'tbp'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
      ov.innerHTML = '<div class="tbp-c">' + (pop.co_anh ? '<img src="/api/tb-anh?id=' + encodeURIComponent(pop.id) + '" alt="">' : '') + '<div class="tbp-b"><span class="tbp-k">' + ni('bell', 15) + 'Thông báo từ công ty</span><h3>' + esc(pop.tieu_de) + '</h3><p>' + tbLinkify(pop.noi_dung || '') + '</p></div>' + (pLnk ? '<div class="tbp-cta"><a class="btn" href="' + esc(pLnk) + '" target="_blank" rel="noopener noreferrer">Truy cập Link ↗</a></div>' : '') + '<div class="tbp-f">' + (pfid ? '<a class="btn" href="/api/vb-file?id=' + encodeURIComponent(pfid) + '" target="_blank" rel="noopener">Xem tài liệu</a>' : '<button type="button" class="btn" data-tbp="sau">Để sau</button>') + '<button type="button" class="btn pri" data-tbp="ok">Đã xem</button></div></div>';
      document.body.appendChild(ov); ov.querySelectorAll('[data-tbp]').forEach(function (b) { b.onclick = function () { if (b.getAttribute('data-tbp') === 'ok') { tbDoc(pop); tbBadge(); } else { try { if (popLater.indexOf(pop.id) < 0) { popLater.push(pop.id); sessionStorage.setItem('nv-tbp-later', JSON.stringify(popLater)); } } catch (e) {} } ov.remove(); }; }); var fb = ov.querySelector('[data-tbp="ok"]'); if (fb) fb.focus(); } }
  function closeSheet() { qrStop(); var lov = document.querySelector('.lk-ov'); if (lov) lov.remove(); sh.classList.remove('on', 'full', 'dt', 'is-tb'); setTimeout(function () { sh.hidden = true; }, 180); }
  window.closeSheet = closeSheet;
  sh.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = closeSheet; });
  if (window._nvKey) document.removeEventListener('keydown', window._nvKey); window._nvKey = function (e) { if (e.key === 'Escape' && !sh.hidden) closeSheet(); }; document.addEventListener('keydown', window._nvKey);
  app.querySelectorAll('[data-tab]').forEach(function (b) { b.onclick = function () { NVT.tab = b.getAttribute('data-tab'); NVT.sub = ''; try { sessionStorage.setItem('nv-tab', NVT.tab); } catch (e) { } nvView(st); scrTop(0); }; });
  app.querySelectorAll('[data-sub]').forEach(function (b) { b.onclick = function () { var v = b.getAttribute('data-sub'); if (v === '-') { NVT.tab = 'home'; NVT.sub = ''; } else { NVT.tab = 'toi'; NVT.sub = v; } nvView(st); scrTop(0); }; });
  if (T === 'toi' && NVT.sub === 'cert') app.querySelectorAll('[data-dtcert]').forEach(function (b) { b.onclick = function () { dtOpenCert(st, b.getAttribute('data-dtcert')); }; });
  lichBind(st);
  if ($('#lk-open')) $('#lk-open').onclick = function () { LK.pd = ''; openSheet('Đăng ký lịch làm', lkBody(st)); sh.classList.add('full', 'dt'); lkBind(st, closeSheet); };
  app.querySelectorAll('[data-lkk]').forEach(function (x) { x.onclick = function () { LK.k = +x.getAttribute('data-lkk'); DKS = null; nvView(st); }; });
  app.querySelectorAll('[data-qr]').forEach(function (b) { b.onclick = function () { qrScan(st, openSheet, closeSheet); }; });
  if ($('#more')) $('#more').onclick = function () { NVT.more = !NVT.more; var y = scrY(); nvView(st); scrTop(y); };
  if ($('#dt-open')) $('#dt-open').onclick = function () { dtGo(st); };
  if (T === 'hoc' && $('#dt-b')) dtSheetBind(st);
  if ($('#hn-open')) $('#hn-open').onclick = function () { NVT.hnv = NVT.hnv || ls('nv-hnv') || 'card'; sh.classList.add('full'); openSheet('Hành trình hội nhập', hnSheetBody(st)); hnSheetBind(st); };
  // 12/11 17:59: chọn năm phiếu lương; biểu đồ theo năm, chạm cột mở phiếu tháng đó
  function openSlip(v, fromY) { var p = (st.phieu || []).filter(function (x) { return x.ym === v; })[0]; if (!p) return; openSheet('Chi tiết phiếu lương', (fromY ? '<button type="button" class="dtx-back" data-ycb="' + fromY + '">' + ni('back', 16) + 'Biến động năm ' + fromY + '</button>' : '') + slipHtml(p, st.phieu.indexOf(p)).replace('<div class="card">', '<div class="card nvx-slip in">')); sh.classList.add('full'); bindPh(sh); var bk = sh.querySelector('[data-ycb]'); if (bk) bk.onclick = function () { openYr(+bk.getAttribute('data-ycb')); }; }
  function openYr(y) { sh.classList.remove('full'); openSheet('Biến động thực lĩnh năm ' + y, yearChart(st, y)); sh.querySelectorAll('[data-ycy]').forEach(function (b) { b.onclick = function () { openYr(+b.getAttribute('data-ycy')); }; }); sh.querySelectorAll('[data-ycm]').forEach(function (b) { b.onclick = function () { openSlip(b.getAttribute('data-ycm'), y); }; }); }
  if ($('#yr')) $('#yr').onclick = function () { openYr(NVT.phy || vp(st.now).y); };
  if ($('#ph-y')) $('#ph-y').onclick = function (e) { e.stopPropagation(); NVT.phyO = !NVT.phyO; var y0 = scrY(); nvView(st); scrTop(y0); };
  app.querySelectorAll('[data-phy]').forEach(function (b) { b.onclick = function () { NVT.phy = +b.getAttribute('data-phy'); NVT.phyO = false; var y0 = scrY(); nvView(st); scrTop(y0); }; });
  app.querySelectorAll('[data-pho]').forEach(function (b) { b.onclick = function () { openSlip(b.getAttribute('data-pho')); }; });
  if ($('#tt-o')) $('#tt-o').onclick = function () { var o = NVT.tt; if (!o) return; sh.classList.remove('full'); openSheet('Tạm tính lương tháng ' + (+o.ym.slice(5)) + '/' + o.ym.slice(0, 4), ttHtml(o)); };
  app.querySelectorAll('[data-htc]').forEach(function (b) { b.onclick = function () { var i = +b.getAttribute('data-htc'), c = HS.hop_dong[i], sc = (st.kho || []).filter(function (f) { return f.kho === 'hd' && f.ref === c.so; })[0];
    if (c.html) api('/api/hop-dong?i=' + i).then(function (j) { if (j.ok) nvDoc(j.loai + ' số ' + j.so, j.html); else if (sc) window.open('/api/kho-file?id=' + encodeURIComponent(sc.id), '_blank', 'noopener'); });
    else if (sc) window.open('/api/kho-file?id=' + encodeURIComponent(sc.id), '_blank', 'noopener'); }; });
  if ($('#help')) $('#help').onclick = function () {
    openSheet('Thử chấm công theo 4 bước', '<p class="small muted" style="margin:0 0 8px">Mỗi bước làm xong, lượt chấm hiện ngay ở <a href="/tram">Mã QR chấm công</a> và <a href="/quan-ly">Trang quản lý</a>, rồi đổ về Phần mềm quản lý nhân sự toàn diện.</p><ol class="nvx-steps">' +
      ['Đang bắt Wi‑Fi đã ghi là mạng văn phòng → bấm nút lớn <b>Chấm vào ca</b>.<small>Nếu báo chưa nhận ra mạng: mở trang Mã QR chấm công trên máy tính dùng cùng Wi‑Fi rồi bấm <b>Kiểm tra lại mạng</b>.</small>',
       '<b>Tắt Wi‑Fi</b> trên điện thoại (dùng 4G) → <b>Kiểm tra lại mạng</b> → <b>Ra ca</b>.<small>Bị từ chối "Không nhận ra mạng Wi‑Fi văn phòng" – người ở nhà không chấm hộ được.</small>',
       'Vẫn dùng 4G, mở <b>camera</b> quét mã ở trang <a href="/tram">Mã QR chấm công</a> → <b>Ra ca</b>.<small>Mã đổi mỗi 30 giây nên chụp ảnh gửi người khác không dùng được.</small>',
       'Xem các mục dưới đáy: <b>Lịch</b>, <b>Công</b> (bấm từng ngày), <b>Đơn</b> (chọn người bàn giao; đăng nhập người quản lý để duyệt), <b>Lương</b>, và mục <b>Bạn</b> (bấm ảnh đại diện).<small>Kế toán thấy ở <a href="' + HRM + '" target="_blank" rel="noopener">Phần mềm quản lý nhân sự toàn diện</a> → dùng dữ liệu mẫu → Chấm công.</small>'].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ol>');
  };
  var clk = setInterval(function () { var c = $('#clk'), s = $('#sbclk'); if (!c && !s) return clearInterval(clk); var q = vp(Date.now()); if (c) c.textContent = q.h + ':' + q.mi; if (s) s.textContent = q.h + ':' + q.mi; }, 5000);
  if ($('#mtog')) $('#mtog').onclick = function () { ls('nv-hide-money', ls('nv-hide-money') !== '0' ? '0' : '1'); var y = scrY(); nvView(st); scrTop(y); };
  var pLast = X.last, pNext = X.next, lockEnd = pLast ? pLast.t + 120e3 : 0, renderTs = Date.now(), punching = false;
  function curSrvNow() { return st.now + (Date.now() - renderTs); }
  var cdTmr = $('#b-main') && lockEnd && curSrvNow() < lockEnd ? setInterval(function () {
    var bm = $('#b-main'); if (!bm) return clearInterval(cdTmr);
    if (punching) return;
    var rem = lockEnd - curSrvNow();
    if (rem <= 0) {
      clearInterval(cdTmr);
      bm.disabled = false;
      bm.innerHTML = ni('clock', 20) + (pNext === 'vao' ? 'Chấm vào ca' : 'Chấm công (Cập nhật giờ ra)');
      var nt = $('#punch-cd-note'); if (nt) nt.remove();
      return;
    }
    bm.disabled = true;
    bm.innerHTML = ni('clock', 20) + (pNext === 'vao' ? 'Chấm vào ca' : 'Chấm công (Cập nhật giờ ra)') + ' (' + fmtCd(rem) + ')';
  }, 1000) : 0;
  function confirmPunch(title, msg, okLabel, onOk) {
    var old = document.querySelector('.tbp-punch'); if (old) old.remove();
    var ov = document.createElement('div'); ov.className = 'tbp tbp-punch'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    ov.innerHTML = '<div class="tbp-c"><div class="tbp-b"><span class="tbp-k">' + ni('clock', 15) + 'Xác nhận chấm công</span><h3>' + esc(title) + '</h3><p>' + msg + '</p></div><div class="tbp-f"><button type="button" class="btn" data-pc="no">Hủy</button><button type="button" class="btn pri" data-pc="ok">' + esc(okLabel) + '</button></div></div>';
    document.body.appendChild(ov);
    ov.querySelector('[data-pc="no"]').onclick = function () { ov.remove(); };
    ov.querySelector('[data-pc="ok"]').onclick = function () { ov.remove(); ensurePunchAudio(); onOk(); };
    ov.onclick = function (ev) { if (ev.target === ov) ov.remove(); };
    var noBtn = ov.querySelector('[data-pc="no"]'); if (noBtn) noBtn.focus();
  }
  function doPunch(l, xacNhan) {
    punching = true;
    $('#b-main').disabled = true; $('#res').innerHTML = '<div class="msg inf">Đang ghi nhận…</div>';
    api('/api/cham', { loai: l, pass: hasPass() ? qrPass : undefined, xac_nhan: xacNhan ? true : undefined }).then(function (j) {
      punching = false;
      if (j._status === 401) return boot();
      if (j.ok) {
        qrPass = null;
        if (navigator.vibrate) try { navigator.vibrate([40, 50, 80]); } catch (e) {}
        playPunchSound();
        var okHtml = '<div class="msg ok">' + (j.trung ? 'Đã có lượt ' : 'Đã chấm ') + (j.loai === 'vao' ? 'vào ca' : 'ra ca') + ' lúc <b>' + fTime(j.t) + '</b> (' + CACH[j.cach] + ')' + (j.trung ? ' – không ghi trùng.' : '.') + '</div>';
        if (!j.trung && j.canh_bao_muon) {
          var cb = j.canh_bao_muon, cls = cb.level === 'red' ? 'late-red' : 'warn', icon = cb.level === 'red' ? '🔴 ' : '⏱️ ';
          okHtml += '<div class="msg ' + cls + '"><div class="late-hd">' + icon + esc(cb.title) + '</div><div>' + esc(cb.message) + '</div><div class="late-acts"><button type="button" data-late-tab="don">Xin đi muộn</button><button type="button" data-late-tab="cong">Xem bảng công</button></div></div>';
        }
        showPunchSuccess(j, function (tab) { NVT.tab = tab; NVT.sub = ''; try { sessionStorage.setItem('nv-tab', tab); } catch (e) {} nvView(typeof LAST_ST !== 'undefined' && LAST_ST ? LAST_ST : st); scrTop(0); });
        return boot(okHtml);
      }
      var rem = lockEnd ? lockEnd - curSrvNow() : 0;
      $('#b-main').disabled = rem > 0;
      if (j.can_xac_nhan && !xacNhan) {
        $('#res').innerHTML = '';
        return confirmPunch(
          'Xác nhận chấm ' + (l === 'vao' ? 'vào ca' : 'ra ca'),
          esc(j.loi),
          'Vẫn chấm ' + (l === 'vao' ? 'vào ca' : 'ra ca'),
          function () { doPunch(l, true); }
        );
      }
      $('#res').innerHTML = '<div class="msg err">' + esc(j.loi) + (j.ip ? '<div class="ipbox" style="margin-top:6px">IP: ' + esc(j.ip) + '</div>' : '') + '</div>';
    });
  }
  function punch(e) {
    if (punching) return;
    ensurePunchAudio();
    var btn = e.currentTarget, l = btn.getAttribute('data-l');
    doPunch(l, false);
  }
  if ($('#b-main')) { $('#b-main').onclick = punch; }
  if ($('#recheck')) $('#recheck').onclick = function () { boot(); };
  // lịch tháng
  app.querySelectorAll('[data-lm]').forEach(function (b) { b.onclick = function () { NVT.lm += +b.getAttribute('data-lm'); var y = scrY(); nvView(st); scrTop(y); }; });
  // công: chọn tháng, bấm ngày
  app.querySelectorAll('#bcm [data-ym]').forEach(function (b) { b.onclick = function () { BC.ym = b.getAttribute('data-ym'); var y = scrY(); nvView(st); scrTop(y); }; });
  app.querySelectorAll('.nvx-months').forEach(function (r) { var on = r.querySelector('.chip.on'); if (on) r.scrollLeft = Math.max(0, on.offsetLeft - r.clientWidth + on.offsetWidth + 8); });
  app.querySelectorAll('[data-cd]').forEach(function (b) { b.onclick = function () {
    var iso = b.getAttribute('data-cd'), ym = iso.slice(0, 7), dd = iso.slice(8), c = (st.cong || []).filter(function (x) { return x.ym === ym; })[0], dl = c ? c.du_lieu : {}, LE = leMap(HS);
    var li = liveCongInfo(st, HS, c, iso), k = li.k, ct = li.ct, ps = li.ps, m = X.K[String(k).toUpperCase()], t = kType(X.K, k, X.L), rows = [];
    rows.push(['Ký hiệu', k ? '<span class="nvx-kc k-' + t + '">' + esc(k) + '</span> ' + esc(m ? m[1] : X.L && X.L.ca ? lParts(X.L, k).map(function (x) { return x.ten + (x.vao ? ' ' + x.vao + '–' + x.ra : ''); }).join(' + ') : t === 'work' ? 'Làm theo lịch ca ' + k : KT_TXT[t] || '') : LE[iso] ? 'Nghỉ lễ – ' + esc(LE[iso]) : '<span class="muted">Chưa có</span>']);
    if (ct) { rows.push(['Giờ vào', ct[0] || '–'], ['Giờ ra', ct[1] || '–'], ['Đi muộn', ct[2] ? '<b class="bad">' + ct[2] + ' phút</b>' : 'Không'], ['Về sớm', ct[3] ? '<b class="bad">' + ct[3] + ' phút</b>' : 'Không']); if (ct[4] != null) rows.push(['Giờ công', num(ct[4], 2) + ' giờ']); rows.push(['Tăng ca', ct[5] ? num(ct[5], 2) + ' giờ' : 'Không']); }
    // 1.0.12 (góp ý 11/12): ô ngày lấy từ bảng công tạm tính (phần mềm quản trị gửi lên khi đồng bộ), lượt chấm lấy trực tiếp từ máy chủ → lượt chấm chưa khớp bảng công: hiện giờ theo lượt chấm + ghi rõ chưa tính công
    var pv0 = li.pv0, pr0 = li.pr0, choDb = li.choDb, gtPs = li.gtPs;
    if (choDb) { var tg = ' <span class="pill no">chưa tính công</span>'; rows = rows.filter(function (r) { return r[0] !== 'Giờ vào' && r[0] !== 'Giờ ra'; }); rows.splice(1, 0, ['Giờ vào', (pv0 || (ct && ct[0]) || '–') + (pv0 && pv0 !== (ct ? ct[0] : '') ? tg : '')], ['Giờ ra', (pr0 || (ct && ct[1]) || '–') + (pr0 && pr0 !== (ct ? ct[1] : '') ? tg : '')]); }
    if (ps.length) rows.push(['Lượt chấm', ps.map(function (r) { return fTime(r.t) + ' ' + (r.loai === 'vao' ? 'vào' : 'ra') + ' (' + CACH[r.cach] + ')'; }).join('<br>')]);
    else if (!ct && !k) rows.push(['Lượt chấm', 'Chưa có lượt chấm']);
    var bs = (st.bao_sai || []).filter(function (b) { return b.ngay === iso; })[0];
    // 25/11/2026 (1.0.5): giải trình quên chấm – ngày thiếu giờ vào / ra (ngày làm việc, trong 2 tháng gần đây)
    var gtX = gtNeed(iso), gtD = (st.gt || []).filter(function (g) { return g.ngay === iso && g.trang_thai !== 'Đã hủy'; })[0], gtOk = (st.gt_cfg || {}).on && !gtD && iso <= X.tIso && iso >= gtMin() && (!gtX.vao || !gtX.ra) && t !== 'hol' && t !== 'paid' && t !== 'bh' && t !== 'unpaid' && (k || ps.length || ct || gtWork(iso));
    // 05/12/2026 (1.0.10 – góp ý: vừa chấm vào 11:56 app đã mời "Giải trình quên chấm ra"): hôm nay đã vào, chưa ra → chỉ cho giải trình quên chấm ra sau giờ kết thúc ca
    if (gtOk && iso === X.tIso && ((gtX.vao && !gtX.ra) || gtX.one) && !caHet(iso)) gtOk = false;
    var xmL = xmLate(iso, ct, gtX);
    // 20/11/2026: giới hạn số ngày báo sai, bổ sung công mỗi tháng theo quy định công ty
    var bsMx = X.HS && X.HS.bs ? +X.HS.bs.max || 0 : 0, bsDa = (st.bao_sai || []).filter(function (b) { return b.ngay.slice(0, 7) === iso.slice(0, 7) && b.ngay !== iso; }).length, bsHet = bsMx > 0 && !bs && bsDa >= bsMx;
    openSheet(THU[isoDow(iso)] + ', ' + vnD(iso), '<dl class="kv2 nvx-dd">' + rows.map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + r[1] + '</dd>'; }).join('') + '</dl>' + (choDb ? '<div class="msg warn" style="margin:12px 0 0"><b>' + (gtPs ? 'Giải trình quên chấm đã được duyệt – giờ giải trình chưa vào bảng công' : 'Có lượt chấm sau lần cập nhật bảng công (' + fTime(c.chot) + ' ' + fDate(c.chot).slice(0, 5) + ')') + '</b><br><span class="small">Ký hiệu, đi muộn, tăng ca của ngày này sẽ được tính lại khi phòng nhân sự đồng bộ phần mềm. Bạn không cần báo sai.</span></div>' : '') +
      (gtD ? gtCard(gtD, true) : '') + (xmL ? '<button type="button" class="btn pri full" id="xm-gt" style="margin-top:12px">' + ni('xm', 17) + 'Giải trình / xin đi muộn ' + xmL.phut + ' phút</button>' : '') + (gtOk && !bsHet ? '<button type="button" class="btn pri full" id="gt-mo" style="margin-top:12px">' + ni('form', 17) + 'Giải trình quên chấm ' + (!gtX.vao && !gtX.ra ? (gtX.one ? 'vào / ra' : 'vào, ra') : !gtX.vao ? 'vào' : 'ra') + '</button>' : '') +
      (bs ? '<div class="msg ' + (bs.trang_thai === 'Đã duyệt' ? 'ok' : bs.trang_thai === 'Từ chối' ? 'err' : bs.trang_thai === 'Chuyển HCNS' ? 'inf' : 'warn') + '" style="margin:12px 0 0"><b>Bạn đã báo sai ngày này</b> <span class="pill ' + (bs.trang_thai === 'Đã duyệt' ? 'ok' : bs.trang_thai === 'Từ chối' ? 'err' : bs.trang_thai === 'Chuyển HCNS' ? 'inf' : 'no') + '">' + esc(bs.trang_thai || 'Chờ duyệt') + '</span> (' + fTime(bs.tao) + ' ' + fDate(bs.tao).slice(0, 5) + '): ' + esc(bs.noi_dung) + (bs.nguoi_duyet ? '<br><span class="small">' + (bs.trang_thai === 'Chờ duyệt' ? 'Người tiếp nhận: ' : 'Người xử lý: ') + esc(bs.nguoi_duyet) + '</span>' : '') + (bs.ly_do_tc ? '<br><span class="small ' + (bs.trang_thai === 'Từ chối' ? 'bad-t' : '') + '">' + (bs.trang_thai === 'Từ chối' ? 'Lý do từ chối: ' : 'Ghi chú: ') + esc(bs.ly_do_tc) + '</span>' : '') + '</div>' : '') +
      (iso <= X.tIso && bsMx > 0 ? '<p class="small muted" style="margin:10px 0 0">Công ty cho báo sai, bổ sung công tối đa <b>' + bsMx + ' ngày/tháng</b> – tháng này bạn đã dùng ' + (bsDa + (bs ? 1 : 0)) + '/' + bsMx + '.</p>' : '') +
      (iso <= X.tIso && bsHet ? '<div class="msg warn" style="margin:10px 0 0">Tháng này bạn đã dùng hết ' + bsMx + ' lượt báo sai, bổ sung công. Trường hợp đặc biệt báo quản lý hoặc nhân sự để sửa trực tiếp.</div>' : '') +
      (iso <= X.tIso && !bsHet ? '<button type="button" class="btn full" id="bs-mo" style="margin-top:12px">' + (bs ? 'Sửa nội dung báo sai' : 'Báo sai ngày này') + '</button><div id="bs-f" hidden><label class="lbl" for="bs-nd">Sai thế nào? (ví dụ: vào lúc 07:55, máy không ghi)</label><textarea id="bs-nd" rows="3" maxlength="300">' + esc(bs ? bs.noi_dung : '') + '</textarea><div class="nvx-2" style="margin-top:8px">' + (bs ? '<button class="btn" id="bs-xoa">Rút lại</button>' : '<span></span>') + '<button class="btn pri" id="bs-go">Gửi HCNS &amp; Quản lý</button></div><div id="bs-r"></div></div>' : ''));
    if ($('#bs-mo')) $('#bs-mo').onclick = function () { this.hidden = true; $('#bs-f').hidden = false; $('#bs-nd').focus(); };
    if ($('#gt-mo')) $('#gt-mo').onclick = function () { gtOpen(iso); };
    if ($('#xm-gt')) $('#xm-gt').onclick = function () { xmOpen({ iso: iso, kieu: 'muon', gio: xmL.vao }); };
    var bsSend = function (xoa) { var nd = $('#bs-nd').value.trim(); if (!nd && !xoa) { $('#bs-nd').focus(); return; } api('/api/bao-sai-ngay', { ngay: iso, noi_dung: nd || (bs && bs.noi_dung) || '-', xoa: xoa ? 1 : 0 }).then(function (j) { if (!j.ok) { $('#bs-r').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; } closeSheet(); boot('<div class="msg ok">' + (xoa ? 'Đã rút lại báo sai ngày ' + vnD(iso) : 'Đã gửi báo sai ngày ' + vnD(iso) + ' đến HCNS & Quản lý. Ô ngày này được đánh dấu cảnh báo trong bảng tổng hợp công') + '.</div>'); }); };
    if ($('#bs-go')) $('#bs-go').onclick = function () { bsSend(false); };
    if ($('#bs-xoa')) $('#bs-xoa').onclick = function () { bsSend(true); };
  }; });
  if ($('#call')) $('#call').onclick = function () { NVT.cAll = !NVT.cAll; var y = scrY(); nvView(st); scrTop(y); };
  app.querySelectorAll('[data-ld]').forEach(function (b) { b.onclick = function () {
    var iso = b.getAttribute('data-ld'), LE = leMap(HS), rows = [], dn = (st.don || []).filter(function (d) { return d.trang_thai !== 'Đã hủy' && d.trang_thai !== 'Từ chối' && iso >= d.tu && iso <= d.den; })[0], body = '';
    if (LE[iso]) { body += '<div class="nvx-ldh hol"><b>' + esc(LE[iso]) + '</b><span>Ngày nghỉ lễ, tết theo lịch của công ty – nghỉ, vẫn hưởng lương ngày đó.</span></div>'; if (dn) body += '<p class="nvx-note">Đơn nghỉ của bạn trùng ngày lễ nên ngày này không trừ phép.</p>'; }
    else if (dn) { var DS = { 'Chờ duyệt': 'no', 'Đã duyệt': 'ok' }; body += '<div class="nvx-ldh leave"><b>' + esc(dn.loai) + '</b><span class="pill ' + (DS[dn.trang_thai] || 'inf') + '">' + esc(dn.trang_thai) + '</span></div><dl class="kv2 nvx-dd"><dt>Số đơn</dt><dd>' + esc(dn.so) + '</dd><dt>Thời gian</dt><dd>' + vnD(dn.tu) + (dn.den !== dn.tu ? ' – ' + vnD(dn.den) : '') + '</dd>' + (dn.so_ngay ? '<dt>Số ngày</dt><dd>' + num(dn.so_ngay) + '</dd>' : '') + (dn.ly_do ? '<dt>Lý do</dt><dd>' + esc(dn.ly_do) + '</dd>' : '') + '<dt>Người duyệt</dt><dd>' + esc(dn.nguoi_duyet || 'Phòng nhân sự') + '</dd>' + (dn.ban_giao ? '<dt>Phụ trách thay</dt><dd>' + esc(String(dn.ban_giao).split('|')[1] || dn.ban_giao) + '</dd>' : '') + (dn.ngay_duyet ? '<dt>Ngày duyệt</dt><dd>' + vnD(dn.ngay_duyet) + '</dd>' : '') + '</dl><button type="button" class="btn full" data-tab-go="don" style="margin-top:12px">Xem ở mục Đơn</button>'; }
    else if (X.L) { var r = X.L.d.filter(function (x) { return x.ngay === iso; })[0]; if (r) body += '<div class="lk-day">' + lParts(X.L, r.ca).map(function (x) { return '<div class="it" style="--c:' + x.mau + '"><span><b>' + esc(x.kh ? (LKKH[r.ca] || x.ten) : (x.ten || x.id)) + '</b><small>' + esc(x.kh ? x.ten : x.vao + '–' + x.ra + (x.gio ? ' · ' + String(x.gio).replace('.', ',') + ' giờ' : '') + (!x.kh && r.cn && r.cn[x.id] ? ' · ' + lCnName(X.L, r.cn[x.id]) : '') + (lSomT(x, lDow(iso)) ? ' · ' + lSomT(x, lDow(iso)) : '')) + '</small></span></div>'; }).join('') + '</div>'; }
    openSheet(THU[isoDow(iso)] + ', ' + vnD(iso), body || '<p class="nvx-note">Không có ghi chú.</p>');
    var g = sh.querySelector('[data-tab-go]'); if (g) g.onclick = function () { closeSheet(); NVT.tab = 'don'; nvView(st); scrTop(0); };
  }; });
  if ($('#xn-tog')) $('#xn-tog').onclick = function () { NVT.xnMin = true; draw(); };
  if ($('#xn-open')) $('#xn-open').onclick = function () { if (X.need) BC.ym = X.need.ym; NVT.xnMin = false; draw(); };
  if ($('#xn-ok')) { var need = X.need; $('#xn-ok').onclick = function () { api('/api/xac-nhan-cong', { ym: need.ym, dong_y: true }).then(function (j) { if (j.ok) boot('<div class="msg ok">Đã xác nhận công tháng ' + need.ym.slice(5) + '. Cảm ơn bạn.</div>'); else $('#xn-res').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; }); };
    $('#xn-sai').onclick = function () { $('#xn-f').style.display = ''; $('#xn-ph').focus(); };
    $('#xn-go').onclick = function () { api('/api/xac-nhan-cong', { ym: need.ym, dong_y: false, phan_hoi: $('#xn-ph').value }).then(function (j) { if (j.ok) boot('<div class="msg ok">Đã gửi phản hồi cho HCNS & Quản lý.</div>'); else $('#xn-res').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; }); }; }
  // đơn
  function loadOrg() { return ORG ? Promise.resolve(ORG) : api('/api/to-chuc').then(function (j) { if (j.ok) ORG = j; return ORG; }); }
  // 11/11 18:24 anh: tạo đơn mở dạng bảng trượt, có nút Hủy
  /* ----- 25/11/2026 (1.0.5): GIẢI TRÌNH QUÊN CHẤM CÔNG kèm ảnh minh chứng – gửi người duyệt đơn nghỉ; duyệt xong giờ tự vào bảng công ----- */
  function gtMin() { var y = +X.tIso.slice(0, 4), m = +X.tIso.slice(5, 7) - 1; if (m < 1) { m = 12; y--; } return y + '-' + (m < 10 ? '0' : '') + m + '-01'; } // đầu tháng trước – khớp khoảng phần mềm đồng bộ công
  function gtWork(iso) { return !!xmCa(st, X.HS, iso); }
  // 05/12/2026 (1.0.10): ca hôm nay đã kết thúc chưa (ca qua đêm / chưa rõ ca → coi như chưa)
  function caHet(iso) { var ca = xmCa(st, X.HS, iso); if (!ca || !ca.ra || !ca.vao) return false; var ra = hmM(ca.ra); if (ra === null || ra <= hmM(ca.vao)) return false; return hmM(fTime(Date.now())) >= ra; }
  // 05/12/2026 (1.0.10): ngày có đi muộn → nút "Giải trình / xin đi muộn" mở đơn Xin đi muộn điền sẵn (chỉ khi công ty bật đơn, cho gửi sau, còn hạn, chưa có đơn)
  function xmLate(iso, ct, gx) {
    var XC = st.xm_cfg || {}, v0 = gx && (gx.vao || gx.one); if (!XC.on || XC.han === 'truoc' || iso > X.tIso || !v0) return null;
    if (XC.han === 'n' ? iso < isoAdd(X.tIso, -(+XC.n || 0)) : iso !== X.tIso) return null;
    if ((st.xm || []).some(function (x) { return x.ngay === iso && x.kieu === 'muon' && x.trang_thai !== 'Đã hủy' && x.trang_thai !== 'Từ chối'; })) return null;
    var ca = xmCa(st, X.HS, iso), ph = ct && ct[2] ? +ct[2] : 0;
    if (!ph && ca && ca.vao) { var v = hmM(v0), a = hmM(ca.vao) - (+ca.som || 0), r = hmM(ca.ra); if (r !== null && r <= hmM(ca.vao)) r += 1440; if (v !== null && r !== null && v > a && v < (hmM(ca.vao) + r) / 2) ph = v - a; } // chưa có bảng công gửi về: tính theo lượt chấm + giờ ca
    return ph > 0 ? { phut: ph, vao: v0 } : null;
  }
  function gtNeed(iso) { // giờ vào / ra đã có của ngày: First-in / Last-out + bảng công đã gửi (mở cho phép giải trình khi chấm đúp 1 đầu)
    var o = { vao: '', ra: '', one: '' };
    var dayP = (st.thang || []).filter(function (r) { return fDate(r.t) === vnD(iso); }).sort(function (a, b) { return a.t - b.t; });
    if (dayP.length > 1 && (dayP[dayP.length - 1].t - dayP[0].t) >= 15 * 60e3) {
      var ca = xmCa(st, X.HS, iso), midT = null;
      if (ca && ca.vao && ca.ra) {
        var v0 = hmM(ca.vao), r0 = hmM(ca.ra);
        if (v0 !== null && r0 !== null) { if (r0 <= v0) r0 += 1440; var d0 = new Date(dayP[0].t + 7 * 3600e3); var day0 = Date.UTC(d0.getUTCFullYear(), d0.getUTCMonth(), d0.getUTCDate()) - 7 * 3600e3; midT = day0 + Math.round((v0 + r0) / 2) * 60e3; }
      }
      var allAppV = dayP.every(function (r) { return r.cach !== 'may' && r.loai === 'vao'; });
      var allAppR = dayP.every(function (r) { return r.cach !== 'may' && r.loai === 'ra'; });
      var shortSpan = (dayP[dayP.length - 1].t - dayP[0].t) < 2 * 3600e3;
      var samePre = midT != null && dayP.every(function (r) { return r.t < midT; });
      var samePost = midT != null && dayP.every(function (r) { return r.t >= midT; });
      if (allAppV || samePre) { o.vao = fTime(dayP[0].t); }
      else if (allAppR || samePost) { o.ra = fTime(dayP[dayP.length - 1].t); }
      else if (shortSpan) { o.one = fTime(dayP[0].t) + '–' + fTime(dayP[dayP.length - 1].t); }
      else { o.vao = fTime(dayP[0].t); o.ra = fTime(dayP[dayP.length - 1].t); }
    } else if (dayP.length) {
      o.one = fTime(dayP[0].t);
    }
    var c = (st.cong || []).filter(function (x) { return x.ym === iso.slice(0, 7); })[0], ct = c && c.du_lieu && c.du_lieu.ct ? c.du_lieu.ct[iso.slice(8)] : null;
    if (ct) {
      if (o.one && ct[0] && ct[1] && String(o.one).indexOf('–') < 0) { o.vao = ct[0]; o.ra = ct[1]; o.one = ''; }
      else if (!o.one) { if (!o.vao && ct[0]) o.vao = ct[0]; if (!o.ra && ct[1]) o.ra = ct[1]; }
    }
    return o;
  }
  function gtImgs(g) { var h = ''; for (var i = 0; i < (+g.anh || 0); i++) h += '<a href="/api/gt-anh?so=' + encodeURIComponent(g.so) + '&i=' + i + '" target="_blank" rel="noopener"><img alt="Ảnh minh chứng ' + (i + 1) + '" loading="lazy" src="/api/gt-anh?so=' + encodeURIComponent(g.so) + '&i=' + i + '"></a>'; return h ? '<div class="gt-imgs">' + h + '</div>' : ''; }
  function gtCard(g, box) { var DS = { 'Chờ duyệt': 'no', 'Đã duyệt': 'ok', 'Từ chối': 'err' };
    return '<div class="' + (box ? 'msg ' + (g.trang_thai === 'Đã duyệt' ? 'ok' : g.trang_thai === 'Từ chối' ? 'err' : 'warn') : '') + '" style="' + (box ? 'margin:12px 0 0' : '') + '"><b>Giải trình quên chấm</b> <span class="pill ' + (DS[g.trang_thai] || 'inf') + '">' + esc(g.trang_thai) + '</span><br>' + [g.vao ? 'Giờ vào ' + esc(g.vao) : '', g.ra ? 'Giờ ra ' + esc(g.ra) : ''].filter(Boolean).join(' · ') + (g.ly_do ? '<br><span class="small">' + esc(g.ly_do) + '</span>' : '') + (g.nguoi_duyet ? '<br><span class="small">' + (g.trang_thai === 'Chờ duyệt' ? 'Người được duyệt: ' : 'Người duyệt: ') + esc(g.nguoi_duyet) + '</span>' : '') + (g.ly_do_tc ? '<br><span class="small bad-t">Lý do từ chối: ' + esc(g.ly_do_tc) + '</span>' : '') + (g.trang_thai === 'Đã duyệt' ? '<br><span class="small">Giờ đã được cộng vào bảng công.</span>' : '') + gtImgs(g) + '</div>'; }
  function gtShrink(file) { // nén ảnh trên điện thoại: cạnh dài ≤ 1600 px, JPEG – thường 150–400 KB
    return new Promise(function (ok, no) { var r = new FileReader(); r.onerror = function () { no(new Error('Không đọc được ảnh')); }; r.onload = function () { var im = new Image(); im.onerror = function () { no(new Error('Không mở được ảnh')); }; im.onload = function () {
      var go = function (mx, q) { var k = Math.min(1, mx / Math.max(im.width, im.height)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * k)); c.height = Math.max(1, Math.round(im.height * k)); var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q); };
      var d = go(1600, 0.74); if (d.length > 820000) d = go(1280, 0.66); if (d.length > 820000) d = go(1024, 0.6); ok(d); }; im.src = r.result; }; r.readAsDataURL(file); }); }
  function bsOpen(iso0, preNd) {
    openSheet('Báo sai công', '<div class="nvx-form"><div id="b-quota"></div><label class="lbl" for="b-ngay">Ngày bị sai công</label>' + vnDateBox('b-ngay', iso0 || X.tIso) + '<div class="xm-ca" id="b-info" aria-live="polite"></div>' +
      '<label class="lbl" for="b-nd">Sai thế nào? (ví dụ: vào lúc 07:55, app/máy ghi nhận muộn)</label><textarea id="b-nd" rows="3" maxlength="300">' + esc(preNd || '') + '</textarea>' +
      '<p class="nvx-note">HCNS &amp; Quản lý sẽ thấy cảnh báo ở ô công ngày này trong bảng tổng hợp công để kiểm tra và điều chỉnh.</p>' +
      '<div id="b-res"></div><div class="nvx-2" id="b-act"><button type="button" class="btn" id="b-huy">Hủy</button><button type="button" class="btn pri" id="b-go">Gửi HCNS &amp; Quản lý</button></div></div>');
    $('#b-huy').onclick = closeSheet; sh.querySelectorAll('.nvx-date').forEach(vnDateBind);
    var curBs = null, updB = function () {
      var iso = vnIso($('#b-ngay').value), box = $('#b-info'), qBox = $('#b-quota'), go = $('#b-go');
      if (qBox) { var mq = monthQuotaInfo(st, (iso || X.tIso).slice(0, 7)); qBox.innerHTML = mq.bsMax > 0 ? '<div style="margin-bottom:8px">' + quotaBadgeHtml('báo sai / bổ sung công', mq.bsUsed, mq.bsMax, mq.mm) + '</div>' : ''; }
      if (!iso) { curBs = null; box.innerHTML = '<span class="muted">Nhập ngày dạng dd/mm/yyyy.</span>'; if (go) go.disabled = false; return; }
      var n = gtNeed(iso), bs = (st.bao_sai || []).filter(function (b) { return b.ngay === iso; })[0];
      curBs = bs || null;
      var bsMx = X.HS && X.HS.bs ? +X.HS.bs.max || 0 : 0, bsDa = (st.bao_sai || []).filter(function (b) { return b.ngay.slice(0, 7) === iso.slice(0, 7) && b.ngay !== iso; }).length, bsHet = bsMx > 0 && !bs && bsDa >= bsMx;
      var info = n.one ? 'Đã có 1 lượt chấm ' + esc(n.one) : '<span class="gt-need"><span>' + (n.vao ? 'Giờ vào ' + esc(n.vao) : 'Chưa có giờ vào') + '</span><span>' + (n.ra ? 'Giờ ra ' + esc(n.ra) : 'Chưa có giờ ra') + '</span></span>';
      if (bs) {
        info += '<span class="muted">Đã báo sai trước đó (' + fTime(bs.tao) + ' ' + fDate(bs.tao).slice(0, 5) + ') – gửi lại để cập nhật nội dung.</span>';
        if (!$('#b-nd').value.trim()) $('#b-nd').value = bs.noi_dung || '';
      }
      if (iso > X.tIso) info += '<b class="bad-t">Chỉ báo sai cho hôm nay hoặc ngày đã qua.</b>';
      else if (bsHet) info += '<b class="bad-t">Tháng này bạn đã dùng hết ' + bsMx + ' lượt báo sai / bổ sung công.</b>';
      box.innerHTML = info;
      if (go) { go.disabled = iso > X.tIso || bsHet; go.textContent = bs ? 'Cập nhật báo sai' : 'Gửi HCNS & Quản lý'; }
      var xBtn = $('#b-xoa');
      if (bs && !xBtn) {
        var xb = document.createElement('button'); xb.type = 'button'; xb.className = 'btn'; xb.id = 'b-xoa'; xb.textContent = 'Rút lại';
        xb.onclick = function () { sendB(true); };
        $('#b-act').insertBefore(xb, go);
      } else if (!bs && xBtn) xBtn.remove();
    };
    var sendB = function (xoa) {
      var iso = vnIso($('#b-ngay').value), nd = $('#b-nd').value.trim(), b = $('#b-go');
      if (!iso) { $('#b-res').innerHTML = '<div class="msg err">Nhập ngày theo dạng dd/mm/yyyy.</div>'; $('#b-ngay').focus(); return; }
      if (!nd && !xoa) { $('#b-res').innerHTML = '<div class="msg err">Ghi rõ sai thế nào để HCNS &amp; Quản lý kiểm tra.</div>'; $('#b-nd').focus(); return; }
      b.disabled = true;
      api('/api/bao-sai-ngay', { ngay: iso, noi_dung: nd || (curBs && curBs.noi_dung) || '-', xoa: xoa ? 1 : 0 }).then(function (j) {
        b.disabled = false;
        if (!j.ok) { $('#b-res').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; }
        closeSheet(); boot('<div class="msg ok">' + (xoa ? 'Đã rút lại báo sai ngày ' + vnD(iso) : 'Đã gửi báo sai ngày ' + vnD(iso) + ' đến HCNS & Quản lý. Ô ngày này được đánh dấu cảnh báo trong bảng tổng hợp công') + '.</div>');
      });
    };
    ['input', 'change', 'blur'].forEach(function (ev) { $('#b-ngay').addEventListener(ev, updB); }); updB();
    $('#b-go').onclick = function () { sendB(false); };
  }
  function gtOpen(iso0) {
    var G = st.gt_cfg || {}, nd = st.nguoi_duyet || [], pics = [];
    openSheet('Giải trình quên chấm công', '<div class="nvx-form"><div id="g-quota"></div><label class="lbl" for="g-ngay">Ngày quên chấm</label>' + vnDateBox('g-ngay', iso0 || X.tIso) + '<div class="xm-ca" id="g-ca" aria-live="polite"></div>' +
      '<div class="nvx-2 tight"><div><label class="lbl" for="g-vao">Giờ vào thực tế</label><input type="time" id="g-vao" step="60"></div><div><label class="lbl" for="g-ra">Giờ ra thực tế</label><input type="time" id="g-ra" step="60"></div></div>' +
      '<p class="nvx-note">Chỉ điền giờ bị thiếu (nếu ngày đã có 1 lượt máy chấm, chỉ điền Giờ vào hoặc Giờ ra; nếu điền Giờ vào, lượt máy chấm sẽ tự chuyển thành Giờ ra). Người duyệt đồng ý thì giờ này được cộng vào bảng công.</p>' +
      '<label class="lbl" for="g-ly">Lý do</label><textarea id="g-ly" rows="2" maxlength="300"></textarea>' +
      '<label class="lbl">Ảnh minh chứng ' + (G.anh ? '<b class="bad-t">(bắt buộc)</b>' : '(không bắt buộc)') + ' · tối đa 3 ảnh</label><div class="gt-ph" id="g-ph"></div>' +
      '<label class="btn full gt-add" id="g-add" for="g-file">' + ni('cam', 18) + 'Chụp hoặc chọn ảnh</label><input type="file" id="g-file" accept="image/*" multiple hidden>' +
      '<p class="nvx-note">Ảnh giúp người duyệt xác nhận nhanh: ảnh camera ra vào, tin nhắn đã báo quản lý, ảnh tại nơi làm việc…</p>' +
      '<label class="lbl">Người duyệt</label><div class="nvx-ro">' + ni('user', 16) + '<span><b>' + esc(nd.length ? nd.join(', ') : X.HS && X.HS.ql_ten ? X.HS.ql_ten : 'Phòng nhân sự') + '</b><small>' + (nd.length > 1 ? 'Một trong những người này duyệt là giải trình được xử lý' : 'Cùng người duyệt đơn nghỉ của bạn') + '</small></span></div>' +
      '<div id="g-res"></div><div class="nvx-2"><button type="button" class="btn" id="g-huy">Hủy</button><button type="button" class="btn pri" id="g-go">Gửi giải trình</button></div></div>');
    $('#g-huy').onclick = closeSheet; sh.querySelectorAll('.nvx-date').forEach(vnDateBind);
    var curNeed = { vao: '', ra: '', one: '' };
    var upd = function () { var iso = vnIso($('#g-ngay').value), box = $('#g-ca'), v = $('#g-vao'), r = $('#g-ra'), qBox = $('#g-quota'); if (qBox) { var mq = monthQuotaInfo(st, (iso || X.tIso).slice(0, 7)); qBox.innerHTML = mq.bsMax > 0 ? '<div style="margin-bottom:8px">' + quotaBadgeHtml('giải trình quên chấm / báo sai công', mq.bsUsed, mq.bsMax, mq.mm) + '</div>' : ''; } if (!iso) { curNeed = { vao: '', ra: '', one: '' }; box.innerHTML = '<span class="muted">Nhập ngày dạng dd/mm/yyyy.</span>'; return; }
      var n = gtNeed(iso), ca = xmCa(st, X.HS, iso), wasVDis = v.disabled, wasRDis = r.disabled, go = $('#g-go'); curNeed = n; v.disabled = !!n.vao; r.disabled = !!n.ra; if (n.vao) v.value = n.vao; else if (wasVDis) v.value = ''; if (n.ra) r.value = n.ra; else if (wasRDis) r.value = ''; if (go) go.disabled = !!(n.vao && n.ra);
      var needHtml = '';
      if (n.one) {
        needHtml = '<span class="gt-need"><span>Đã có 1 lượt chấm ' + esc(n.one) + '</span><span class="miss">Điền giờ vào hoặc giờ ra bị thiếu</span></span>';
        if (ca) {
          var caV = hmM(ca.vao), caR = hmM(ca.ra), oneM = hmM(n.one);
          if (caV !== null && caR !== null && oneM !== null && !v.value && !r.value) {
            var mid = (caV + (caR <= caV ? caR + 1440 : caR)) / 2;
            if (oneM >= mid) v.value = ca.vao;
            else if (iso < X.tIso) r.value = ca.ra;
          }
        }
      } else {
        needHtml = '<span class="gt-need"><span class="' + (n.vao ? '' : 'miss') + '">' + (n.vao ? 'Đã có giờ vào ' + esc(n.vao) : 'Thiếu giờ vào') + '</span><span class="' + (n.ra ? '' : 'miss') + '">' + (n.ra ? 'Đã có giờ ra ' + esc(n.ra) : 'Thiếu giờ ra') + '</span></span>' + (n.vao && n.ra ? '<b class="bad-t">Ngày này đã đủ giờ vào, ra (không thuộc diện quên chấm). Nếu giờ chấm sai: bấm vào ngày trong mục Công → Báo sai ngày này.</b><button type="button" class="btn sm" id="g-to-bs" style="margin-top:8px">Chuyển sang Báo sai ngày này</button>' : '');
        if (ca && !n.vao && !v.value) v.value = ca.vao; if (ca && !n.ra && !r.value && iso < X.tIso) r.value = ca.ra;
      }
      box.innerHTML = (ca ? '<span>' + ni('clock', 15) + 'Ca ngày ' + vnD(iso).slice(0, 5) + ': <b>' + esc(ca.vao + '–' + ca.ra) + '</b></span>' : '') + needHtml; if ($('#g-to-bs')) $('#g-to-bs').onclick = function () { bsOpen(iso, $('#g-ly').value.trim()); }; };
    ['input', 'change', 'blur'].forEach(function (ev) { $('#g-ngay').addEventListener(ev, upd); }); upd();
    ['input', 'change'].forEach(function (ev) {
      $('#g-vao').addEventListener(ev, function () { if (curNeed && curNeed.one && this.value) $('#g-ra').value = ''; });
      $('#g-ra').addEventListener(ev, function () { if (curNeed && curNeed.one && this.value) $('#g-vao').value = ''; });
    });
    var drawPics = function () { $('#g-ph').innerHTML = pics.map(function (d, i) { return '<span class="gt-th"><img alt="Ảnh ' + (i + 1) + '" src="' + d + '"><button type="button" data-gx="' + i + '" aria-label="Bỏ ảnh ' + (i + 1) + '">×</button></span>'; }).join(''); $('#g-add').hidden = pics.length >= 3; $('#g-ph').querySelectorAll('[data-gx]').forEach(function (b) { b.onclick = function () { pics.splice(+b.getAttribute('data-gx'), 1); drawPics(); }; }); };
    $('#g-file').onchange = function () { var fs = Array.prototype.slice.call(this.files || []).slice(0, 3 - pics.length), inp = this; $('#g-res').innerHTML = fs.length ? '<div class="msg">Đang nén ảnh…</div>' : '';
      fs.reduce(function (p, f) { return p.then(function () { return gtShrink(f).then(function (d) { if (pics.length < 3) pics.push(d); }); }); }, Promise.resolve()).then(function () { inp.value = ''; $('#g-res').innerHTML = ''; drawPics(); }, function (e) { inp.value = ''; $('#g-res').innerHTML = '<div class="msg err">' + esc(e.message) + '</div>'; drawPics(); }); };
    $('#g-go').onclick = function () { var iso = vnIso($('#g-ngay').value), v = $('#g-vao'), r = $('#g-ra'), b = this, err = function (t, el) { $('#g-res').innerHTML = '<div class="msg err">' + t + '</div>'; if (el) el.focus(); };
      if (!iso) return err('Nhập ngày quên chấm theo dạng dd/mm/yyyy.', $('#g-ngay'));
      var vv = v.disabled ? '' : v.value, rr = r.disabled ? '' : r.value; if (!vv && !rr) return err('Nhập giờ vào hoặc giờ ra bị thiếu.', v.disabled ? r : v);
      if (curNeed && curNeed.one) {
        if (vv && rr) return err('Ngày này đã có 1 lượt chấm lúc ' + curNeed.one + ' – chỉ điền giờ vào hoặc giờ ra bị thiếu.', v);
        if (vv && hmM(curNeed.one) - hmM(vv) < 15) return err('Giờ vào giải trình phải trước lượt máy chấm (' + curNeed.one + ') ít nhất 15 phút.', v);
        if (rr && hmM(rr) - hmM(curNeed.one) < 15) return err('Giờ ra giải trình phải sau lượt máy chấm (' + curNeed.one + ') ít nhất 15 phút.', r);
      }
      if (!$('#g-ly').value.trim()) return err('Ghi lý do quên chấm.', $('#g-ly'));
      if (G.anh && !pics.length) return err('Công ty yêu cầu kèm ít nhất 1 ảnh minh chứng.');
      b.disabled = true; b.textContent = 'Đang gửi…';
      api('/api/giai-trinh', { ngay: iso, vao: vv, ra: rr, ly_do: $('#g-ly').value, anh: pics }).then(function (j) { b.disabled = false; b.textContent = 'Gửi giải trình'; if (j.ok) { closeSheet(); boot('<div class="msg ok">Đã gửi giải trình ' + esc(j.so) + '. Người duyệt đồng ý thì giờ được cộng vào bảng công; kết quả cập nhật ở mục Đơn.</div>'); } else err(esc(j.loi)); }); };
  }
  if ($('#gt-tao')) $('#gt-tao').onclick = function () { gtOpen(''); };
  app.querySelectorAll('[data-ghuy]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); if (confirmBox('Hủy giải trình ' + a.getAttribute('data-ghuy') + '?')) api('/api/giai-trinh', { huy: a.getAttribute('data-ghuy') }).then(function (j) { boot(j.ok ? '<div class="msg ok">Đã hủy giải trình.</div>' : '<div class="msg err">' + esc(j.loi) + '</div>'); }); }; });
  function donOpen(pre) { // 25/11/2026 1.0.5: mở từ ô chọn Tạo đơn (pre = loại đơn chọn sẵn)
    // 25/11/2026 (1.0.5): thêm loại đơn công ty tự tạo (VD Đơn đi công tác, Đơn làm việc tại nhà) – HS.dh[tên].c = 1
    var DHA = (X.HS && X.HS.dh) || {}, dTu = Object.keys(DHA).filter(function (l) { return DHA[l] && DHA[l].c && !DHA[l].off; });
    var baseOpts = ['Nghỉ phép năm', 'Nghỉ việc riêng có lương', 'Nghỉ ốm', 'Nghỉ thai sản', 'Nghỉ không lương', 'Làm việc Online'].filter(function (l) { var D = DHA[l]; return !(D && D.off); });
    var DON_MO = {
      'Nghỉ phép năm': '<b>Hưởng nguyên lương · Trừ quỹ phép năm.</b> Dùng cho nghỉ việc cá nhân thông thường.',
      'Nghỉ việc riêng có lương': '<b>Hưởng nguyên lương · Không trừ phép năm.</b> Chỉ áp dụng theo Điều 115 BLLĐ: bản thân kết hôn (3 ngày), con kết hôn (1 ngày), cha/mẹ hai bên, vợ/chồng, con mất (3 ngày).',
      'Nghỉ ốm': '<b>BHXH chi trả (không tính lương công ty) · Không trừ phép năm.</b> Cần có Giấy chứng nhận nghỉ việc hưởng BHXH.',
      'Nghỉ thai sản': '<b>Hưởng chế độ BHXH · Không trừ phép năm.</b> Áp dụng theo hồ sơ thai sản.',
      'Nghỉ không lương': '<b>Không hưởng lương · Không trừ phép năm.</b> Dùng khi đã hết phép năm hoặc nghỉ theo thỏa thuận.',
      'Làm việc Online': '<b>Hưởng lương bình thường · Tối đa 1 ngày/tháng (2 buổi).</b> Bắt buộc nhập Kế hoạch công việc.'
    };
    openSheet('Tạo đơn', '<div class="nvx-form"><div class="lbl-row"><label class="lbl" for="d-loai">Loại đơn</label><button type="button" class="don-info-btn" id="d-info-btn" aria-expanded="false" aria-controls="d-help-box">' + ni('help', 14) + '<span>Phân biệt loại đơn</span></button></div><div class="don-help-box" id="d-help-box" hidden><div class="don-help-hd"><span>Khi nào chọn loại đơn nào?</span><button type="button" id="d-help-close">Đóng</button></div><div id="d-help-list"></div></div><select id="d-loai">' + baseOpts.map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; }).join('') + (dTu.length ? '<optgroup label="Loại đơn khác của công ty">' + dTu.map(function (l) { return '<option value="' + esc(l) + '">' + esc(l) + '</option>'; }).join('') + '</optgroup>' : '') + '</select><p class="nvx-note xm-rule" id="d-mo" hidden></p><div class="dqp dqp-me" id="d-qp" hidden></div><div class="nvx-note xm-rule" id="d-onl" hidden></div><p class="nvx-note xm-rule" id="d-han" hidden></p>' +
      '<div class="nvx-2 tight"><div><label class="lbl" for="d-tu">Từ ngày</label>' + vnDateBox('d-tu') + '</div><div><label class="lbl" for="d-den">Đến ngày</label>' + vnDateBox('d-den') + '</div></div>' +
      '<div id="d-bw"><label class="lbl" for="d-buoi" id="d-buoi-lbl">Thời gian nghỉ</label><select id="d-buoi"><option value="">Cả ngày</option><option value="S">Nửa ngày – buổi sáng</option><option value="C">Nửa ngày – buổi chiều</option></select><p class="nvx-note" id="d-buoi-note" style="margin:4px 0 0">Nghỉ nửa ngày: để trống Đến ngày hoặc chọn cùng ngày. Buổi còn lại vẫn chấm công bình thường.</p></div>' +
      '<div id="d-kh-wrap" hidden><label class="lbl" for="d-kh">Kế hoạch công việc khi làm Online *</label><textarea id="d-kh" rows="3" maxlength="1000" placeholder="Ghi rõ các đầu việc dự kiến hoàn thành khi làm Online..."></textarea></div>' +
      '<label class="lbl" for="d-ly" id="d-ly-lbl">Lý do</label><textarea id="d-ly" rows="2" maxlength="300" placeholder="Ví dụ: việc gia đình"></textarea>' +
      '<label class="lbl">Người duyệt</label><div class="nvx-ro">' + ni('user', 16) + '<span><b>' + esc((st.nguoi_duyet || []).length ? st.nguoi_duyet.join(', ') : HS && HS.ql_ten ? HS.ql_ten : 'Phòng nhân sự') + '</b><small>' + ((st.nguoi_duyet || []).length > 1 ? 'Một trong những người này duyệt là đơn được xử lý' : HS && HS.ql_ten ? 'Quản lý trực tiếp · không đổi được' : 'Bạn không có quản lý trực tiếp') + '</small></span></div>' +
      '<label class="lbl">Người cần tiếp nhận thông tin</label>' +
      '<div class="cc-box" id="d-cc-box"><div class="cc-chips" id="d-cc-chips"><button type="button" class="cc-add" id="d-cc-btn">+ Chọn người</button></div><p class="nvx-note" style="margin:0">Có thể chọn nhiều người (VD: Trưởng phòng, Trưởng nhóm hoặc đồng nghiệp liên quan). Hệ thống báo khi gửi đơn và khi duyệt.</p><div class="cc-panel" id="d-cc-panel" hidden><input type="search" id="d-cc-q" placeholder="Tìm tên hoặc mã nhân viên..."><div class="cc-list" id="d-cc-list"><span class="muted small">Đang tải danh sách…</span></div></div></div>' +
      '<div id="d-res"></div><div class="nvx-2"><button type="button" class="btn" id="d-huy">Hủy</button><button type="button" class="btn pri" id="d-go">Gửi đơn</button></div></div>');
    $('#d-huy').onclick = closeSheet; sh.querySelectorAll('.nvx-date').forEach(vnDateBind);
    var onlUsedInYm = function (ym) {
      if (!ym) return 0;
      if (ym === X.tIso.slice(0, 7) && st.online_used != null) return +st.online_used || 0;
      return Math.round((st.don || []).filter(function (d) { return d.loai === 'Làm việc Online' && (d.trang_thai === 'Chờ duyệt' || d.trang_thai === 'Đã duyệt') && String(d.tu || '').slice(0, 7) === ym; }).reduce(function (s, d) { return s + (+d.so_ngay || (d.buoi ? 0.5 : 1)); }, 0) * 100) / 100;
    };
    var updOnlUi = function () {
      var isOnl = $('#d-loai').value === 'Làm việc Online';
      $('#d-kh-wrap').hidden = !isOnl;
      $('#d-ly-lbl').textContent = isOnl ? 'Lý do (không bắt buộc)' : 'Lý do';
      $('#d-ly').placeholder = isOnl ? 'Ví dụ: làm việc tại nhà theo lịch hẹn' : 'Ví dụ: việc gia đình';
      $('#d-buoi-lbl').textContent = isOnl ? 'Thời gian làm Online' : 'Thời gian nghỉ';
      $('#d-buoi-note').textContent = isOnl ? 'Làm Online nửa ngày: để trống Đến ngày hoặc chọn cùng ngày. Buổi còn lại vẫn chấm công bình thường.' : 'Nghỉ nửa ngày: để trống Đến ngày hoặc chọn cùng ngày. Buổi còn lại vẫn chấm công bình thường.';
      var box = $('#d-onl');
      if (!isOnl) { box.hidden = true; return; }
      var a = vnIso($('#d-tu').value) || X.tIso, ym = a.slice(0, 7), used = onlUsedInYm(ym), con = Math.max(0, Math.round((1 - used) * 100) / 100);
      box.hidden = false;
      box.innerHTML = ni('help', 14) + '<span>Tháng <b>' + ym.slice(5) + '/' + ym.slice(0, 4) + '</b>: đã dùng <b>' + num(used) + '/1</b> ngày làm Online (tối đa 2 buổi/tháng). ' + (con > 0 ? 'Còn lại <b>' + num(con) + '</b> ngày.' : '<b class="bad-t">Đã hết hạn mức tháng này.</b>') + '</span>';
    };
    var renderHelpList = function () {
      var list = $('#d-help-list'); if (!list) return;
      var cur = $('#d-loai').value, all = baseOpts.concat(dTu);
      list.innerHTML = all.map(function (l) {
        var D = DHA[l], desc = (D && D.mo) ? esc(D.mo) : (DON_MO[l] || 'Loại đơn riêng của công ty.');
        return '<button type="button" class="don-help-it' + (l === cur ? ' on' : '') + '" data-pick-loai="' + esc(l) + '"><b>' + esc(l) + '</b><small>' + desc + '</small></button>';
      }).join('');
      list.querySelectorAll('[data-pick-loai]').forEach(function (b) {
        b.onclick = function () { $('#d-loai').value = b.getAttribute('data-pick-loai'); $('#d-loai').onchange(); $('#d-help-box').hidden = true; $('#d-info-btn').setAttribute('aria-expanded', 'false'); };
      });
    };
    $('#d-info-btn').onclick = function () { var bx = $('#d-help-box'), open = bx.hidden; bx.hidden = !open; this.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) renderHelpList(); };
    $('#d-help-close').onclick = function () { $('#d-help-box').hidden = true; $('#d-info-btn').setAttribute('aria-expanded', 'false'); };
    var dhs = function () { var val = $('#d-loai').value, D = X.HS && X.HS.dh && X.HS.dh[val], p = $('#d-han'), pm = $('#d-mo'), moHtml = (D && D.mo) ? esc(D.mo) : (DON_MO[val] || ''); pm.hidden = !moHtml; if (moHtml) pm.innerHTML = ni('help', 14) + '<span>' + moHtml + '</span>'; if (!$('#d-help-box').hidden) renderHelpList(); if (!D || D.k === 'tudo') { p.hidden = true; return; } var a = vnIso($('#d-tu').value), b = $('#d-den').value ? vnIso($('#d-den').value) : a, isChieu = a && b === a && $('#d-buoi') && $('#d-buoi').value === 'C'; p.hidden = false; p.innerHTML = ni('help', 14) + '<span>Công ty quy định: ' + (D.k === 'truoc' ? 'gửi trước tối thiểu ' : 'cho gửi bù muộn nhất ') + esc(D.m % 1440 ? tpTxt(D.m) : D.m / 1440 + ' ngày') + (D.k === 'truoc' ? ' (tính đến giờ vào ca' + (isChieu ? ' chiều' : '') + ' ngày bắt đầu nghỉ)' : ' sau khi bắt đầu nghỉ' + (isChieu ? ' (tính từ giờ vào ca chiều)' : '')) + '.</span>'; }; if (pre && Array.prototype.some.call($('#d-loai').options, function (o) { return o.value === pre; })) $('#d-loai').value = pre; $('#d-loai').onchange = function () { dhs(); dqpMe(); updOnlUi(); }; dhs(); // 16/11 11:04: thời hạn gửi đơn nghỉ
    // 10/12/2026 (1.0.11): chọn Nghỉ phép năm → hiện phép còn và ước số còn lại sau đơn này (theo ngày làm việc trong tuần, trừ ngày lễ)
    var QPm = (X.HS && X.HS.qp) || (st.ho_so && st.ho_so.qp) || null;
    function dqpMe() { var box = $('#d-qp'); if (!box) return; if ($('#d-loai').value !== 'Nghỉ phép năm' || !QPm) { box.hidden = true; return; } var a = vnIso($('#d-tu').value), b = $('#d-den').value ? vnIso($('#d-den').value) : a, n = 0; if (a && b && b >= a) { if ($('#d-buoi') && $('#d-buoi').value && a === b) n = 0.5; else { var isSx = !!(X.HS && X.HS.lich && X.HS.lich.sx), LEm = leMap(X.HS), d = a; for (var i = 0; i < 400 && d <= b; i++) { if ((isSx || isWorkDow(X.HS && X.HS.lich, d)) && !LEm[d]) n++; var t = new Date(d + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + 1); d = t.toISOString().slice(0, 10); } } } var curY = +vp(st.now).y, qpOld = QPm.nam && +QPm.nam !== curY, tonC = QPm.ton && +QPm.ton.con > 0 ? +QPm.ton.con : 0; box.hidden = false; box.innerHTML = '<div class="dqp-k"><div><b>' + num(QPm.con) + (QPm.tong != null ? '<small>/' + num(QPm.tong) + '</small>' : '') + '</b><span>' + (qpOld ? 'Phép năm ' + QPm.nam + ' còn (chưa đồng bộ ' + curY + ')' : 'Phép năm còn') + '</span></div>' + (n ? '<div class="' + (QPm.con - n < 0 ? 'bad' : '') + '"><b>' + num(QPm.con - n) + '</b><span>Sau đơn này (khoảng ' + num(n) + ' ngày)</span></div>' : '') + (+QPm.cho ? '<div><b>' + num(QPm.cho) + '</b><span>Đang chờ duyệt</span></div>' : '') + '</div>' + (tonC ? '<p class="dqp-n muted">Gồm <b>' + num(tonC) + '</b> ngày phép tồn năm ' + ((+QPm.nam || curY) - 1) + (QPm.ton.han ? ' (dùng đến ' + vnD(QPm.ton.han) + ')' : '') + '.</p>' : '') + (n && QPm.con - n < 0 ? '<p class="dqp-w bad-t">Số ngày xin vượt phép năm còn lại – phần vượt có thể tính nghỉ không lương.</p>' : ''); }
    ['d-tu', 'd-den', 'd-buoi'].forEach(function (id) { var el = $('#' + id); if (el) { el.addEventListener('input', function () { dhs(); dqpMe(); updOnlUi(); }); el.addEventListener('change', function () { dhs(); dqpMe(); updOnlUi(); }); el.addEventListener('blur', function () { dhs(); dqpMe(); updOnlUi(); }); } }); dqpMe(); updOnlUi();
    var ccSel = [], ccAll = [];
    function renderCcChips() {
      var wrap = $('#d-cc-chips'); if (!wrap) return;
      var byMa = {}; ccAll.forEach(function (x) { byMa[x.ma] = x; });
      wrap.innerHTML = ccSel.map(function (ma) {
        var x = byMa[ma] || { ma: ma, ten: ma };
        return '<span class="cc-chip">' + esc(x.ten) + '<button type="button" data-cc-rm="' + esc(ma) + '" aria-label="Bỏ ' + esc(x.ten) + '">×</button></span>';
      }).join('') + '<button type="button" class="cc-add" id="d-cc-btn">' + ($('#d-cc-panel').hidden ? '+ Chọn người' : 'Xong') + '</button>';
      wrap.querySelectorAll('[data-cc-rm]').forEach(function (b) {
        b.onclick = function () { var m = b.getAttribute('data-cc-rm'); ccSel = ccSel.filter(function (k) { return k !== m; }); renderCcChips(); renderCcList(); };
      });
      $('#d-cc-btn').onclick = function () { var p = $('#d-cc-panel'); p.hidden = !p.hidden; renderCcChips(); if (!p.hidden && $('#d-cc-q')) $('#d-cc-q').focus(); };
    }
    function renderCcList() {
      var listEl = $('#d-cc-list'); if (!listEl) return;
      if (!ccAll.length) { listEl.innerHTML = '<span class="muted small">Không tải được danh sách</span>'; return; }
      var q = ($('#d-cc-q') && $('#d-cc-q').value || '').trim().toLowerCase(), myPb = HS && HS.pb, by = {};
      ccAll.forEach(function (x) {
        if (q && x.ten.toLowerCase().indexOf(q) < 0 && x.ma.toLowerCase().indexOf(q) < 0 && (x.pb || '').toLowerCase().indexOf(q) < 0) return;
        (by[x.pb || 'Khác'] = by[x.pb || 'Khác'] || []).push(x);
      });
      var pbs = Object.keys(by).sort(function (a, b) { return (a === myPb ? -1 : b === myPb ? 1 : a.localeCompare(b, 'vi')); });
      if (!pbs.length) { listEl.innerHTML = '<span class="muted small">Không tìm thấy nhân sự phù hợp</span>'; return; }
      listEl.innerHTML = pbs.map(function (pb) {
        return '<div class="cc-grp">' + esc(pb) + '</div>' + by[pb].map(function (x) {
          var ck = ccSel.indexOf(x.ma) >= 0;
          return '<label class="cc-item"><input type="checkbox" data-cc-ck="' + esc(x.ma) + '"' + (ck ? ' checked' : '') + '><span><b>' + esc(x.ten) + '</b> <small class="muted">(' + esc(x.ma) + ')</small></span></label>';
        }).join('');
      }).join('');
      listEl.querySelectorAll('[data-cc-ck]').forEach(function (inp) {
        inp.onchange = function () {
          var m = inp.getAttribute('data-cc-ck');
          if (inp.checked) { if (ccSel.indexOf(m) < 0) ccSel.push(m); }
          else ccSel = ccSel.filter(function (k) { return k !== m; });
          renderCcChips();
        };
      });
    }
    renderCcChips();
    if ($('#d-cc-q')) $('#d-cc-q').addEventListener('input', renderCcList);
    loadOrg().then(function (o) {
      if (!o || !o.list) { if ($('#d-cc-list')) $('#d-cc-list').innerHTML = '<span class="muted small">Không tải được danh sách</span>'; return; }
      var me = st.me.ma;
      ccAll = o.list.filter(function (x) { return x.ma !== me; });
      renderCcList();
    });
    (function () { var bw = function () { var a = vnIso($('#d-tu').value), b = $('#d-den').value ? vnIso($('#d-den').value) : a, one = !b || !a || a === b; $('#d-bw').style.display = one ? '' : 'none'; if (!one) $('#d-buoi').value = ''; }; ['d-tu', 'd-den'].forEach(function (id) { $('#' + id).addEventListener('input', bw); $('#' + id).addEventListener('change', bw); }); })(); // 01/12/2026 1.0.6: nghỉ nửa ngày
    $('#d-go').onclick = function () {
      var loai = $('#d-loai').value, tu = vnIso($('#d-tu').value), den = $('#d-den').value ? vnIso($('#d-den').value) : tu, buoi = den === tu ? $('#d-buoi').value : '', kh = $('#d-kh') ? $('#d-kh').value.trim() : '', b = this;
      if (!tu) { $('#d-res').innerHTML = '<div class="msg err">Nhập ngày bắt đầu theo dạng dd/mm/yyyy.</div>'; $('#d-tu').focus(); return; }
      if (!den) { $('#d-res').innerHTML = '<div class="msg err">Ngày kết thúc chưa đúng dạng dd/mm/yyyy.</div>'; $('#d-den').focus(); return; }
      if (den < tu) { $('#d-res').innerHTML = '<div class="msg err">Đến ngày phải từ ngày bắt đầu trở đi.</div>'; $('#d-den').focus(); return; }
      if (loai === 'Làm việc Online') {
        if (!kh) { $('#d-res').innerHTML = '<div class="msg err">Vui lòng nhập Kế hoạch công việc khi làm Online.</div>'; $('#d-kh').focus(); return; }
        if (tu.slice(0, 7) !== den.slice(0, 7)) { $('#d-res').innerHTML = '<div class="msg err">Đơn Làm việc Online chỉ xin trong phạm vi 1 tháng.</div>'; return; }
        var reqD = tu === den ? (buoi ? 0.5 : 1) : 2;
        if (reqD > 1 || onlUsedInYm(tu.slice(0, 7)) + reqD > 1) { $('#d-res').innerHTML = '<div class="msg err">Mỗi tháng chỉ được làm việc Online tối đa 1 ngày (tối đa 2 buổi/tháng).</div>'; return; }
      }
      b.disabled = true;
      api('/api/don', { loai: loai, tu: tu, den: den, buoi: buoi, ly_do: $('#d-ly').value, ke_hoach: kh, cc: ccSel }).then(function (j) {
        b.disabled = false;
        if (j.ok) { closeSheet(); boot('<div class="msg ok">Đã gửi đơn ' + esc(j.so) + (HS && HS.ql_ten ? ' tới ' + esc(HS.ql_ten) : '') + '. Có kết quả duyệt, trạng thái cập nhật tại đây.</div>'); }
        else $('#d-res').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>';
      });
    };
  };
  // 16/11/2026: đơn xin đi muộn / về sớm
  function xmOpen(pre) { // pre (05/12/2026 1.0.10): { iso, kieu, gio } – mở từ hộp ngày để giải trình đi muộn đã phát sinh
    pre = pre || {}; var XC = st.xm_cfg || {}, K0 = pre.kieu || 'muon', nd = st.nguoi_duyet || [];
    openSheet(pre.iso ? 'Giải trình / xin đi muộn' : 'Xin đi muộn, về sớm', '<div class="nvx-form"><div class="xm-seg" role="radiogroup" aria-label="Loại đơn"><button type="button" role="radio" aria-checked="true" class="on" data-xk="muon">' + ni('xm', 17) + 'Đi muộn</button><button type="button" role="radio" aria-checked="false" data-xk="som">' + ni('out', 17) + 'Về sớm</button></div>' +
      '<div class="nvx-2 tight"><div><label class="lbl" for="x-ngay">Ngày</label>' + vnDateBox('x-ngay', pre.iso || X.tIso) + '</div><div><label class="lbl" for="x-gio" id="x-gl">Dự kiến đến</label><input type="time" id="x-gio" step="300"></div></div>' +
      '<div class="xm-ca" id="x-ca" aria-live="polite"></div>' +
      '<label class="lbl" for="x-ly">Lý do</label><textarea id="x-ly" rows="2" maxlength="300" placeholder="Ví dụ: đưa con đi khám, xe hỏng"></textarea>' +
      '<label class="lbl">Người duyệt</label><div class="nvx-ro">' + ni('user', 16) + '<span><b>' + esc(nd.length ? nd.join(', ') : X.HS && X.HS.ql_ten ? X.HS.ql_ten : 'Phòng nhân sự') + '</b><small>' + (nd.length > 1 ? 'Một trong những người này duyệt là đơn được xử lý' : 'Cùng người duyệt đơn nghỉ của bạn') + '</small></span></div>' +
      '<p class="nvx-note xm-rule">' + ni('help', 14) + '<span>' + esc(xmRule(XC)) + '.</span></p>' +
      '<div id="x-res"></div><div class="nvx-2"><button type="button" class="btn" id="x-huy">Hủy</button><button type="button" class="btn pri" id="x-go">Gửi đơn</button></div></div>');
    $('#x-huy').onclick = closeSheet; sh.querySelectorAll('.nvx-date').forEach(vnDateBind);
    var gEl = $('#x-gio'), touched = false;
    if (pre.gio) { gEl.value = pre.gio; touched = true; $('#x-gl').textContent = 'Giờ đến'; }
    function upd(setDef) {
      var iso = vnIso($('#x-ngay').value), ca = iso ? xmCa(st, X.HS, iso) : null, box = $('#x-ca'); $('#x-gl').textContent = K0 === 'muon' ? (pre.iso ? 'Giờ đến' : 'Dự kiến đến') : 'Dự kiến về';
      if (!iso) { box.innerHTML = '<span class="muted">Nhập ngày dạng dd/mm/yyyy.</span>'; return; }
      if (!ca) { box.innerHTML = X.HS && X.HS.lich ? '<span class="bad-t">Ngày này không có ca làm của bạn.</span>' : '<span class="muted">Chưa có giờ ca của bạn – người duyệt xem giờ bạn ghi.</span>'; return; }
      var vao = hmM(ca.vao) - (ca.som || 0), ra = hmM(ca.ra); if (ra <= hmM(ca.vao)) ra += 1440;
      if (setDef || !touched) gEl.value = K0 === 'muon' ? mHM(vao + 30) : mHM(ra - 60);
      var g = hmM(gEl.value), ph = null, msg = ''; if (g !== null) { if (K0 === 'muon') { ph = g - vao; if (ph <= 0) msg = 'Giờ đến phải sau ' + mHM(vao); } else { var g2 = g < hmM(ca.vao) && ra > 1440 ? g + 1440 : g; ph = ra - g2; if (ph <= 0) msg = 'Giờ về phải trước ' + ca.ra; } }
      var hanT = ''; if (XC.han === 'truoc') { var mk = K0 === 'muon' ? vao : (g !== null ? g : null); if (mk !== null) { var dl = mk - (+XC.tp || 0), dd0 = iso; while (dl < 0) { dl += 1440; var d0 = new Date(dd0 + 'T00:00:00Z'); d0.setUTCDate(d0.getUTCDate() - 1); dd0 = d0.toISOString().slice(0, 10); } var qh = Date.UTC(+dd0.slice(0, 4), +dd0.slice(5, 7) - 1, +dd0.slice(8, 10)) - 7 * 3600e3 + dl * 60e3 < Date.now(); hanT = '<span class="xm-han' + (qh ? ' bad-t' : '') + '">' + (qh ? 'Đã quá hạn gửi (trước ' : 'Hạn gửi: trước ') + mHM(dl) + ' ' + (dd0 === X.tIso ? 'hôm nay' : vnD(dd0).slice(0, 5)) + (qh ? ') – chọn ngày khác' : '') + '</span>'; } }
      box.innerHTML = hanT + '<span>' + ni('clock', 15) + 'Ca ngày ' + vnD(iso).slice(0, 5) + ': <b>' + esc(ca.vao + '–' + ca.ra) + '</b>' + (ca.som ? ' · có mặt từ ' + mHM(vao) : '') + '</span>' + (msg ? '<b class="bad-t">' + msg + '</b>' : ph ? '<b class="xm-ph">' + (K0 === 'muon' ? 'Muộn ' : 'Về sớm ') + ph + ' phút</b>' : '');
    }
    sh.querySelectorAll('[data-xk]').forEach(function (b) { b.onclick = function () { K0 = b.getAttribute('data-xk'); sh.querySelectorAll('[data-xk]').forEach(function (z) { var on = z === b; z.classList.toggle('on', on); z.setAttribute('aria-checked', on); }); touched = false; upd(true); }; });
    ['input', 'change', 'blur'].forEach(function (ev) { $('#x-ngay').addEventListener(ev, function () { upd(false); }); });
    gEl.addEventListener('input', function () { touched = true; upd(false); }); var cal = sh.querySelector('.nvx-date .cal'); if (cal) cal.addEventListener('click', function () { setTimeout(function () { upd(false); }, 400); });
    upd(!pre.gio); // 05/12/2026: mở từ hộp ngày giữ giờ đến thực tế
    $('#x-go').onclick = function () { var iso = vnIso($('#x-ngay').value), b = this; if (!iso) { $('#x-res').innerHTML = '<div class="msg err">Nhập ngày dạng dd/mm/yyyy.</div>'; return; } if (!gEl.value) { $('#x-res').innerHTML = '<div class="msg err">Nhập giờ ' + (K0 === 'muon' ? 'dự kiến đến' : 'dự kiến về') + '.</div>'; gEl.focus(); return; } if (!$('#x-ly').value.trim()) { $('#x-res').innerHTML = '<div class="msg err">Ghi lý do để người duyệt nắm.</div>'; $('#x-ly').focus(); return; }
      b.disabled = true; api('/api/xin-muon', { kieu: K0, ngay: iso, gio: gEl.value, ly_do: $('#x-ly').value }).then(function (j) { b.disabled = false; if (j.ok) { closeSheet(); boot('<div class="msg ok">Đã gửi đơn ' + esc(j.so) + '. Người duyệt nhận ngay trên app' + (j.phut ? ' (' + (K0 === 'muon' ? 'muộn ' : 'sớm ') + j.phut + ' phút)' : '') + '.</div>'); } else $('#x-res').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; }); };
  };
  /* 25/11/2026 (1.0.5, anh 20:19): ĐƠN LÀM THÊM GIỜ và ĐƠN ĐỔI CA */
  function dkNd() { var nd = st.nguoi_duyet || []; return '<label class="lbl">Người duyệt</label><div class="nvx-ro">' + ni('user', 16) + '<span><b>' + esc(nd.length ? nd.join(', ') : X.HS && X.HS.ql_ten ? X.HS.ql_ten : 'Phòng nhân sự') + '</b><small>Cùng người duyệt đơn nghỉ của bạn</small></span></div>'; }
  function dkSend(body, resId, btn, label) { btn.disabled = true; btn.textContent = 'Đang gửi…'; api('/api/don-khac', body).then(function (j) { btn.disabled = false; btn.textContent = label; if (j.ok) { closeSheet(); boot('<div class="msg ok">Đã gửi đơn ' + esc(j.so) + (j.cho_dong_y ? '. Chờ đồng nghiệp đồng ý, sau đó quản lý duyệt.' : '. Kết quả duyệt cập nhật ở mục Đơn.') + '</div>'); } else $('#' + resId).innerHTML = '<div class="msg err">' + esc(j.loi || 'Chưa gửi được') + '</div>'; }); }
  function ltOpen() {
    openSheet('Đăng ký làm thêm giờ', '<div class="nvx-form"><label class="lbl" for="l-ngay">Ngày làm thêm</label>' + vnDateBox('l-ngay', X.tIso) + '<div class="xm-ca" id="l-ca" aria-live="polite"></div>' +
      '<div class="nvx-2 tight"><div><label class="lbl" for="l-tu">Từ giờ</label><input type="time" id="l-tu" step="300"></div><div><label class="lbl" for="l-den">Đến giờ</label><input type="time" id="l-den" step="300"></div></div><p class="nvx-note" id="l-gio"></p>' +
      '<label class="lbl" for="l-ly">Công việc làm thêm</label><textarea id="l-ly" rows="2" maxlength="300" placeholder="Ví dụ: hoàn thiện báo cáo cuối tháng"></textarea>' + dkNd() +
      '<p class="nvx-note">Giờ làm thêm vẫn tính theo giờ chấm thực tế; đơn được duyệt là căn cứ để tính tăng ca theo quy định của công ty.</p><div id="l-res"></div><div class="nvx-2"><button type="button" class="btn" id="l-huy">Hủy</button><button type="button" class="btn pri" id="l-go">Gửi đơn</button></div></div>');
    $('#l-huy').onclick = closeSheet; sh.querySelectorAll('.nvx-date').forEach(vnDateBind);
    var upd = function () { var iso = vnIso($('#l-ngay').value), ca = iso ? xmCa(st, X.HS, iso) : null, tu = $('#l-tu'), den = $('#l-den'); $('#l-ca').innerHTML = ca ? '<span>' + ni('clock', 15) + 'Ca ngày ' + vnD(iso).slice(0, 5) + ': <b>' + esc(ca.vao + '–' + ca.ra) + '</b></span>' : iso ? '<span class="muted">Ngày này không có ca – làm thêm ngày nghỉ.</span>' : ''; if (ca && !tu.value) { tu.value = ca.ra; } gio(); };
    var gio = function () { var a = hmM($('#l-tu').value), b = hmM($('#l-den').value); if (a === null || b === null) { $('#l-gio').textContent = ''; return; } var m = b - a; if (m <= 0) m += 1440; $('#l-gio').textContent = 'Tổng: ' + num(Math.round(m / 60 * 100) / 100) + ' giờ'; };
    ['input', 'change', 'blur'].forEach(function (ev) { $('#l-ngay').addEventListener(ev, upd); }); $('#l-tu').addEventListener('input', gio); $('#l-den').addEventListener('input', gio); upd();
    $('#l-go').onclick = function () { var iso = vnIso($('#l-ngay').value); if (!iso) { $('#l-res').innerHTML = '<div class="msg err">Nhập ngày dạng dd/mm/yyyy.</div>'; return; } dkSend({ kieu: 'lt', ngay: iso, tu: $('#l-tu').value, den: $('#l-den').value, ly_do: $('#l-ly').value }, 'l-res', this, 'Gửi đơn'); };
  }
  /* 1.0.12: ĐỀ XUẤT TẠM ỨNG và ĐỀ XUẤT MUA SẮM (bảng don_khac, kieu 'tu' | 'ms') */
  function tuNum(v) { return +String(v || '').replace(/[^\d]/g, '') || 0; }
  function tuMoneyIn(el) { el.addEventListener('input', function () { var n = tuNum(el.value); el.value = n ? String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.') : ''; }); }
  function tuOpen() {
    var C = st.tu_cfg || {}, ym = X.tIso.slice(0, 7), ms = []; for (var i = 0; i < 4; i++) { var y = +ym.slice(0, 4), m = +ym.slice(5, 7) - 1 + i; y += Math.floor(m / 12); m = m % 12; ms.push(y + '-' + String(m + 1).padStart(2, '0')); }
    openSheet('Đề xuất tạm ứng', '<div class="nvx-form"><label class="lbl" for="u-tien">Số tiền cần tạm ứng (đồng)</label><input id="u-tien" inputmode="numeric" maxlength="15" placeholder="Ví dụ: 2.000.000">' + (C.max ? '<p class="nvx-note">Tối đa ' + tuMoney(C.max) + ' theo quy định của công ty.</p>' : '') +
      '<label class="lbl" for="u-ngay">Ngày cần nhận</label>' + vnDateBox('u-ngay', X.tIso) + '<label class="lbl" for="u-ky">Trừ vào lương tháng</label><select id="u-ky">' + ms.map(function (k) { return '<option value="' + k + '">Tháng ' + k.slice(5, 7) + '/' + k.slice(0, 4) + '</option>'; }).join('') + '</select>' +
      '<label class="lbl" for="u-ly">Lý do</label><textarea id="u-ly" rows="2" maxlength="300" placeholder="Ví dụ: đóng học phí cho con"></textarea>' + dkNd() +
      '<p class="nvx-note">Duyệt xong, kế toán chi tiền và trừ vào lương tháng bạn chọn. Tạm ứng không tính lãi.</p><div id="u-res"></div><div class="nvx-2"><button type="button" class="btn" id="u-huy">Hủy</button><button type="button" class="btn pri" id="u-go">Gửi đề xuất</button></div></div>');
    $('#u-huy').onclick = closeSheet; sh.querySelectorAll('.nvx-date').forEach(vnDateBind); tuMoneyIn($('#u-tien'));
    $('#u-go').onclick = function () { var iso = vnIso($('#u-ngay').value), t = tuNum($('#u-tien').value); if (!t) { $('#u-res').innerHTML = '<div class="msg err">Nhập số tiền.</div>'; return; } if (C.max && t > C.max) { $('#u-res').innerHTML = '<div class="msg err">Vượt mức tối đa ' + tuMoney(C.max) + '.</div>'; return; } if (!iso) { $('#u-res').innerHTML = '<div class="msg err">Nhập ngày dạng dd/mm/yyyy.</div>'; return; } dkSend({ kieu: 'tu', ngay: iso, so_tien: t, ky: $('#u-ky').value, ly_do: $('#u-ly').value }, 'u-res', this, 'Gửi đề xuất'); };
  }
  function msOpen() {
    openSheet('Đề xuất mua sắm', '<div class="nvx-form"><label class="lbl" for="s-ten">Cần mua</label><input id="s-ten" maxlength="120" placeholder="Ví dụ: ghế xoay văn phòng, mực máy in">' +
      '<div class="nvx-2 tight"><div><label class="lbl" for="s-sl">Số lượng</label><input id="s-sl" maxlength="20" placeholder="3 chiếc"></div><div><label class="lbl" for="s-tien">Chi phí dự kiến (đ)</label><input id="s-tien" inputmode="numeric" maxlength="15"></div></div>' +
      '<label class="lbl" for="s-ngay">Ngày cần</label>' + vnDateBox('s-ngay', X.tIso) + '<label class="lbl" for="s-ly">Mục đích sử dụng</label><textarea id="s-ly" rows="2" maxlength="300" placeholder="Ví dụ: ghế cũ hỏng tay vịn"></textarea>' + dkNd() +
      '<div id="s-res"></div><div class="nvx-2"><button type="button" class="btn" id="s-huy">Hủy</button><button type="button" class="btn pri" id="s-go">Gửi đề xuất</button></div></div>');
    $('#s-huy').onclick = closeSheet; sh.querySelectorAll('.nvx-date').forEach(vnDateBind); tuMoneyIn($('#s-tien'));
    $('#s-go').onclick = function () { var iso = vnIso($('#s-ngay').value); if (!$('#s-ten').value.trim()) { $('#s-res').innerHTML = '<div class="msg err">Ghi hàng hóa, dịch vụ cần mua.</div>'; return; } if (!iso) { $('#s-res').innerHTML = '<div class="msg err">Nhập ngày dạng dd/mm/yyyy.</div>'; return; } dkSend({ kieu: 'ms', ngay: iso, ten: $('#s-ten').value, sl: $('#s-sl').value, so_tien: tuNum($('#s-tien').value), ly_do: $('#s-ly').value }, 's-res', this, 'Gửi đề xuất'); };
  }
  function dcOpen() {
    var Lc = (st.lich && st.lich.ca) || [];
    openSheet('Xin đổi ca', '<div class="nvx-form"><label class="lbl" for="c-ngay">Ngày đổi ca</label>' + vnDateBox('c-ngay', X.tIso) + '<div class="xm-ca" id="c-cu" aria-live="polite"></div>' +
      '<label class="lbl" for="c-moi">Đổi sang</label><select id="c-moi"><option value="">– Chọn ca –</option>' + Lc.map(function (c) { return '<option value="' + esc(c.id) + '">' + esc(c.id + ' · ' + (c.ten || '') + ' ' + c.vao + '–' + c.ra) + '</option>'; }).join('') + '<option value="N">Nghỉ (đổi ngày nghỉ)</option></select>' +
      '<label class="lbl" for="c-doi">Đổi với đồng nghiệp (không bắt buộc)</label><select id="c-doi"><option value="">– Không, chỉ đổi ca của tôi –</option></select><p class="nvx-note" id="c-doi-n">Chọn đồng nghiệp: người đó nhận ca hiện tại của bạn và phải bấm đồng ý trước khi quản lý duyệt.</p>' +
      '<label class="lbl" for="c-ly">Lý do</label><textarea id="c-ly" rows="2" maxlength="300" placeholder="Ví dụ: có việc gia đình buổi sáng"></textarea>' + dkNd() +
      '<div id="c-res"></div><div class="nvx-2"><button type="button" class="btn" id="c-huy">Hủy</button><button type="button" class="btn pri" id="c-go">Gửi đơn</button></div></div>');
    $('#c-huy').onclick = closeSheet; sh.querySelectorAll('.nvx-date').forEach(vnDateBind);
    var cur = function (iso) { var r = (st.lich.d || []).filter(function (x) { return x.ngay === iso; })[0]; return r && r.ca ? r.ca : ''; };
    var upd = function () { var iso = vnIso($('#c-ngay').value), k = iso ? cur(iso) : ''; $('#c-cu').innerHTML = !iso ? '' : k ? '<span>' + ni('clock', 15) + 'Ca đang xếp ngày ' + vnD(iso).slice(0, 5) + ': <b>' + esc(k === 'N' ? 'Nghỉ' : k) + '</b></span>' : '<span class="muted">Ngày này chưa có lịch xếp ca của bạn.</span>'; };
    ['input', 'change', 'blur'].forEach(function (ev) { $('#c-ngay').addEventListener(ev, upd); }); upd();
    loadOrg().then(function (o) { var sel = $('#c-doi'); if (!sel || !o) return; var me = st.me.ma, pb = X.HS && X.HS.pb; sel.innerHTML += o.list.filter(function (x) { return x.ma !== me && (!pb || x.pb === pb); }).map(function (x) { return '<option value="' + esc(x.ma) + '">' + esc(x.ten) + '</option>'; }).join(''); });
    $('#c-go').onclick = function () { var iso = vnIso($('#c-ngay').value); if (!iso) { $('#c-res').innerHTML = '<div class="msg err">Nhập ngày dạng dd/mm/yyyy.</div>'; return; } dkSend({ kieu: 'dc', ngay: iso, ca_cu: cur(iso), ca_moi: $('#c-moi').value, ma_doi: $('#c-doi').value, ly_do: $('#c-ly').value }, 'c-res', this, 'Gửi đơn'); };
  }
  app.querySelectorAll('[data-dkhuy]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); if (confirmBox('Hủy đơn ' + a.getAttribute('data-dkhuy') + '?')) api('/api/don-khac', { huy: a.getAttribute('data-dkhuy') }).then(function (j) { boot(j.ok ? '<div class="msg ok">Đã hủy đơn.</div>' : '<div class="msg err">' + esc(j.loi) + '</div>'); }); }; });
  app.querySelectorAll('[data-dko],[data-dkn]').forEach(function (b) { b.onclick = function () { var ok = b.hasAttribute('data-dko'), so = b.getAttribute(ok ? 'data-dko' : 'data-dkn'); if (!ok && !confirmBox('Không đồng ý đổi ca ' + so + '?')) return; b.disabled = true; api('/api/don-khac', { dong_y_so: so, dong_y: ok }).then(function (j) { boot(j.ok ? '<div class="msg ok">' + (ok ? 'Đã đồng ý đổi ca – đơn chuyển tới quản lý duyệt.' : 'Đã báo không đồng ý đổi ca.') + '</div>' : '<div class="msg err">' + esc(j.loi) + '</div>'); }); }; });
  /* 25/11/2026 (1.0.5): nút "+ Tạo đơn" mở ô chọn loại đơn – Nghỉ phép · Muộn/sớm · Quên chấm · loại đơn công ty tự tạo (Đi công tác, WFH…) */
  function taoDon() {
    var DHA = (X.HS && X.HS.dh) || {}, dTu = Object.keys(DHA).filter(function (l) { return DHA[l] && DHA[l].c && !DHA[l].off; }), T = [['nghi', 'Nghỉ phép', 'cal', 'Phép năm, ốm, việc riêng…'], ['online', 'Làm việc Online', 'homew', 'Tối đa 1 ngày/tháng']];
    if ((st.xm_cfg || {}).on) T.push(['xm', 'Muộn / sớm', 'xm', 'Xin đi muộn, về sớm']);
    if ((st.gt_cfg || {}).on) T.push(['gt', 'Quên chấm', 'finger', 'Giải trình giờ vào/ra']);
    T.push(['bs', 'Báo sai công', 'warn', 'Báo sai giờ vào/ra, thiếu công']);
    if ((st.lt_cfg || {}).on) T.push(['lt', 'Làm thêm', 'ot', 'Đăng ký làm thêm giờ']); // 25/11/2026 1.0.5
    if ((st.dc_cfg || {}).on && st.lich && X.HS && X.HS.lich && X.HS.lich.sx) T.push(['dc', 'Đổi ca', 'swap', 'Đổi ca trong lịch xếp ca']);
    if ((st.tu_cfg || {}).on) T.push(['tu', 'Tạm ứng', 'wallet', 'Đề xuất tạm ứng lương']); // 1.0.12
    if ((st.ms_cfg || {}).on) T.push(['ms', 'Mua sắm', 'bag', 'Đề xuất mua đồ dùng, thiết bị']); // 1.0.12
    dTu.filter(function (l) { return (DHA[l].ty || '') === 'work'; }).forEach(function (l) { var D = DHA[l], ty = D.ty || ''; /* loại nghỉ công ty thêm nằm trong ô Nghỉ phép; ô riêng cho đơn đi làm (công tác, WFH) */ var nm = l.replace(/^đơn\s+/i, ''); nm = nm.charAt(0).toUpperCase() + nm.slice(1); var mo = String(D.mo || '').trim(); if (!mo || mo.toLowerCase() === nm.toLowerCase() || mo.toLowerCase() === String(l).trim().toLowerCase()) mo = /công tác/i.test(l) ? 'Đăng ký lịch công tác' : /nhà|wfh|từ xa/i.test(l) ? 'Làm việc từ xa' : /team|sự kiện/i.test(l) ? 'Tham gia hoạt động công ty' : ''; T.push(['c', nm, /công tác/i.test(l) ? 'bag' : /nhà|wfh|từ xa/i.test(l) ? 'homew' : ty === 'work' ? 'bag' : 'cal', mo, l]); });
    if (T.length === 1) { donOpen(''); return; }
    openSheet('Tạo đơn', '<p class="muted small" style="margin:0 0 12px">Gửi tới người duyệt đơn của bạn</p><div class="td-tiles">' + T.map(function (t, i) { return '<button type="button" class="td-tile t-' + t[0] + '" data-tt="' + i + '"><span class="ti">' + ni(t[2], 20) + '</span><span class="td-tx"><b>' + esc(t[1]) + '</b>' + (t[3] ? '<small>' + esc(t[3]) + '</small>' : '') + '</span></button>'; }).join('') + '</div>');
    sh.querySelectorAll('[data-tt]').forEach(function (b) { b.onclick = function () { var t = T[+b.getAttribute('data-tt')]; if (t[0] === 'xm') xmOpen(); else if (t[0] === 'gt') gtOpen(''); else if (t[0] === 'bs') bsOpen(''); else if (t[0] === 'lt') ltOpen(); else if (t[0] === 'dc') dcOpen(); else if (t[0] === 'tu') tuOpen(); else if (t[0] === 'ms') msOpen(); else if (t[0] === 'online') donOpen('Làm việc Online'); else donOpen(t[0] === 'c' ? t[4] : ''); }; });
  }
  app.querySelectorAll('[data-don-mo]').forEach(function (b) { b.onclick = taoDon; });
  app.querySelectorAll('[data-donv]').forEach(function (b) { b.onclick = function () { NVT.donView = b.getAttribute('data-donv'); nvView(st); scrTop(0); }; });
  app.querySelectorAll('[data-donf]').forEach(function (b) { b.onclick = function () { NVT.donF = b.getAttribute('data-donf'); var y = scrY(); nvView(st); scrTop(y); }; });
  app.querySelectorAll('[data-donst]').forEach(function (b) { b.onclick = function () { NVT.donSt = b.getAttribute('data-donst'); var y = scrY(); nvView(st); scrTop(y); }; });
  if ($('#don-go-bp')) $('#don-go-bp').onclick = function () { NVT.tab = 'toi'; NVT.sub = 'bp'; NVT.bpv = 'nay'; try { sessionStorage.setItem('nv-tab', 'toi'); } catch (e) {} nvView(st); scrTop(0); };
  app.querySelectorAll('[data-don-quick]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-don-quick'); if (k === 'xm') xmOpen(); else if (k === 'gt') gtOpen(''); else if (k === 'lt') ltOpen(); else if (k === 'dc') dcOpen(); else if (k === 'tu') tuOpen(); else if (k === 'ms') msOpen(); else if (k === 'online') donOpen('Làm việc Online'); else donOpen(''); }; });
  app.querySelectorAll('[data-xhuy]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); if (confirmBox('Hủy đơn ' + a.getAttribute('data-xhuy') + '?')) api('/api/xin-muon', { huy: a.getAttribute('data-xhuy') }).then(function (j) { boot(j.ok ? '<div class="msg ok">Đã hủy đơn.</div>' : '<div class="msg err">' + esc(j.loi) + '</div>'); }); }; });
  // 16/11/2026: thông báo đẩy – mục ở trang Bạn + gợi ý bật ở trang Đơn
  pushResync(st);
  function pushClick(k) { if (k === 'on') { if (confirmBox('Tắt thông báo trên máy này?')) pushOff().then(function () { nvView(st); }); return; } if (k !== 'off') { openSheet('Thông báo trên máy này', '<p class="nvx-note" style="font-size:14px;line-height:1.6">' + pushInfo(k) + '</p>'); return; }
    pushOn().then(function (j) { nvView(st); $('#gmsg') && ($('#gmsg').innerHTML = '<div class="msg ok">Đã bật thông báo' + (j.gui ? ' – có một thông báo thử vừa gửi tới máy này.' : '.') + '</div>'); }, function (er) { $('#gmsg') && ($('#gmsg').innerHTML = '<div class="msg err">' + esc(er.message || 'Chưa bật được thông báo.') + '</div>'); scrTop(0); }); }
  if ($('#push-it')) pushState(function (k) { var t = $('#push-st'); if (t) t.textContent = PUSH_TXT[k]; $('#push-it').onclick = function () { pushClick(k); }; });
  if ($('#push-hint') && ((st.duyet || []).length || (st.xm_cfg || {}).on || (st.don || []).some(function (d) { return d.trang_thai === 'Chờ duyệt'; }))) pushState(function (k) { var hb = $('#push-hint'); if (!hb || k === 'on' || k === 'no') return; try { if (localStorage.getItem('push-hint-x') === '1') return; } catch (e) { } hb.innerHTML = '<section class="nvx-card push-hint"><span class="ic">' + ni('bell', 18) + '</span><span class="tx"><b>Bật thông báo</b><small>Biết ngay khi có đơn cần duyệt hoặc đơn của bạn có kết quả.</small></span><button type="button" class="btn pri" id="ph-on">' + (k === 'off' ? 'Bật' : 'Xem cách') + '</button><button type="button" class="nvx-ib" id="ph-x" aria-label="Ẩn gợi ý">' + ni('x', 16) + '</button></section>'; $('#ph-on').onclick = function () { pushClick(k); }; $('#ph-x').onclick = function () { try { localStorage.setItem('push-hint-x', '1'); } catch (e) { } hb.innerHTML = ''; }; });
  app.querySelectorAll('[data-huy]').forEach(function (a) { a.onclick = function (e) { e.preventDefault(); if (confirmBox('Hủy đơn ' + a.getAttribute('data-huy') + '?')) api('/api/don', { huy: a.getAttribute('data-huy') }).then(function (j) { boot(j.ok ? '<div class="msg ok">Đã hủy đơn.</div>' : '<div class="msg err">' + esc(j.loi) + '</div>'); }); }; });
  if ($('#don-mgr-box')) bindMgrDonBox($('#don-mgr-box'), st, 'don');
  app.querySelectorAll('[data-dy]').forEach(function (b) { b.onclick = function () { b.disabled = true; api('/api/duyet-don', { so: b.getAttribute('data-dy'), dong_y: true }).then(function (j) { if (j.ok) boot('<div class="msg ok">Đã duyệt đơn. Nhân viên thấy kết quả ngay trên app; kế toán nhận khi đồng bộ.</div>'); else { b.disabled = false; $('#gmsg').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; } }); }; });
  app.querySelectorAll('[data-dhc]').forEach(function (b) { b.onclick = function () { var so = b.getAttribute('data-dhc'), f = document.getElementById('dyf-' + so); f.innerHTML = '<label class="lbl" for="dyh-' + esc(so) + '">Ghi chú cho HCNS / Nhân viên (không bắt buộc)</label><textarea id="dyh-' + esc(so) + '" rows="2" maxlength="300"></textarea><button class="btn pri full" style="margin-top:8px" data-dhco="' + esc(so) + '">Xác nhận chuyển HCNS</button>'; var ta = document.getElementById('dyh-' + so); ta.focus();
    f.querySelector('[data-dhco]').onclick = function () { this.disabled = true; api('/api/duyet-don', { so: so, chuyen_hcns: true, ly_do: ta.value.trim() }).then(function (j) { if (j.ok) boot('<div class="msg ok">Đã chuyển HCNS rà soát và gửi thông báo cho nhân viên.</div>'); else $('#gmsg').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; }); }; }; });
  app.querySelectorAll('[data-dn]').forEach(function (b) { b.onclick = function () { var so = b.getAttribute('data-dn'), f = document.getElementById('dyf-' + so); f.innerHTML = '<label class="lbl" for="dyl-' + esc(so) + '">Lý do từ chối</label><textarea id="dyl-' + esc(so) + '" rows="2" maxlength="300"></textarea><button class="btn full" style="margin-top:8px" data-dno="' + esc(so) + '">Gửi từ chối</button>'; var ta = document.getElementById('dyl-' + so); ta.focus();
    f.querySelector('[data-dno]').onclick = function () { var ly = ta.value.trim(); if (!ly) { ta.focus(); return; } this.disabled = true; api('/api/duyet-don', { so: so, dong_y: false, ly_do: ly }).then(function (j) { if (j.ok) boot('<div class="msg ok">Đã từ chối đơn và gửi lý do cho nhân viên.</div>'); else $('#gmsg').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; }); }; }; });
  // lương
  if (T === 'luong') (st.phieu || []).forEach(function (ph) { if (!ph.xem_at) { ph.xem_at = Date.now(); api('/api/phieu-xem', { ym: ph.ym }); } });
  app.querySelectorAll('[data-phm]').forEach(function (b) { b.onclick = function () { NVT.ph = +b.getAttribute('data-phm'); var y = scrY(); nvView(st); scrTop(y); }; });
  function bindPh(root) { root.querySelectorAll('[data-ph]').forEach(function (a) { a.onclick = function (e) {
    e.preventDefault(); var pi = a.getAttribute('data-ph'), ph = st.phieu[pi], dong = a.getAttribute('data-dong'), box = $('#ph-f-' + pi);
    box.innerHTML = '<label class="lbl" for="ph-q-' + pi + '" style="margin-top:10px">Câu hỏi về dòng "' + esc(dong) + '"</label><textarea id="ph-q-' + pi + '" rows="2" maxlength="300"></textarea><button class="btn pri full" id="ph-go-' + pi + '" style="margin-top:8px">Gửi câu hỏi</button><div id="ph-r-' + pi + '"></div>';
    $('#ph-q-' + pi).focus();
    $('#ph-go-' + pi).onclick = function () { var nd = $('#ph-q-' + pi).value.trim(); if (!nd) return; this.disabled = true; api('/api/phieu-hoi', { ym: ph.ym, dong: dong, noi_dung: nd }).then(function (j) { if (j._status === 401) return boot(); if (j.ok) boot(); else { $('#ph-r-' + pi).innerHTML = '<div class="msg err">' + esc(j.loi || 'Chưa gửi được') + '</div>'; $('#ph-go-' + pi).disabled = false; } }); };
  }; }); }
  bindPh(app);
  // tôi
  if (T === 'toi' && NVT.sub === 'org') loadOrg().then(function (o) { if (!o) { $('#org').innerHTML = '<section class="nvx-card nvx-empty">Không tải được sơ đồ tổ chức.</section>'; return; } orgRender(st, HS, myAv(st)); var tb = $('#org-tree'); if (tb) tb.onclick = function () { openSheet('Sơ đồ tổ chức', orgTree(st, HS, myAv(st))); sh.classList.add('full'); var w = sh.querySelector('.ot-wrap'), mine = sh.querySelector('.ot-d.mine'); if (w && mine) w.scrollLeft = Math.max(0, mine.offsetLeft - 20); }; });
  app.querySelectorAll('[data-hdv]').forEach(function (b) { b.onclick = function () { var i = b.getAttribute('data-hdv'); b.disabled = true; api('/api/hop-dong?i=' + i).then(function (j) { b.disabled = false; if (!j.ok) { $('#gmsg').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; } nvDoc(j.loai + ' số ' + j.so, j.html); }); }; });
  if ($('#av-btn')) { $('#av-btn').onclick = function () { $('#av-in').click(); };
    $('#av-in').onchange = function () { var f = this.files && this.files[0]; if (!f) return; avResize(f, function (url) { if (!url) { $('#gmsg').innerHTML = '<div class="msg err">Không đọc được ảnh này.</div>'; return; }
      if (DEMO) { ls('nv-anh-' + st.me.ma, url); $('#gmsg').innerHTML = '<div class="msg ok">Đã đổi ảnh đại diện. Bản thử chỉ lưu ảnh trên máy này (máy chủ thử dùng chung).</div>'; var y = scrY(); nvView(st); scrTop(y); return; }
      api('/api/anh-dai-dien', { data: url }).then(function (j) { if (j.ok) { st.me.anh = j.at; ORG = null; nvView(st); $('#gmsg').innerHTML = '<div class="msg ok">Đã đổi ảnh đại diện.</div>'; } else $('#gmsg').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; }); }); }; }
  if ($('#pn-go') && $('#pn-go').getAttribute('data-mk')) $('#pn-go').onclick = function () { var a = $('#pn-cu').value, b = $('#pn-moi').value, c = $('#pn-lai').value, r = $('#pn-res'), e = mkRule(b); if (!e && b !== c) e = 'Hai lần nhập mật khẩu mới chưa khớp.'; if (e) { r.innerHTML = '<div class="msg err">' + esc(e) + '</div>'; return; }
    this.disabled = true; api('/api/doi-pin', { cu: a, moi: b }).then(function (j) { $('#pn-go').disabled = false; r.innerHTML = j.ok ? '<div class="msg ok">Đã đổi mật khẩu. Dùng mật khẩu mới cho cả app và trang quản trị.</div>' : '<div class="msg err">' + esc(j.loi) + '</div>'; if (j.ok) { $('#pn-cu').value = $('#pn-moi').value = $('#pn-lai').value = ''; } }); };
  else if ($('#pn-go')) $('#pn-go').onclick = function () { var a = $('#pn-cu').value, b = $('#pn-moi').value, c = $('#pn-lai').value, r = $('#pn-res'); if (!/^\d{4,8}$/.test(b)) { r.innerHTML = '<div class="msg err">Mã PIN mới gồm 4–8 chữ số.</div>'; return; } if (b !== c) { r.innerHTML = '<div class="msg err">Hai lần nhập mã PIN mới chưa khớp.</div>'; return; }
    this.disabled = true; api('/api/doi-pin', { cu: a, moi: b }).then(function (j) { $('#pn-go').disabled = false; r.innerHTML = j.ok ? '<div class="msg ok">Đã đổi mã PIN. Lần đăng nhập sau dùng mã mới.</div>' : '<div class="msg err">' + esc(j.loi) + '</div>'; if (j.ok) { $('#pn-cu').value = $('#pn-moi').value = $('#pn-lai').value = ''; } }); };
  if ($('#app-fb-btn')) $('#app-fb-btn').onclick = function () { openFeedbackSheet(st); };
  app.querySelectorAll('[data-help-fb], #help-fb-btn').forEach(function (b) { b.onclick = function () { openFeedbackSheet(st); }; });
  app.querySelectorAll('[data-go-help]').forEach(function (b) {
    b.onclick = function () {
      openSheet('Hỗ trợ & Góp ý',
        '<div class="nvx-help-acts">' +
        '<button type="button" class="nvx-help-btn" id="sh-go-fb"><span class="ic">' + ni('chat', 21) + '</span><span class="tx"><b>Gửi Góp ý & Báo lỗi</b><small>Báo lỗi ứng dụng hoặc gửi ý kiến trực tiếp tới quản trị viên</small></span>' + ni('go', 18) + '</button>' +
        '<button type="button" class="nvx-help-btn sec" id="sh-go-faq"><span class="ic">' + ni('help', 21) + '</span><span class="tx"><b>Cẩm nang sử dụng & Hỏi đáp (FAQ)</b><small>Hướng dẫn cài app, chấm công, gửi đơn, tra cứu phiếu lương</small></span>' + ni('go', 18) + '</button>' +
        '</div>'
      );
      if ($('#sh-go-fb')) $('#sh-go-fb').onclick = function () { closeSheet(); setTimeout(function () { openFeedbackSheet(st); }, 200); };
      if ($('#sh-go-faq')) $('#sh-go-faq').onclick = function () { closeSheet(); NVT.tab = 'toi'; NVT.sub = 'help'; try { sessionStorage.setItem('nv-tab', 'toi'); } catch (e) {} nvView(st); scrTop(0); };
    };
  });
  if ($('#out-btn')) $('#out-btn').onclick = function () { if (DEMO || confirmBox('Đăng xuất khỏi điện thoại này?')) api('/api/dang-xuat', { vai: 'nv' }).then(function () { NVT.tab = 'home'; NVT.sub = ''; ORG = null; try { sessionStorage.removeItem('nv-tab'); } catch (e) { } boot(); }); };
  if ($('#theme-btn')) $('#theme-btn').onclick = function () { var cur = themeGet(), nxt = cur === '' ? 'light' : cur === 'light' ? 'dark' : ''; themeSet(nxt); var l = $('#theme-lbl'); if (l) l.textContent = themeLbl(); };
  if ($('#season-btn')) $('#season-btn').onclick = function () {
    if (!window.AlphaTheme) return;
    var s = window.AlphaTheme.getState();
    window.AlphaTheme.setPreference(s.pref.preference === 'default' ? 'inherit' : 'default');
    var ns = window.AlphaTheme.getState();
    var sl = $('#season-lbl');
    if (sl) sl.textContent = ns.pref.preference === 'default' ? 'Đang dùng giao diện mặc định' : 'Đang bật theo công ty';
  };
  if ($('#snd-btn')) $('#snd-btn').onclick = function () {
    var on = punchSndOn();
    try { localStorage.setItem('nv-punch-snd', on ? '0' : '1'); } catch (e) {}
    var l = $('#snd-lbl'); if (l) l.textContent = !on ? 'Đang bật · chạm để tắt' : 'Đang tắt · chạm để bật';
    if (!on) { ensurePunchAudio(); playPunchSound(); }
  };
}

function helpHtml(st) {
  var h = '';
  // 1. Thẻ banner giới thiệu
  h += '<section class="nvx-card" style="margin-bottom:12px;background:linear-gradient(135deg,rgba(217,95,24,0.08),rgba(217,95,24,0.02));border:1px solid var(--mline)">' +
    '<div style="display:flex;align-items:center;gap:10px;margin-bottom:6px"><span style="display:inline-flex;padding:8px;border-radius:12px;background:var(--m,#D95F18);color:#fff">' + ni('help', 22) + '</span>' +
    '<div><b style="font-size:16px;display:block">Cẩm nang & Hỏi đáp (FAQ)</b><small style="color:var(--mmut)">Ứng dụng Nhân sự Alpha Books</small></div></div>' +
    '<p style="margin:6px 0 0;font-size:13px;line-height:1.5;color:var(--mtx)">Chào bạn! Dưới đây là hướng dẫn nhanh 3 bước sử dụng app cùng câu trả lời cho các thắc mắc thường gặp nhất về chấm công, nghỉ phép và phiếu lương.</p>' +
    '<div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:8px">' +
    '<button type="button" class="btn pri" data-help-fb style="display:inline-flex;align-items:center;gap:6px">' + ni('chat', 17) + ' Gửi Góp ý & Báo lỗi ứng dụng</button>' +
    '<a class="btn" href="/huong-dan" target="_blank" rel="noopener" style="display:inline-flex;text-decoration:none">Mở Cẩm nang đầy đủ ↗</a>' +
    '</div>' +
    '</section>';

  // 2. 3 Bước khởi đầu nhanh
  h += '<div class="nvx-sec">3 Bước bắt đầu nhanh</div>';
  h += '<section class="nvx-card" style="margin-bottom:12px;padding:12px 14px">';
  h += '<div class="step-box"><span class="step-num">1</span><div class="step-content"><b>Cài app ra Màn hình chính (PWA)</b><p>• <b>iPhone/iPad (Safari):</b> Bấm nút <b>Chia sẻ</b> (ô vuông mũi tên lên) ➔ chọn <b>"Thêm vào MH chính"</b>.<br>• <b>Android (Chrome):</b> Bấm menu <b>3 chấm</b> góc trên ➔ chọn <b>"Cài đặt ứng dụng"</b> hoặc <b>"Thêm vào MH chính"</b>.<br><i>App xuất hiện như ứng dụng cài đặt, mở nhanh không cần gõ link.</i></p></div></div>';
  h += '<div class="step-box"><span class="step-num">2</span><div class="step-content"><b>Đăng nhập & Đổi mã PIN bảo mật</b><p>Đăng nhập bằng <b>Mã nhân viên</b> và <b>Mã PIN</b> mặc định do HCNS cấp. Sau khi vào app, vào tab <b>Bạn ➔ Đổi mã PIN</b> để bảo mật phiếu lương và thông tin cá nhân của bạn.</p></div></div>';
  h += '<div class="step-box" style="margin-bottom:0"><span class="step-num">3</span><div class="step-content"><b>Chấm công mỗi ngày (3 cách linh hoạt)</b><p>• <b>Wi-Fi văn phòng:</b> Kết nối Wi-Fi công ty ➔ mở app ➔ bấm <b>"Chấm vào ca"</b> / <b>"Chấm ra ca"</b>.<br>• <b>Quét mã QR:</b> Dùng camera trên app quét mã tại Trạm QR lễ tân khi điện thoại không bắt được Wi-Fi.<br>• <b>Máy chấm công (Vân tay / Khuôn mặt):</b> Chấm trực tiếp trên máy chấm công tại văn phòng — dữ liệu tự động đồng bộ về app và bảng công.</p></div></div>';
  h += '</section>';

  // 3. Câu hỏi thường gặp
  h += '<div class="nvx-sec">Câu hỏi thường gặp (FAQ)</div>';
  h += '<section class="nvx-card" style="margin-bottom:12px">';
  
  // Nhóm 1: Chấm công (Wi-Fi · QR · Máy chấm công)
  h += '<div class="faq-sec">' + ni('clock', 15) + ' Chấm công (Wi-Fi · QR · Máy chấm công)</div>';
  h += '<details class="nvx-faq" open><summary>1. Chấm công bằng vân tay / khuôn mặt trên máy chấm công có hiện lên app không?</summary><div class="faq-body">' +
    '<b>Có.</b> Lượt chấm vân tay hoặc khuôn mặt trên máy chấm công văn phòng được cầu nối đồng bộ tự động lên hệ thống (thường trong vòng vài phút). Bạn có thể kiểm tra ngay tại mục <b>Chấm công hôm nay</b> trên Trang chủ với nhãn <i>Máy chấm công</i>.' +
    '</div></details>';
  h += '<details class="nvx-faq"><summary>2. Tại sao app báo "Ngoài mạng văn phòng" khi tôi đang ở công ty?</summary><div class="faq-body">' +
    'Nguyên nhân thường gặp nhất là điện thoại đang dùng 4G/5G hoặc bật VPN. Cách xử lý:<br>' +
    '• Đảm bảo bạn đã <b>kết nối đúng Wi-Fi văn phòng Alpha Books</b>.<br>' +
    '• <b>Tắt 4G/5G</b> tạm thời để điện thoại ưu tiên Wi-Fi.<br>' +
    '• <b>Tắt VPN / 1.1.1.1 / WARP</b> và tắt tính năng <i>iCloud Private Relay</i> (trên iPhone).<br>' +
    '• Quay lại màn hình chính của app và bấm nút <b>"Kiểm tra lại mạng"</b>.' +
    '</div></details>';

  h += '<details class="nvx-faq"><summary>2. Quên chấm công vào ca hoặc ra ca thì xử lý thế nào?</summary><div class="faq-body">' +
    'Nếu bạn quên chấm công, đừng lo lắng:<br>' +
    '• Vào tab <b>Đơn</b> ➔ Bấm <b>Tạo đơn mới</b>.<br>' +
    '• Chọn loại đơn: <b>"Giải trình công / Bổ sung giờ chấm"</b>.<br>' +
    '• Chọn ngày, nhập giờ thực tế bạn đã có mặt/về và nêu rõ lý do ➔ Bấm <b>Gửi đơn</b>.<br>' +
    '• Quản lý trực tiếp của bạn sẽ xem xét và phê duyệt bổ sung công.' +
    '</div></details>';

  h += '<details class="nvx-faq"><summary>3. Đi công tác hoặc gặp đối tác ngoài văn phòng thì chấm công sao?</summary><div class="faq-body">' +
    'Khi có lịch làm việc bên ngoài, bạn vào tab <b>Đơn</b> ➔ Tạo đơn <b>"Đi công tác"</b> hoặc <b>"Làm việc bên ngoài"</b> trước hoặc trong ngày làm việc. Khi đơn được duyệt, hệ thống sẽ tự động ghi nhận đủ công.' +
    '</div></details>';

  h += '<details class="nvx-faq"><summary>4. Có thể chấm công hộ đồng nghiệp được không?</summary><div class="faq-body">' +
    '<b>Tuyệt đối không.</b> Hệ thống xác thực danh tính qua tài khoản cá nhân, mạng Wi-Fi và thiết bị. Việc chấm công hộ vi phạm nghiêm trọng nội quy lao động của Alpha Books.' +
    '</div></details>';

  // Nhóm 2: Nghỉ phép & Đơn từ
  h += '<div class="faq-sec" style="margin-top:16px">' + ni('doc', 15) + ' Nghỉ phép & Đơn từ</div>';
  h += '<details class="nvx-faq"><summary>5. Làm sao để gửi đơn xin nghỉ phép, nghỉ ốm, việc riêng?</summary><div class="faq-body">' +
    'Vào tab <b>Đơn</b> ➔ Bấm <b>Tạo đơn mới</b> ➔ Chọn loại nghỉ (Phép năm, Nghỉ việc riêng, Nghỉ ốm hưởng BHXH, Nghỉ không lương...) ➔ Chọn ngày và lý do ➔ Bấm <b>Gửi đơn</b>. Số ngày phép năm còn lại sẽ được tự động trừ sau khi đơn được duyệt.' +
    '</div></details>';

  h += '<details class="nvx-faq"><summary>6. Xem số ngày nghỉ phép năm còn lại của tôi ở đâu?</summary><div class="faq-body">' +
    'Bạn có thể xem ngay ở đầu tab <b>Đơn</b> hoặc vào tab <b>Bạn ➔ Hồ sơ cá nhân</b>. App hiển thị rõ: Tổng ngày phép được hưởng trong năm, số ngày đã dùng và số ngày còn lại.' +
    '</div></details>';

  h += '<details class="nvx-faq"><summary>7. Ai là người duyệt đơn của tôi và bao lâu có kết quả?</summary><div class="faq-body">' +
    'Đơn của bạn được gửi tự động đến Quản lý trực tiếp của bộ phận (xem tên Quản lý tại tab <b>Bạn</b>). Khi quản lý Duyệt hoặc Từ chối, chuông thông báo trên app sẽ báo tin ngay cho bạn.' +
    '</div></details>';

  // Nhóm 3: Phiếu lương & Bảo mật
  h += '<div class="faq-sec" style="margin-top:16px">' + ni('luong', 15) + ' Bảng lương & Bảo mật</div>';
  h += '<details class="nvx-faq"><summary>8. Xem phiếu lương hàng tháng ở đâu? Có bảo mật không?</summary><div class="faq-body">' +
    'Vào tab <b>Lương</b> ➔ Nhập mã PIN cá nhân để mở khóa. Phiếu lương hiển thị chi tiết: Lương cơ bản, phụ cấp, ngày công thực tế, trừ BHXH, thuế TNCN và số thực lĩnh. <b>Chỉ duy nhất bạn</b> (qua mã PIN) và phòng HCNS/Kế toán mới xem được thông tin này.' +
    '</div></details>';

  h += '<details class="nvx-faq"><summary>9. Nếu thấy thắc mắc hoặc sai sót về lương/công thì làm sao?</summary><div class="faq-body">' +
    'Bạn hãy bấm nút <b>Góp ý & Báo lỗi</b> ngay dưới đây hoặc liên hệ trực tiếp phòng HCNS & Kế toán trước ngày chốt lương hàng tháng để được đối soát và điều chỉnh kịp thời.' +
    '</div></details>';

  // Nhóm 4: Tài khoản & Thiết bị
  h += '<div class="faq-sec" style="margin-top:16px">' + ni('lock', 15) + ' Tài khoản & Thiết bị</div>';
  h += '<details class="nvx-faq"><summary>10. Tôi quên mã PIN đăng nhập thì phải làm thế nào?</summary><div class="faq-body">' +
    'Bạn hãy liên hệ trực tiếp với Phòng HCNS Alpha Books. Quản trị viên nhân sự sẽ kiểm tra và đặt lại (reset) mã PIN mặc định cho bạn ngay lập tức.' +
    '</div></details>';

  h += '<details class="nvx-faq"><summary>11. Đổi điện thoại mới hoặc mất máy có bị mất dữ liệu không?</summary><div class="faq-body">' +
    'Hoàn toàn không. Dữ liệu công, đơn và lương được lưu an toàn trên máy chủ của công ty. Bạn chỉ cần mở trình duyệt trên điện thoại mới, truy cập link app và đăng nhập lại bằng Mã NV + Mã PIN là tiếp tục sử dụng bình thường.' +
    '</div></details>';

  h += '</section>';

  // 4. Hỗ trợ & Phản hồi
  h += '<div class="nvx-sec">Cần hỗ trợ thêm?</div>';
  h += '<section class="nvx-card" style="text-align:center;padding:18px 16px">';
  h += '<p style="margin:0 0 12px;font-size:13.5px;color:var(--mtx);line-height:1.5">Nếu gặp sự cố kỹ thuật hoặc có đề xuất cải tiến ứng dụng, bạn có thể gửi phản hồi trực tiếp tới Quản trị viên:</p>';
  h += '<button type="button" class="btn pri full" id="help-fb-btn" style="display:flex;align-items:center;justify-content:center;gap:8px">' + ni('chat', 18) + ' Gửi Góp ý & Báo lỗi ứng dụng</button>';
  h += '<p class="nvx-note" style="margin-top:12px">Phòng Hành chính Nhân sự Alpha Books luôn sẵn sàng đồng hành và hỗ trợ bạn.</p>';
  h += '</section>';

  return h;
}

function openFeedbackSheet(st) {
  st = st || (typeof LAST_ST !== 'undefined' ? LAST_ST : {});
  var types = ['Báo lỗi', 'Thắc mắc quy chế', 'Đề xuất tính năng'];
  var formHtml = '<div class="nvx-form">' +
    '<label class="lbl">Loại phản hồi</label>' +
    '<div class="xm-seg" role="radiogroup" aria-label="Loại phản hồi" id="app-fb-types">' +
      types.map(function (t, i) { return '<button type="button" class="' + (i ? '' : 'on') + '" data-t="' + t + '">' + t + '</button>'; }).join('') +
    '</div>' +
    '<label class="lbl" for="app-fb-c" style="margin-top:12px">Nội dung chi tiết <span style="color:#D93025">*</span></label>' +
    '<textarea id="app-fb-c" rows="4" maxlength="3000" placeholder="Mô tả cụ thể lỗi gặp phải hoặc thắc mắc của bạn…" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid var(--mline);background:var(--mcard);color:var(--mtx);font-size:14px;resize:vertical"></textarea>' +
    '<label class="lbl" for="app-fb-p" style="margin-top:10px">Số điện thoại liên hệ (tùy chọn)</label>' +
    '<input id="app-fb-p" maxlength="20" placeholder="Để quản trị viên tiện liên hệ hỗ trợ" style="width:100%;box-sizing:border-box;padding:10px;border-radius:10px;border:1px solid var(--mline);background:var(--mcard);color:var(--mtx);font-size:14px">' +
    '<p class="nvx-note" style="margin-top:10px">Phản hồi của bạn sẽ kèm thông tin người gửi để quản trị viên đối soát và hỗ trợ tốt nhất.</p>' +
    '<div id="app-fb-msg" style="margin-top:8px"></div>' +
    '<button type="button" class="btn pri full" id="app-fb-send" style="margin-top:12px">Gửi phản hồi</button>' +
    '</div>';

  var fnOpen = window.openSheet || (typeof openSheet === 'function' ? openSheet : null);
  var fnClose = window.closeSheet || (typeof closeSheet === 'function' ? closeSheet : null);
  if (!fnOpen) {
    fnOpen = function (title, body, cls) {
      var sh = $('#sheet'); if (!sh) return;
      var tEl = $('#sh-t');
      if (typeof title === 'string' && title.indexOf('<') >= 0) tEl.innerHTML = title;
      else if (tEl) tEl.textContent = title;
      var bEl = $('#sh-b'); if (bEl) bEl.innerHTML = body;
      sh.className = 'nvx-sheet' + (cls ? ' ' + cls : '');
      sh.hidden = false;
      requestAnimationFrame(function () { sh.classList.add('on'); });
      var f = sh.querySelector('[data-close].nvx-ib'); if (f) f.focus();
    };
  }
  if (!fnClose) {
    fnClose = function () {
      var sh = $('#sheet'); if (!sh) return;
      sh.classList.remove('on');
      setTimeout(function () { sh.hidden = true; }, 180);
    };
  }

  fnOpen('Góp ý & Báo lỗi', formHtml);

  var sh = $('#sheet');
  if (sh) {
    sh.querySelectorAll('[data-close]').forEach(function (b) { b.onclick = fnClose; });
  }

  var curType = 'Báo lỗi';
  var seg = $('#app-fb-types');
  if (seg) seg.onclick = function (e) {
    var b = e.target.closest('button[data-t]');
    if (!b) return;
    curType = b.getAttribute('data-t');
    seg.querySelectorAll('button').forEach(function (x) { x.classList.toggle('on', x === b); });
  };
  var sendBtn = $('#app-fb-send');
  if (sendBtn) sendBtn.onclick = function () {
    var c = ($('#app-fb-c') ? $('#app-fb-c').value : '').trim();
    var p = ($('#app-fb-p') ? $('#app-fb-p').value : '').trim();
    var msg = $('#app-fb-msg');
    if (c.length < 5) {
      if (msg) msg.innerHTML = '<div class="msg err">Vui lòng nhập nội dung chi tiết (ít nhất 5 ký tự).</div>';
      return;
    }
    sendBtn.disabled = true;
    if (msg) msg.innerHTML = '<div class="msg">Đang gửi phản hồi…</div>';
    var userMa = (st && st.me) ? st.me.ma : '';
    var userTab = (typeof NVT !== 'undefined') ? NVT.tab : '';
    api('/api/feedback', {
      type: curType,
      loai: curType,
      content: c,
      noi_dung: c,
      phone: p,
      an_danh: false,
      page: 'App Nhân viên · ' + userMa + ' · tab ' + userTab
    }).then(function (j) {
      if (j.ok) {
        if (msg) msg.innerHTML = '<div class="msg ok">✓ Cảm ơn bạn! Phản hồi đã được gửi tới quản trị viên.</div>';
        setTimeout(function () { fnClose(); }, 1600);
      } else {
        sendBtn.disabled = false;
        if (msg) msg.innerHTML = '<div class="msg err">' + esc(j.loi || 'Chưa gửi được, vui lòng thử lại.') + '</div>';
      }
    }).catch(function (er) {
      sendBtn.disabled = false;
      if (msg) msg.innerHTML = '<div class="msg err">Lỗi kết nối: ' + esc(er.message || 'vui lòng thử lại') + '</div>';
    });
  };
}

// Bắt sự kiện click toàn cục cho nút Góp ý & Báo lỗi
document.addEventListener('click', function (e) {
  var b = e.target.closest('#help-fb-btn, #app-fb-btn, [data-help-fb]');
  if (b) {
    e.preventDefault();
    openFeedbackSheet(typeof LAST_ST !== 'undefined' ? LAST_ST : {});
  }
});
// thu nhỏ ảnh đại diện 256×256 (cắt vuông giữa ảnh) → JPEG
function avResize(file, cb) {
  var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var s = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d'); g.drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 256, 256); cb(c.toDataURL('image/jpeg', 0.82)); }; im.onerror = function () { cb(''); }; im.src = rd.result; }; rd.onerror = function () { cb(''); }; rd.readAsDataURL(file);
}
// xem nội dung hợp đồng (HTML do Phần mềm nhân sự tạo từ mẫu – hiển thị trong khung cách ly, không chạy mã)
function nvDoc(title, html) {
  var m = document.createElement('div'); m.className = 'nvx-doc'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true');
  m.innerHTML = '<div class="bar"><b>' + esc(title) + '</b><button type="button" class="btn sm" id="doc-x">Đóng</button></div><iframe sandbox title="' + esc(title) + '"></iframe>';
  (document.querySelector('.nvx') || document.body).appendChild(m); var f = m.querySelector('iframe'); f.srcdoc = '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>body{margin:0;background:#fff;color:#111;font-family:"Times New Roman",Times,serif;font-size:15px;line-height:1.5;padding:18px 16px 40px}p{margin:0 0 4px;text-align:justify;white-space:pre-wrap}.tp-c{text-align:center;margin:0}.tp-h1{text-align:center;font-weight:700;font-size:17px;margin:4px 0 0}.tp-h2{font-weight:700;margin-top:8px}.tp-gap{height:8px}.tp-sign{display:grid;grid-template-columns:1fr 1fr;text-align:center;margin-top:14px;gap:10px}.tp-sign div{display:flex;flex-direction:column;gap:2px}.tp-sign i{font-size:12px;margin-bottom:44px}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:3px 5px}</style>' + html;
  var close = function () { m.remove(); document.removeEventListener('keydown', k); }, k = function (e) { if (e.key === 'Escape') close(); };
  m.querySelector('#doc-x').onclick = close; document.addEventListener('keydown', k); m.querySelector('#doc-x').focus();
}
function confirmBox(msg) { return window.confirm(msg); }
/* 07/12/2026 (1.0.10, anh): XÓA ĐƠN theo từng người – chỉ ẩn khỏi danh sách của chính mình, người khác vẫn thấy (lưu vết).
   Người gửi xóa đơn đang chờ duyệt / chờ đồng ý → đơn được hủy luôn. Máy chủ: POST /api/an-don { so }. */
function anLink(so, duyet) { return so ? '<a href="#" class="small an-x" data-an="' + esc(so) + '" title="Ẩn khỏi danh sách của bạn – người khác vẫn thấy">' + (duyet ? 'Ẩn khỏi danh sách' : 'Ẩn') + '</a>' : ''; }
document.addEventListener('click', function (e) {
  var a = e.target && e.target.closest ? e.target.closest('[data-an]') : null; if (!a) return; e.preventDefault(); e.stopPropagation();
  var so = a.getAttribute('data-an'), own = !a.closest('.nvx-duyet') && !a.closest('#bp'), cho = own && /Chờ (duyệt|đồng ý)/.test((a.closest('.nvx-don') || {}).textContent || '');
  if (!confirmBox('Xóa đơn ' + so + ' khỏi danh sách của bạn?\n' + (cho ? 'Đơn đang chờ nên sẽ được HỦY. ' : '') + 'Người khác (người gửi / người duyệt) vẫn thấy đơn này để lưu vết.')) return;
  a.textContent = 'Đang xóa…'; api('/api/an-don', { so: so }).then(function (j) { if (j.ok) { BP = null; boot('<div class="msg ok">Đã xóa đơn ' + esc(so) + ' khỏi danh sách của bạn' + (j.huy ? ' (đơn đã được hủy)' : '') + '.</div>'); } else { a.textContent = 'Xóa'; alert(j.loi || 'Chưa xóa được'); } });
}, true);
document.addEventListener('click', function (e) {
  if (e.target && e.target.closest && e.target.closest('a, button, input, select, textarea, [data-an], [data-huy], [data-xhuy], [data-dkhuy], [data-ghuy]')) return;
  var card = e.target && e.target.closest ? e.target.closest('[data-dondet]') : null;
  if (!card) return;
  var d = DON_DET[card.getAttribute('data-dondet')];
  if (d) openDonDetail(d);
});
document.addEventListener('keydown', function (e) {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  var card = e.target && e.target.closest ? e.target.closest('[data-dondet]') : null;
  if (!card || e.target !== card) return;
  e.preventDefault();
  var d = DON_DET[card.getAttribute('data-dondet')];
  if (d) openDonDetail(d);
});
var pendingMsg = '';
var lastBootAt = 0;
function boot(msg) {
  lastBootAt = Date.now();
  if (msg) pendingMsg = msg;
  try {
    var qs = new URLSearchParams(location.search);
    var qtb = qs.get('tb'); if (qtb && /^tb[\w-]{4,40}$/.test(qtb)) { TB_OPEN = qtb; history.replaceState(null, '', location.pathname); }
    var qtab = qs.get('tab'); if (qtab && /^[a-z]{2,6}$/.test(qtab)) { NVT.tab = qtab; NVT.sub = ''; sessionStorage.setItem('nv-tab', qtab); history.replaceState(null, '', location.pathname); }
    var qkh = qs.get('kh'); if (qkh && /^[\w-]{2,60}$/.test(qkh)) {
      NVT.tab = 'hoc'; NVT.sub = ''; NVT.dtK = qkh; NVT.dtI = -1;
      var qbai = qs.get('bai');
      NVT.dtBai = (qbai && /^[\w-]{1,60}$/.test(qbai)) ? qbai : '';
      try { sessionStorage.setItem('nv-tab', 'hoc'); sessionStorage.setItem('nv-dtk', qkh); sessionStorage.setItem('nv-dtbai', NVT.dtBai); } catch (e) { }
      history.replaceState(null, '', location.pathname);
    }
  } catch (e) { }
  if (qrToken) {
    var tk = qrToken; qrToken = null;
    try { history.replaceState(null, '', '/'); } catch (e) {}
    api('/api/qr', { t: tk }).then(function (j) {
      if (j.ok) { qrPass = j.pass; qrPassExp = Date.now() + (j.het - Date.now() > 0 && j.het - Date.now() < 130e3 ? j.het - Date.now() : 115e3) - 5e3; }
      else qrErr = j.loi;
      boot();
    });
    return;
  }
  api('/api/trang-thai').then(function (st) {
    if (!st || !st.ok) {
      app.innerHTML = '<div class="wrap">' + hdr('') + '<div class="card"><div class="msg err">' + esc((st && st.loi) || 'Không tải được dữ liệu từ máy chủ.') + '</div><button class="btn pri" style="margin-top:12px" onclick="boot()">Thử lại</button></div></div>';
      window.__APP_READY = true;
      return;
    }
    if (!st.setup) {
      app.innerHTML = '<div class="wrap">' + hdr('') + '<div class="card"><h2 style="font-size:19px">Chưa cài đặt</h2><p class="muted">Người quản lý mở <b>/quan-ly</b> để cài đặt lần đầu.</p><a class="btn pri" href="/quan-ly">Mở trang quản lý</a></div></div>';
      window.__APP_READY = true;
      return;
    }
    var _brand = (window.QTT_BR && window.QTT_BR.name) || st.ten_cty || 'Alpha Books';
    document.title = (/HR/i.test(_brand) ? _brand : _brand + ' HR') + ' · Cổng thông tin nhân sự';
    try { if (window.AlphaTheme && st.theme) window.AlphaTheme.updateFromServer(st.theme, st.me && st.me.ma); } catch (e) { }
    try {
      if (!st.me) {
        loginView(st, hasPass() ? 'Đăng nhập để chấm công bằng mã QR vừa quét (trong vòng 2 phút).' : NVT.dtK ? 'Đăng nhập để mở khóa học / bài học được chia sẻ.' : '');
        window.__APP_READY = true;
        return;
      }
      if (st.me.doi_mk) { mkDoiView(st); window.__APP_READY = true; return; } // 13/11: mật khẩu tạm do quản trị viên cấp → đổi trước khi dùng
      if (st.me.doi_pin) { pinDoiView(st); window.__APP_READY = true; return; } // 11/12: mã PIN tạm do HR cấp → bắt buộc đổi trước khi dùng
      try {
        nvView(st);
      } catch (renderErr) {
        if (NVT.tab !== 'home') {
          NVT.tab = 'home'; NVT.sub = '';
          try { sessionStorage.removeItem('nv-tab'); } catch (x) { }
          nvView(st);
        } else {
          throw renderErr;
        }
      }
      window.__APP_READY = true;
      if (pendingMsg) {
        var pm = $('#res') || $('#gmsg');
        if (pm) {
          pm.innerHTML = pendingMsg;
          pm.querySelectorAll('[data-late-tab]').forEach(function (b) {
            b.onclick = function () { NVT.tab = b.getAttribute('data-late-tab'); NVT.sub = ''; try { sessionStorage.setItem('nv-tab', NVT.tab); } catch (e) { } var y = scrY(); nvView(st); scrTop(y); };
          });
        }
        pendingMsg = '';
      }
      if (qrErr) { var resEl = $('#res'); if (resEl) resEl.innerHTML = '<div class="msg err">' + esc(qrErr) + '</div>'; qrErr = ''; }
    } catch (err) {
      window.__APP_READY = true;
      var msgTxt = (err && err.message) ? String(err.message) : String(err || 'Lỗi hiển thị giao diện');
      app.innerHTML = '<div class="wrap">' + hdr('') + '<div class="card"><h3 style="margin:0 0 8px">Không hiển thị được giao diện</h3><div class="msg err">Đã xảy ra lỗi khi tải trang: ' + esc(msgTxt) + '</div><div class="row" style="gap:8px;margin-top:12px;flex-wrap:wrap"><button class="btn pri" onclick="location.reload()">Tải lại trang</button><button class="btn" id="boot-reset-sess">Đăng nhập lại</button></div></div></div>';
      var rs = $('#boot-reset-sess');
      if (rs) rs.onclick = function () {
        try { sessionStorage.clear(); } catch (x) { }
        api('/api/dang-xuat', {}).then(function () { location.reload(); });
      };
    }
  }).catch(function (err) {
    window.__APP_READY = true;
    app.innerHTML = '<div class="wrap">' + hdr('') + '<div class="card"><div class="msg err">Không thể khởi động ứng dụng (' + esc((err && err.message) || 'lỗi mạng') + ').</div><button class="btn pri" style="margin-top:12px" onclick="boot()">Thử lại</button></div></div>';
  });
}
document.addEventListener('visibilitychange', function () {
  if (document.visibilityState === 'visible' && (Date.now() - lastBootAt > 60000) && (ROUTE === 'nv' || ROUTE === 'q') && $('#b-main') && !$('#b-main').disabled && !document.getElementById('alpha-hub-inline')) boot();
});

/* ================= MÀN HÌNH CHUNG (/tram) ================= */
var tramTimer = null, wakeLock = null, tramData = null, tramDdEdit = false;
function tramActivate() {
  app.innerHTML = '<div class="wrap">' + hdr('Trang Mã QR') + '<div class="card"><h2 style="font-size:19px">Kích hoạt trang Mã QR chấm công</h2>' +
    '<p class="muted">Thiết bị này sẽ đặt cố định ở văn phòng, dùng Wi-Fi văn phòng. Nhập mật khẩu tài khoản quản trị hệ thống (quantri) để kích hoạt (chỉ làm một lần).</p>' +
    '<label class="lbl" for="pin">Mật khẩu quantri</label>' + pwField('<input id="pin" type="password" autocomplete="current-password">') +
    '<div style="margin-top:14px"><button class="btn pri full" id="go">Kích hoạt</button></div><div id="out"></div></div>' + foot() + '</div>';
  $('#go').onclick = function () {
    api('/api/dang-nhap-ql', { pin: $('#pin').value }).then(function (j) {
      if (!j.ok) { $('#out').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; }
      api('/api/tram/kich-hoat', {}).then(function (k) { if (!k.ok) { $('#out').innerHTML = '<div class="msg err">' + esc(k.loi) + '</div>'; return; } tramBoot(); });
    });
  };
}
function tramRender(d) {
  tramData = d; DEMO = !!d.demo; if (tramDdEdit) return; /* 22/11: đang đặt tên địa điểm – không vẽ lại */
  var q = vp(d.now);
  var list = d.hom_nay.length ? d.hom_nay.map(function (o) {
    return '<div class="who"><div><b>' + esc(o.ten) + '</b> <span class="faint small">' + esc(o.ma) + '</span></div><div class="luot">' + o.luot.map(function (r) {
      return '<span class="chip ' + r.loai + '">' + (r.loai === 'vao' ? 'Vào' : 'Ra') + ' ' + fTime(r.t) + (r.cach !== 'wifi' ? ' · ' + CACH[r.cach] : '') + '</span>';
    }).join('') + '</div></div>';
  }).join('') : '<div class="empty">Chưa có ai chấm công hôm nay</div>';
  var vua = (d.vua_cham || []).map(function (r) {
    return '<div class="vua"><b>' + esc(r.ten) + '</b><span>' + (r.loai === 'vao' ? 'Vào ca' : 'Ra ca') + ' ' + fTime(r.t) + ' · ' + CACH[r.cach] + '</span></div>';
  }).join('');
  app.innerHTML = '<div class="tram"><div>' + hdr(d.ten_cty || '') + demoBar('tram') +
    '<div class="muted">' + THU[q.wd] + ', ' + fDate(d.now) + '</div><div class="clock" id="clk">' + fTime(Date.now()) + '</div>' +
    (d.qr ? '<div class="qrbox" id="qr">' + d.qr + '</div><div class="bar"><i id="bar" style="width:100%"></i></div>' +
      '<p class="muted" style="max-width:380px">Không chấm được qua Wi-Fi? Mở <b>camera</b> điện thoại và quét mã này. Mã đổi sau mỗi 30 giây, mã cũ hết hiệu lực ngay.</p>'
      : '<div class="card" style="margin-top:16px">Đơn vị đang dùng chế độ <b>chỉ chấm qua Wi-Fi</b> – không hiện mã QR.</div>') +
    '<p class="ipbox">IP hiện tại của máy này (' + esc(d.ip_loai) + '): ' + esc(d.ip) + '</p>' +
    '<p class="small" id="tdd-box">Địa điểm: <b>' + esc(d.dd || 'chưa đặt tên') + '</b> · <a href="#" id="tdd-ed">' + (d.dd ? 'Đổi' : 'Đặt tên chi nhánh, địa điểm') + '</a></p></div>' +
    '<div>' +
    guide('tram', 'Mã QR chấm công – mở trên một thiết bị cố định ở văn phòng', 'Cách chấm chính là bấm Vào ca / Ra ca trên điện thoại khi bắt Wi‑Fi văn phòng (sử dụng IP do Quản lý thêm tay). Trang này là <b>cách dự phòng</b>: hiện mã QR đổi mỗi 30 giây. Dùng khi: <b>điện thoại nhân viên không bắt được Wi‑Fi văn phòng</b> (Wi‑Fi lỗi, quá tải, đứng xa bộ phát, đang ở khu vực khác của công ty) → mở camera quét mã để chấm. Trang cũng cho biết ai đã chấm hôm nay.',
      ['Đảm bảo Quản lý đã thêm IP Wi‑Fi văn phòng trong mục <b>IP văn phòng</b> ở trang Quản lý.',
       'Trên điện thoại cùng Wi‑Fi, mở <a href="/">Trang nhân viên</a> → chọn nhân sự mẫu → bấm <b>Vào ca</b>. Tên hiện ngay ở khung <b>Hôm nay</b>.',
       'Tắt Wi‑Fi điện thoại (dùng 4G), mở <b>camera</b> quét mã QR này → bấm <b>Ra ca</b> → được nhận bằng QR. Ảnh chụp mã cũ quá 30 giây sẽ bị từ chối.']) + (vua ? '<div class="vuabox"><div class="small" style="font-weight:600">Vừa chấm</div>' + vua + '</div>' : '') + '<div class="card"><div class="row" style="justify-content:space-between"><h2 style="font-size:19px">Hôm nay</h2><span class="badge ok">' + d.hom_nay.length + '/' + d.so_nv + ' người</span></div>' + list + '</div>' +
    '<p class="faint small">Mở trang này trên một thiết bị cố định ở văn phòng mỗi khi bắt đầu ngày làm việc (hoặc để luôn bật). ' + (DEMO ? '' : '<a href="#" id="tout" class="faint">Gỡ kích hoạt</a>') + '</p></div></div>';
  guideBind();
  if ($('#tdd-ed')) $('#tdd-ed').onclick = function (e) { e.preventDefault(); tramDdEdit = true; $('#tdd-box').innerHTML = '<datalist id="tdd-l">' + (d.dds || []).map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist><input id="tdd-v" list="tdd-l" maxlength="60" value="' + esc(d.dd || '') + '" placeholder="VD: Trụ sở Hà Nội" style="max-width:240px"> <button class="btn sm pri" id="tdd-ok">Lưu</button> <button class="btn sm" id="tdd-no">Hủy</button>'; $('#tdd-v').focus();
    $('#tdd-ok').onclick = function () { try { localStorage.setItem('qtt-tram-dd', $('#tdd-v').value.trim()); } catch (x) { } tramDdEdit = false; tramLoad(); };
    $('#tdd-no').onclick = function () { tramDdEdit = false; tramRender(tramData); }; };
  if ($('#tout')) $('#tout').onclick = function (e) { e.preventDefault(); if (confirmBox('Gỡ kích hoạt trang Mã QR chấm công trên thiết bị này?')) api('/api/dang-xuat', { vai: 'tram' }).then(function () { tramBoot(); }); };
}
function tramTick() {
  if (!tramData) return;
  var c = $('#clk'); if (c) c.textContent = fTime(Date.now());
  var left = tramData.het_han - (tramData.now + (Date.now() - tramData._recv));
  var b = $('#bar'); if (b) b.style.width = Math.max(0, Math.min(100, left / 300)) + '%';
  if (left <= 0) tramLoad();
}
var tramLoading = false;
function tramLoad() {
  if (tramLoading) return; tramLoading = true;
  var tdd = ''; try { tdd = localStorage.getItem('qtt-tram-dd') || ''; } catch (e) { }
  api('/api/tram' + (tdd ? '?dd=' + encodeURIComponent(tdd) : '')).then(function (d) {
    tramLoading = false;
    if (d._status === 401) { tramData = null; return tramActivate(); }
    if (!d.ok) { var b = $('#bar'); if (b) b.style.background = 'var(--danger)'; return; }
    d._recv = Date.now(); tramRender(d);
  });
}
var tramStarted = false;
function tramBoot() {
  tramLoad();
  if (tramStarted) return; tramStarted = true;
  tramTimer = setInterval(tramTick, 1000);
  setInterval(function () { if (document.visibilityState === 'visible' && (!tramData || Date.now() - tramData._recv > 25000)) tramLoad(); }, 10000); // 1.0.14: giảm tần suất gọi máy chủ (trước 8s/lần)
  function lock() { if ('wakeLock' in navigator && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (w) { wakeLock = w; }).catch(function () {}); }
  lock(); document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { lock(); tramLoad(); } });
}

/* ================= QUẢN LÝ (/quan-ly) ================= */
var QL = { tab: 'ngay', cbSub: 'tc', ngay: null, d: null };
function qlIco(n, sz) {
  sz = sz || 17;
  var P = {
    ngay: '<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',
    tb: '<path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/>',
    nv: '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
    cb: '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    cd: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM17 17h4v4h-4zM14 20h3"/>',
    fp: '<path d="M12 11a4 4 0 0 1 4 4v2"/><path d="M8 15a4 4 0 0 1 8 0"/><path d="M12 7a8 8 0 0 1 8 8v3"/><path d="M4 15a8 8 0 0 1 16 0"/><path d="M12 3a12 12 0 0 1 12 12"/>',
    ok: '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    menu: '<line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/>',
    ext: '<path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/>',
    out: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>'
  };
  return '<svg width="' + sz + '" height="' + sz + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[n] || '') + '</svg>';
}
function qlSetup() {
  app.innerHTML = '<div class="wrap">' + hdr('Cài đặt lần đầu') + '<div class="card"><h2 style="font-size:19px">Cài đặt lần đầu</h2>' +
    '<p class="muted">Tạo <b>tài khoản quản trị hệ thống dự phòng</b> (tên đăng nhập <b>quantri</b>): dùng cho trang này và trang quản trị nhân sự, khi không còn quản trị viên nào đăng nhập được. Ghi nhớ mật khẩu – máy chủ không lưu ở dạng đọc được nên không lấy lại được.</p>' +
    '<label class="lbl" for="mcd">Mã cài đặt</label>' + pwField('<input id="mcd" type="password" autocomplete="off">') + '<p class="hint" style="margin-top:4px">Mã người triển khai đặt khi cài máy chủ (biến MA_CAI_DAT). Không có mã này thì không cài đặt được – để người lạ mở trang trước cũng không chiếm được quyền quản trị.</p>' +
    '<label class="lbl" for="ten">Tên đơn vị</label><input id="ten" type="text">' +
    '<label class="lbl" for="p1">Mật khẩu tài khoản quantri (từ 8 ký tự, có chữ và số)</label>' + pwField('<input id="p1" type="password" autocomplete="new-password">') +
    '<label class="lbl" for="p2">Nhập lại mật khẩu</label>' + pwField('<input id="p2" type="password" autocomplete="new-password">') +
    '<div style="margin-top:14px"><button class="btn pri full" id="go">Lưu cài đặt</button></div><div id="out"></div></div>' + foot() + '</div>';
  $('#go').onclick = function () {
    if ($('#p1').value !== $('#p2').value) { $('#out').innerHTML = '<div class="msg err">Hai lần nhập mật khẩu không khớp.</div>'; return; }
    api('/api/cai-dat-lan-dau', { ma_cai_dat: $('#mcd').value, ten_cty: $('#ten').value, pin: $('#p1').value }).then(function (j) { if (!j.ok) { $('#out').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; } qlLoad(); });
  };
}
function qlLogin() {
  app.innerHTML = '<div class="wrap">' + hdr('Quản lý') + '<div class="card"><h2 style="font-size:19px">Đăng nhập quản lý</h2>' +
    '<p class="muted small">Tài khoản quản trị hệ thống dự phòng <b>quantri</b> (đặt lúc cài đặt lần đầu).</p><label class="lbl" for="pin">Mật khẩu</label>' + pwField('<input id="pin" type="password" autocomplete="current-password">') +
    '<div style="margin-top:14px"><button class="btn pri full" id="go">Đăng nhập</button></div><div id="out"></div></div>' + foot() + '</div>';
  function go() { api('/api/dang-nhap-ql', { pin: $('#pin').value }).then(function (j) { if (!j.ok) { $('#out').innerHTML = '<div class="msg err">' + esc(j.loi) + '</div>'; return; } qlLoad(); }); }
  $('#go').onclick = go; $('#pin').onkeydown = function (e) { if (e.key === 'Enter') go(); }; $('#pin').focus();
}
function qlLoad(keepMsg) {
  api('/api/trang-thai').then(function (st) {
    if (!st.ok) { app.innerHTML = '<div class="wrap"><div class="msg err">' + esc(st.loi) + '</div></div>'; return; }
    if (!st.setup) return qlSetup();
    var q = '';
    if (QL.mode && QL.mode !== 'day' && QL.tu && QL.den) q = '?tu=' + encodeURIComponent(QL.tu) + '&den=' + encodeURIComponent(QL.den);
    else if (QL.ngay) q = '?ngay=' + encodeURIComponent(QL.ngay);
    api('/api/ql/tong-quan' + q).then(function (d) {
      if (d._status === 401) return qlLogin();
      if (!d.ok) { app.innerHTML = '<div class="wrap"><div class="msg err">' + esc(d.loi) + '</div></div>'; return; }
      QL.d = d;
      if (!QL.mode) QL.mode = 'day';
      if (!QL.ngay) QL.ngay = fDate(d.ngay0);
      if (d.ngay1 != null && (!QL.tu || !QL.den)) { QL.tu = fDate(d.ngay0); QL.den = fDate(d.ngay1); }
      qlRender(keepMsg);
    });
  });
}
function qlRender(msg) {
  var d = QL.d, mc = d.may_chung.filter(function (x) { return !x.bo_qua; });
  var warnCnt = mc.length + d.tu_choi.length;
  var TAB_TITLE = {
    ngay: 'Chấm công hôm nay',
    tb: 'Phương thức & Thiết bị',
    nv: 'Nhân viên & Mã máy',
    cb: 'Cảnh báo & Từ chối',
    cd: 'Cài đặt & Tích hợp'
  };
  if (!QL.tab0) { QL.tab0 = 1; QL.tab = 'ngay'; }
  DEMO = !!d.demo;
  var br = window.QTT_BR || {};
  function navItem(id, label, ico, cnt, isWarn) {
    return '<button type="button" class="ql-nav-item' + (QL.tab === id ? ' on' : '') + (isWarn ? ' warn' : '') + '" data-t="' + id + '">' +
      qlIco(ico, 16) + '<span>' + esc(label) + '</span>' + (cnt ? '<span class="ql-nav-cnt">' + cnt + '</span>' : '') + '</button>';
  }
  var brandMenu =
    '<div class="ql-brand-menu" role="menu">' +
      (!DEMO ? '<a class="ql-bm-item" href="/quan-tri" role="menuitem">' + qlIco('ext', 15) + '<span>Trang Quản trị</span></a>' : '') +
      '<a class="ql-bm-item" href="/tram" role="menuitem">' + qlIco('qr', 15) + '<span>Trạm QR</span></a>' +
      (DEMO ? '' : '<div class="ql-bm-sep"></div><button type="button" class="ql-bm-item dan" id="lo" role="menuitem">' + qlIco('out', 15) + '<span>Đăng xuất</span></button>') +
    '</div>';
  var header = '<header class="ql-hdr"><div class="ql-hdr-in">' +
    '<div class="ql-brand-wrap" id="ql-bw">' +
      '<button type="button" class="ql-brand" id="ql-bb" aria-haspopup="true" aria-expanded="false" title="Mở menu hệ thống (Trang Quản trị, Trạm QR, Đăng xuất)">' +
        '<div class="ql-brand-logo"><img src="' + esc(br.logo || '/icon.svg') + '" alt="Alpha Books"></div>' +
        '<div><div class="ql-brand-title">' + esc(d.cfg.ten_cty || br.name || 'Alpha Books') + '</div><div class="ql-brand-sub">Quản lý Chấm công</div></div>' +
        '<span class="ql-brand-caret" aria-hidden="true">▾</span>' +
      '</button>' +
      brandMenu +
    '</div>' +
    '<nav class="ql-nav" aria-label="Điều hướng Quản lý">' +
      navItem('ngay', 'Chấm công hôm nay', 'ngay', 0, false) +
      navItem('tb', 'Phương thức & Thiết bị', 'tb', 0, false) +
      navItem('nv', 'Nhân viên & Mã máy', 'nv', d.nv.length, false) +
      navItem('cb', 'Cảnh báo & Từ chối', 'cb', warnCnt, mc.length > 0) +
      navItem('cd', 'Cài đặt & Tích hợp', 'cd', 0, false) +
    '</nav>' +
  '</div></header>';
  var hasAnyDevice = d.ip_vp.some(function (r) { return r.hieu_luc; }) || (d.may_cham && d.may_cham.length > 0);
  var setupBanner = (!hasAnyDevice && QL.tab === 'ngay')
    ? '<div class="alert" style="background:var(--info-soft);color:var(--info-text);border:1px solid var(--info-border)"><span><b>Chưa có IP Wi‑Fi hoặc Máy chấm công:</b> Hãy thiết lập mạng Wi‑Fi văn phòng hoặc kết nối máy chấm công để nhân viên bắt đầu chấm công.</span><button class="btn sm pri" id="go-tb">Thiết lập ngay</button></div>'
    : '';
  var h = '<div class="ql-page">' +
    header +
    '<main class="ql-container">' +
      demoBar('ql') +
      guide('ql', 'Trang quản lý – dành cho kế toán, nhân sự', 'Theo dõi lượt chấm hằng ngày qua <b>Wi‑Fi</b>, <b>Quét mã QR</b> và <b>Máy chấm công (vân tay/khuôn mặt)</b>; quản lý thiết bị, mã chấm công nhân viên và xuất bảng công CSV.',
        ['Vào mục <b>Phương thức & Thiết bị</b> để khai báo IP Wi‑Fi văn phòng, mở Trạm QR hoặc kiểm tra đồng bộ Máy chấm công ZKTeco.',
         'Mở <a href="/">Trang nhân viên</a> (hoặc chấm trên máy chấm công) để kiểm tra lượt chấm tự động đồng bộ về mục <b>Chấm công hôm nay</b>.',
         'Kiểm tra mục <b>Cảnh báo & Từ chối</b> khi có lượt bị chặn hoặc mã từ máy chấm công chưa khớp Mã NV / Mã chấm công (MCC).']) +
      setupBanner +
      (mc.length && QL.tab !== 'cb' ? '<div class="alert"><b>Cảnh báo chấm hộ:</b> ' + mc.length + ' điện thoại đã dùng cho từ 2 nhân viên trở lên. <button class="btn sm" id="go-mc">Xem chi tiết</button></div>' : '') +
      qlCtyBar() +
      '<div id="qmsg">' + (msg || '') + '</div>' +
      '<div id="body"></div>' +
      foot() +
    '</main>' +
  '</div>';
  app.innerHTML = h;
  if ($('#ql-bb')) {
    $('#ql-bb').onclick = function (e) {
      e.stopPropagation();
      var w = $('#ql-bw'), op = !w.classList.contains('open');
      w.classList.toggle('open', op);
      this.setAttribute('aria-expanded', op ? 'true' : 'false');
    };
    if (!window._qlBwDoc) {
      window._qlBwDoc = 1;
      document.addEventListener('click', function (e) {
        var w = $('#ql-bw'), b = $('#ql-bb');
        if (w && !w.contains(e.target)) { w.classList.remove('open'); if (b) b.setAttribute('aria-expanded', 'false'); }
      });
    }
  }
  app.querySelectorAll('.ql-nav-item[data-t]').forEach(function (b) { b.onclick = function () { QL.tab = b.getAttribute('data-t'); qlRender(); }; });
  if ($('#q-cty')) $('#q-cty').onchange = function () { QL.cty = this.value; qlRender(); };
  guideBind();
  if ($('#lo')) $('#lo').onclick = function () { api('/api/dang-xuat', { vai: 'ql' }).then(qlLogin); };
  if ($('#go-mc')) $('#go-mc').onclick = function () { QL.tab = 'cb'; QL.cbSub = 'mc'; qlRender(); };
  if ($('#go-tb')) $('#go-tb').onclick = function () { QL.tab = 'tb'; qlRender(); };
  ({ ngay: tabNgay, tb: tabTb, nv: tabNv, cb: tabCb, cd: tabCd })[QL.tab]();
}
/* 17/11/2026: nhiều công ty dùng chung một máy chủ (cùng văn phòng, cùng Wi‑Fi) – lọc theo công ty; Wi‑Fi văn phòng dùng chung */
function qlCtys() { var o = {}; (QL.d.nv || []).forEach(function (x) { if (x.cty) o[x.cty] = 1; }); return Object.keys(o).sort(); }
function qlCtyBar() { var L = qlCtys(); if (L.length < 2) { QL.cty = ''; return ''; } return '<div class="card" style="padding:10px 16px"><div class="row"><label class="lbl" for="q-cty" style="margin:0">Công ty</label><select id="q-cty" style="max-width:340px"><option value="">Tất cả ' + L.length + ' công ty</option>' + L.map(function (c) { return '<option' + (QL.cty === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') + '</select><span class="muted small">Các công ty dùng chung máy chủ và Wi‑Fi văn phòng này</span></div></div>'; }
function qlInCty(ma) { if (!QL.cty) return true; var x = (QL.d.nv || []).filter(function (n) { return n.ma === ma; })[0]; return !!x && x.cty === QL.cty; }
function say(html, cls) { $('#qmsg').innerHTML = '<div class="msg ' + (cls || 'ok') + '" style="margin:0 0 12px">' + html + '</div>'; }
function after(j, okText) { if (j.ok) { qlLoad('<div class="msg ok" style="margin:0 0 12px">' + esc(okText) + '</div>'); } else say(esc(j.loi), 'err'); return j; }
function parseDMY(s) { var m = String(s).match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? Date.UTC(+m[3], +m[2] - 1, +m[1]) : null; }
function shiftDay(s, n) { var t = parseDMY(s); if (t === null) return s; var d = new Date(t + n * 864e5); return pad(d.getUTCDate()) + '/' + pad(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear(); }
function tabNgay() {
  var d0 = QL.d, d = Object.assign({}, d0, { cham: d0.cham.filter(function (r) { return qlInCty(r.ma); }), nv: d0.nv.filter(function (x) { return qlInCty(x.ma); }) }), rows = d.cham, sh = sharedMap();
  var fn = QL.fNgay || (QL.fNgay = { q: '', pb: '', st: '', cach: '', mcc: '', ip: '', loai: '' });
  if (fn.q == null) fn.q = ''; if (fn.mcc == null) fn.mcc = '';
  var nvMap = {}, pbSet = {};
  d.nv.forEach(function (x) { nvMap[x.ma] = x; if (x.pb && String(x.pb).trim()) pbSet[String(x.pb).trim()] = 1; });
  var pbList = Object.keys(pbSet).sort(function (a, b) { return a.localeCompare(b, 'vi'); });
  if (!Array.isArray(fn.pb)) fn.pb = fn.pb ? [fn.pb] : [];
  fn.pb = fn.pb.filter(function (p) { return pbSet[p]; });
  var PBN = '(Chưa phân phòng ban)';
  var mccSet = {}, mccMeta = (d.cfg && d.cfg.mcc_meta) || {};
  (d.may_cham || []).forEach(function (m) { var g = String((m && m.ten) || '').trim(); if (g) mccSet[g] = 1; });
  Object.keys(mccMeta).forEach(function (g) { g = String(g || '').trim(); if (g) mccSet[g] = 1; });
  rows.forEach(function (r) { if (r.cach === 'may') { var g = String(r.tb || '').trim(); if (g) mccSet[g] = 1; } });
  var mccList = Object.keys(mccSet).map(function (g) {
    var info = mccInfo(g);
    return { goc: g, label: info.ten + (info.kv ? ' (' + info.kv + ')' : '') };
  }).sort(function (a, b) { return a.label.localeCompare(b.label, 'vi'); });
  if (fn.mcc && !mccSet[fn.mcc]) fn.mcc = '';
  var wifiDdSet = {}, wifiRawSet = {};
  (d.ip_vp || []).forEach(function (r) {
    var dd = String(r.dd || '').trim(), ip0 = String(r.ip || '').trim();
    if (dd) wifiDdSet[dd] = 1; else if (ip0) wifiRawSet[ip0] = 1;
  });
  var wifiOpts = Object.keys(wifiDdSet).sort(function (a, b) { return a.localeCompare(b, 'vi'); }).map(function (dd) { return { v: 'dd:' + dd, label: dd }; })
    .concat(Object.keys(wifiRawSet).sort().map(function (ip0) { return { v: 'ip:' + ip0, label: ip0 }; }));
  if (fn.ip && !wifiOpts.some(function (o) { return o.v === fn.ip; })) fn.ip = '';
  var stMap = d0.st_map || null;
  var q = vp(d.ngay0);
  var mode = QL.mode || 'day', isRange = (d.ngay1 != null && d.ngay1 > d.ngay0);
  function dmyToIso(s) { var m = String(s || '').match(/^(\d{2})\/(\d{2})\/(\d{4})$/); return m ? m[3] + '-' + m[2] + '-' + m[1] : ''; }
  function isoToDmy(s) { var m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function weekBounds(dmy) {
    var t = parseDMY(dmy); if (t === null) return [dmy, dmy];
    var dt = new Date(t), dw = (dt.getUTCDay() + 6) % 7;
    var a = new Date(t - dw * 864e5), b = new Date(t + (6 - dw) * 864e5);
    return [pad(a.getUTCDate()) + '/' + pad(a.getUTCMonth() + 1) + '/' + a.getUTCFullYear(), pad(b.getUTCDate()) + '/' + pad(b.getUTCMonth() + 1) + '/' + b.getUTCFullYear()];
  }
  function monthBounds(ym) {
    var y = +ym.slice(0, 4), m = +ym.slice(5, 7), last = new Date(Date.UTC(y, m, 0)).getUTCDate();
    return ['01/' + pad(m) + '/' + y, pad(last) + '/' + pad(m) + '/' + y];
  }
  var ngayIso = dmyToIso(QL.ngay || fDate(d.ngay0)), tuIso = dmyToIso(QL.tu || fDate(d.ngay0)), denIso = dmyToIso(QL.den || fDate(d.ngay1 || d.ngay0)), curYm = (ngayIso || tuIso).slice(0, 7);
  var modeSeg = '<div class="ql-seg" role="tablist">' +
    [['day', 'Ngày'], ['week', 'Tuần'], ['month', 'Tháng'], ['range', 'Khoảng']].map(function (m) {
      return '<button type="button" class="' + (mode === m[0] ? 'on' : '') + '" data-qmode="' + m[0] + '">' + m[1] + '</button>';
    }).join('') + '</div>';
  var pickHtml = '';
  if (mode === 'day') {
    pickHtml = '<div class="ql-dpick"><button class="btn sm" id="prev" title="Ngày trước">‹</button><input id="ngay-iso" type="date" value="' + esc(ngayIso) + '" aria-label="Chọn ngày"><button class="btn sm" id="next" title="Ngày sau">›</button><button class="btn sm" id="today">Hôm nay</button><span class="ql-dow-tag">' + THU[q.wd] + '</span></div>';
  } else if (mode === 'week') {
    pickHtml = '<div class="ql-dpick"><button class="btn sm" id="prev" title="Tuần trước">‹</button><input id="ngay-iso" type="date" value="' + esc(tuIso) + '" title="Chọn ngày bất kỳ để xem tuần đó"><button class="btn sm" id="next" title="Tuần sau">›</button><button class="btn sm" id="today">Tuần này</button><span class="ql-dow-tag">' + esc(fDate(d.ngay0).slice(0, 5)) + ' – ' + esc(fDate(d.ngay1 || d.ngay0)) + '</span></div>';
  } else if (mode === 'month') {
    pickHtml = '<div class="ql-dpick"><button class="btn sm" id="prev" title="Tháng trước">‹</button><input id="thang-iso" type="month" value="' + esc(curYm) + '" aria-label="Chọn tháng"><button class="btn sm" id="next" title="Tháng sau">›</button><button class="btn sm" id="today">Tháng này</button></div>';
  } else {
    pickHtml = '<div class="ql-dpick"><span class="small muted">Từ</span><input id="tu-iso" type="date" value="' + esc(tuIso) + '"><span class="small muted">đến</span><input id="den-iso" type="date" value="' + esc(denIso) + '"><button class="btn sm pri" id="range-go">Xem</button></div>';
  }
  var h = '<div class="card ql-datecard"><div class="ql-datebar">' +
    '<div class="ql-datebar-l">' + modeSeg + pickHtml + '</div>' +
    '<div class="ql-datebar-r"><button class="btn sm pri" id="csv" title="Tải bảng chấm công tháng ' + esc(curYm.slice(5, 7) + '/' + curYm.slice(0, 4)) + ' (CSV)">Tải CSV tháng ' + esc(curYm.slice(5, 7) + '/' + curYm.slice(0, 4)) + '</button></div>' +
  '</div></div>';
  h += '<div class="ql-kpis" id="ngay-kpis"></div>';
  h += '<div class="card" style="padding:12px 16px"><div class="row" style="gap:8px;flex-wrap:wrap">' +
    '<input id="f-q" type="text" value="' + esc(fn.q) + '" placeholder="Tìm mã NV hoặc tên nhân viên…" style="flex:1;min-width:190px">' +
    '<div class="pbm" id="f-pb-w"><button type="button" class="pbm-btn" id="f-pb-btn"><span id="f-pb-lbl"></span><span>▾</span></button>' +
      '<div class="pbm-pop" id="f-pb-pop" hidden><input type="text" id="f-pb-q" placeholder="Tìm phòng ban…" autocomplete="off">' +
      '<div class="pbm-act"><button type="button" class="btn sm" id="f-pb-all">Chọn tất cả (đang hiển thị)</button><button type="button" class="btn sm" id="f-pb-none">Bỏ chọn</button></div>' +
      '<div class="pbm-list" id="f-pb-list"></div></div></div>' +
    (!isRange && stMap ? '<select id="f-st" style="max-width:165px"><option value="">Tất cả trạng thái</option><option value="dung"' + (fn.st === 'dung' ? ' selected' : '') + '>Đúng giờ</option><option value="muon"' + (fn.st === 'muon' ? ' selected' : '') + '>Đi muộn</option><option value="nghi"' + (fn.st === 'nghi' ? ' selected' : '') + '>Xin nghỉ</option><option value="chua"' + (fn.st === 'chua' ? ' selected' : '') + '>Chưa chấm</option></select>' : '') +
    '<select id="f-cach" style="max-width:170px"><option value="">Tất cả cách chấm</option>' +
      Object.keys(CACH).map(function (k) { return '<option value="' + k + '"' + (fn.cach === k ? ' selected' : '') + '>' + esc(CACH[k]) + '</option>'; }).join('') +
    '</select>' +
    '<select id="f-mcc" style="max-width:195px"><option value="">Tất cả máy chấm công</option>' +
      mccList.map(function (m) { return '<option value="' + esc(m.goc) + '"' + (fn.mcc === m.goc ? ' selected' : '') + '>' + esc(m.label) + '</option>'; }).join('') +
    '</select>' +
    '<select id="f-ip" style="max-width:195px"><option value="">Tất cả Wi-Fi / chi nhánh</option>' +
      wifiOpts.map(function (o) { return '<option value="' + esc(o.v) + '"' + (fn.ip === o.v ? ' selected' : '') + '>' + esc(o.label) + '</option>'; }).join('') +
    '</select>' +
    '<select id="f-loai" style="max-width:120px"><option value="">Tất cả loại</option><option value="vao"' + (fn.loai === 'vao' ? ' selected' : '') + '>Vào</option><option value="ra"' + (fn.loai === 'ra' ? ' selected' : '') + '>Ra</option></select>' +
    '<button type="button" class="btn sm" id="f-clr" hidden>Xóa lọc</button>' +
  '</div></div>';
  h += '<div id="ngay-sum-wrap"></div>';
  h += '<div id="ngay-det-wrap"></div>';
  h += '<div class="card"><h3 style="font-size:16px">Chấm bổ sung (quên chấm)</h3><div class="grid2" style="margin-top:6px"><div><label class="lbl" for="bs-nv-q">Nhân viên</label><div class="bs-ac"><input id="bs-nv-q" type="text" autocomplete="off" placeholder="Gõ tên hoặc mã NV…"><button type="button" class="bs-ac-clr" id="bs-nv-clr" title="Xóa chọn" hidden>&times;</button><input type="hidden" id="bs-ma"><div class="bs-ac-list" id="bs-nv-list" hidden></div></div></div>' +
    '<div class="grid2"><div><label class="lbl">Giờ (HH:MM)</label><input id="bs-gio" type="text" inputmode="numeric" placeholder="08:00"></div><div><label class="lbl">Loại</label><select id="bs-loai"><option value="vao">Vào</option><option value="ra">Ra</option></select></div></div></div>' +
    '<label class="lbl">Lý do (bắt buộc)</label><input id="bs-ghi" type="text" placeholder="VD: Quên chấm, đã xác nhận với trưởng phòng"><div style="margin-top:10px"><button class="btn pri" id="bs-go"' + (d.nv.length ? '' : ' disabled') + '>Thêm lượt cho ngày ' + esc(QL.ngay) + '</button></div></div>';
  $('#body').innerHTML = h;
  function nvNorm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
  function cachBadge(c) {
    var cls = c === 'wifi' ? 'wifi' : c === 'qr' ? 'qr' : c === 'may' ? 'may' : 'no';
    return '<span class="badge ' + cls + '">' + esc(CACH[c] || c) + '</span>';
  }
  function stBadgeHtml(info) {
    if (!info) return '<span class="faint">–</span>';
    if (info.st === 'dung') return '<span class="badge ok">Đúng giờ</span>';
    if (info.st === 'muon') return '<span class="badge err">Đi muộn +' + info.phut + 'p</span>' + (info.xm === 'duyet' ? ' <span class="badge wifi" title="Đơn xin đi muộn đã duyệt">Có phép</span>' : info.xm === 'cho' ? ' <span class="badge no" title="Đơn xin đi muộn đang chờ duyệt">Chờ duyệt</span>' : '');
    if (info.st === 'nghi') return '<span class="badge wifi">Xin nghỉ' + (info.loai ? ' · ' + esc(info.loai) : '') + '</span>';
    if (info.st === 'chua') return '<span class="badge no">Chưa chấm</span>';
    if (info.st === 'cho') return '<span class="badge">Chưa tới ca (' + esc(info.vao || '') + ')</span>';
    return '<span class="faint">–</span>';
  }
  function renderNgayTables() {
    var fQ = nvNorm(fn.q).trim(), fPbArr = fn.pb || [], fPb = fPbArr.length ? 1 : 0, pbHas = {}; fPbArr.forEach(function (p) { pbHas[p] = 1; });
    var pbOk = function (v) { v = String(v || '').trim(); return !!pbHas[v || PBN]; };
    var fSt = (!isRange && stMap) ? (fn.st || '') : '', fCach = fn.cach, fMcc = fn.mcc || '', fIp = fn.ip || '', fLoai = fn.loai;
    var hasFilter = !!(fQ || fPb || fSt || fCach || fMcc || fIp || fLoai);
    if ($('#f-clr')) $('#f-clr').hidden = !hasFilter;
    var pbNv = fPb ? d.nv.filter(function (x) { return pbOk(x.pb); }) : d.nv;
    var pbRows = fPb ? rows.filter(function (r) { return pbOk((nvMap[r.ma] || {}).pb); }) : rows;
    var activeNvCnt = pbNv.filter(function (x) { return x.active; }).length;
    var validRows = pbRows.filter(function (r) { return !r.huy; });
    var uniqPeople = {}; validRows.forEach(function (r) { uniqPeople[r.ma] = 1; });
    var cWifi = validRows.filter(function (r) { return r.cach === 'wifi'; }).length;
    var cQr = validRows.filter(function (r) { return r.cach === 'qr'; }).length;
    var cMay = validRows.filter(function (r) { return r.cach === 'may'; }).length;
    $('#ngay-kpis').innerHTML =
      '<div class="ql-kpi acc"><div class="ql-kpi-top"><span>Nhân sự có chấm</span>' + qlIco('ok', 16) + '</div><div class="ql-kpi-v">' + Object.keys(uniqPeople).length + '<small>/' + activeNvCnt + '</small></div><div class="ql-kpi-sub">' + (fPb ? esc(fPb) + ' · ' : '') + (isRange ? 'Trong khoảng đã chọn' : 'Trong ngày ' + esc(fDate(d.ngay0))) + '</div></div>' +
      '<div class="ql-kpi"><div class="ql-kpi-top"><span>Lượt qua Wi‑Fi</span>' + qlIco('tb', 16) + '</div><div class="ql-kpi-v">' + cWifi + '</div><div class="ql-kpi-sub">Mạng văn phòng</div></div>' +
      '<div class="ql-kpi"><div class="ql-kpi-top"><span>Lượt quét QR</span>' + qlIco('qr', 16) + '</div><div class="ql-kpi-v">' + cQr + '</div><div class="ql-kpi-sub">Trạm QR lễ tân</div></div>' +
      '<div class="ql-kpi"><div class="ql-kpi-top"><span>Máy chấm công</span>' + qlIco('fp', 16) + '</div><div class="ql-kpi-v">' + cMay + '</div><div class="ql-kpi-sub">Vân tay / Khuôn mặt</div></div>';
    var fRows = pbRows.filter(function (r) {
      if (fQ && nvNorm(r.ma).indexOf(fQ) < 0 && nvNorm(r.ten || '').indexOf(fQ) < 0) return false;
      if (fSt && (!stMap || !stMap[r.ma] || stMap[r.ma].st !== fSt)) return false;
      if (fCach && r.cach !== fCach) return false;
      if (fMcc && (r.cach !== 'may' || String(r.tb || '').trim() !== fMcc)) return false;
      if (fLoai && r.loai !== fLoai) return false;
      if (fIp) {
        if (fIp.indexOf('dd:') === 0) { if (!r.ip || ipDdOf(r.ip) !== fIp.slice(3)) return false; }
        else if (fIp.indexOf('ip:') === 0) { if (r.ip !== fIp.slice(3)) return false; }
      }
      return true;
    });
    var by = {};
    fRows.forEach(function (r) { if (r.huy) return; var nv = nvMap[r.ma] || {}; var o = by[r.ma] || (by[r.ma] = { ma: r.ma, ten: r.ten || nv.ten || r.ma, pb: nv.pb || '', vao: null, ra: null, _maxT: null, n: 0, cach: {}, days: {} }); o.n++; o.cach[r.cach] = 1; o.days[fDate(r.t)] = 1; if (!o.vao || r.t < o.vao) o.vao = r.t; if (!o._maxT || r.t > o._maxT) o._maxT = r.t; });
    Object.keys(by).forEach(function (k) { var o = by[k]; if (o.vao && o._maxT && o._maxT - o.vao >= 15 * 60e3) o.ra = o._maxT; });
    if (!isRange && stMap && (fSt === 'chua' || fSt === 'nghi' || fSt === 'cho') && !fCach && !fMcc && !fIp && !fLoai) {
      pbNv.forEach(function (x) {
        if (!x.active || by[x.ma]) return;
        var info = stMap[x.ma]; if (!info || info.st !== fSt) return;
        if (fQ && nvNorm(x.ma).indexOf(fQ) < 0 && nvNorm(x.ten || '').indexOf(fQ) < 0) return;
        by[x.ma] = { ma: x.ma, ten: x.ten || x.ma, pb: x.pb || '', vao: null, ra: null, n: 0, cach: {}, days: {} };
      });
    }
    var sum = Object.values(by);
    var stPills = '';
    if (!isRange && stMap) {
      var cntSt = { dung: 0, muon: 0, nghi: 0, chua: 0 };
      pbNv.forEach(function (x) { if (!x.active) return; var info = stMap[x.ma]; if (info && cntSt[info.st] != null) cntSt[info.st]++; });
      stPills = '<div class="row" style="gap:6px;flex-wrap:wrap;margin:6px 0 10px">' +
        [['dung', 'Đúng giờ', 'ok'], ['muon', 'Đi muộn', 'err'], ['nghi', 'Xin nghỉ', 'wifi'], ['chua', 'Chưa chấm', 'no']].map(function (it) {
          var on = fSt === it[0];
          return '<button type="button" class="badge ' + it[2] + '" data-stpill="' + it[0] + '" style="cursor:pointer;border:1px solid ' + (on ? 'currentColor' : 'transparent') + ';font-weight:' + (on ? '700' : '600') + '">' + it[1] + ': ' + cntSt[it[0]] + '</button>';
        }).join('') +
        (fSt ? '<button type="button" class="badge" data-stpill="" style="cursor:pointer;border:0">Hiện tất cả</button>' : '') +
      '</div>';
    }
    var sumTitle = isRange ? ('Tóm tắt từ ' + esc(fDate(d.ngay0)) + ' đến ' + esc(fDate(d.ngay1))) : ('Tóm tắt ngày ' + esc(QL.ngay));
    var sumCols = isRange ? 6 : (stMap ? 8 : 7);
    $('#ngay-sum-wrap').innerHTML = '<div class="card"><h3 style="font-size:16px;margin-bottom:4px">' + sumTitle + ' · ' + sum.length + '/' + activeNvCnt + ' người' + (fSt ? '' : ' có chấm') + (hasFilter ? ' <span class="muted small">(đang lọc)</span>' : '') + '</h3>' + stPills + '<div class="tblw"><table><thead><tr><th>Mã</th><th>Họ tên</th><th>Phòng ban</th>' + (!isRange && stMap ? '<th>Trạng thái</th>' : '') + (isRange ? '<th class="num">Số ngày</th>' : '<th class="num">Vào đầu tiên</th><th class="num">Ra cuối cùng</th>') + '<th class="num">Số lượt</th><th>Cách chấm</th></tr></thead><tbody>' +
      (sum.length ? sum.map(function (o) { return '<tr><td><span class="ql-chip-code">' + esc(o.ma) + '</span></td><td><b>' + esc(o.ten) + '</b></td><td class="small muted">' + esc(o.pb || '—') + '</td>' + (!isRange && stMap ? '<td>' + stBadgeHtml(stMap[o.ma]) + '</td>' : '') + (isRange ? '<td class="num"><b>' + Object.keys(o.days).length + '</b></td>' : '<td class="num">' + (o.vao ? fTime(o.vao) : '–') + '</td><td class="num">' + (o.ra ? fTime(o.ra) : '–') + '</td>') + '<td class="num">' + o.n + '</td><td><div class="row" style="gap:4px">' + (Object.keys(o.cach).length ? Object.keys(o.cach).map(cachBadge).join('') : '<span class="faint">–</span>') + '</div></td></tr>'; }).join('') : '<tr><td colspan="' + sumCols + '" class="empty">' + (hasFilter ? 'Không có nhân sự khớp bộ lọc' : 'Không có lượt chấm') + '</td></tr>') + '</tbody></table></div></div>';
    if (!isRange && stMap) {
      $('#ngay-sum-wrap').querySelectorAll('[data-stpill]').forEach(function (b) {
        b.onclick = function () { var v = b.getAttribute('data-stpill'); fn.st = (fn.st === v && v) ? '' : v; if ($('#f-st')) $('#f-st').value = fn.st; renderNgayTables(); };
      });
    }
    $('#ngay-det-wrap').innerHTML = '<div class="card"><h3 style="font-size:16px;margin-bottom:8px">Chi tiết từng lượt' + (hasFilter ? ' · ' + fRows.length + '/' + pbRows.length + ' lượt' : (pbRows.length ? ' · ' + pbRows.length + ' lượt' : '')) + '</h3><div class="tblw"><table><thead><tr>' + (isRange ? '<th>Ngày</th>' : '') + '<th class="num" style="text-align:left!important">Giờ</th><th>Mã NV</th><th>Nhân viên</th><th>Loại</th><th>Cách</th><th>IP / Chi nhánh</th><th>Thiết bị</th><th>Ghi chú</th><th></th></tr></thead><tbody>' +
      (fRows.length ? fRows.map(function (r) { return '<tr class="' + (r.huy ? 'strike' : '') + '">' + (isRange ? '<td class="small">' + fDate(r.t) + '</td>' : '') + '<td class="num" style="text-align:left!important">' + fTimeS(r.t) + '</td><td><span class="ql-chip-code">' + esc(r.ma) + '</span></td><td>' + esc(r.ten || r.ma) + shBadge(sh, r) + '</td><td><span class="badge ' + (r.loai === 'vao' ? 'wifi' : 'qr') + '">' + (r.loai === 'vao' ? 'Vào' : 'Ra') + '</span></td><td>' + cachBadge(r.cach) + '</td><td>' + (r.ip ? '<span class="ql-chip-code">' + esc(r.ip) + '</span>' : '<span class="faint">–</span>') + (r.ip && ipDdOf(r.ip) ? '<div class="small muted" style="margin-top:2px">' + esc(ipDdOf(r.ip)) + '</div>' : '') + '</td><td class="small">' + (r.cach === 'may' ? mccLabelHtml(r.tb) : esc(r.tb || '')) + '</td><td class="small">' + esc(r.ghi || '') + '</td><td><button class="btn sm" data-huy="' + r.id + '" data-kp="' + (r.huy ? 1 : 0) + '" data-info="' + esc((r.ma || '') + ' · ' + (r.ten || r.ma || '') + ' · ' + fTimeS(r.t)) + '">' + (r.huy ? 'Khôi phục' : 'Hủy') + '</button></td></tr>'; }).join('') : '<tr><td colspan="' + (isRange ? 10 : 9) + '" class="empty">' + (hasFilter ? 'Không có lượt chấm khớp bộ lọc' : 'Không có lượt chấm') + '</td></tr>') + '</tbody></table></div></div>';
    $('#ngay-det-wrap').querySelectorAll('[data-huy]').forEach(function (b) {
      b.onclick = function () {
        var id = +b.getAttribute('data-huy'), kp = b.getAttribute('data-kp') === '1', info = b.getAttribute('data-info') || '';
        if (kp) { api('/api/ql/cham', { huy: id, khoi_phuc: true }).then(function (j) { after(j, 'Đã khôi phục lượt chấm.'); }); return; }
        var ov = document.createElement('div');
        ov.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px';
        ov.innerHTML = '<div class="card" role="dialog" aria-modal="true" aria-label="Hủy lượt chấm" style="width:100%;max-width:420px;margin:0;padding:18px;box-shadow:0 20px 50px rgba(0,0,0,.22)">' +
          '<h3 style="margin:0 0 4px;font-size:16px">Hủy lượt chấm</h3>' +
          '<p class="small muted" style="margin:0 0 12px">' + esc(info) + '</p>' +
          '<label class="small" style="display:block;font-weight:600;margin-bottom:6px" for="huy-lydo">Lý do hủy <span style="color:#dc2626">*</span></label>' +
          '<input id="huy-lydo" type="text" maxlength="200" placeholder="Ví dụ: Chấm trùng Wi-Fi, chấm nhầm..." style="width:100%;box-sizing:border-box;padding:9px 11px;border:1px solid var(--border,#cbd5e1);border-radius:8px;font-size:14px">' +
          '<div id="huy-err" class="small" style="color:#dc2626;margin-top:6px;min-height:18px"></div>' +
          '<div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">' +
            '<button type="button" class="btn" id="huy-cancel">Đóng</button>' +
            '<button type="button" class="btn primary" id="huy-ok">Xác nhận hủy</button>' +
          '</div></div>';
        document.body.appendChild(ov);
        var inp = $('#huy-lydo', ov), err = $('#huy-err', ov), close = function () { if (ov.parentNode) ov.parentNode.removeChild(ov); };
        inp.focus();
        $('#huy-cancel', ov).onclick = close;
        ov.onclick = function (e) { if (e.target === ov) close(); };
        var submit = function () {
          var v = (inp.value || '').trim();
          if (!v) { err.textContent = 'Vui lòng nhập lý do hủy lượt chấm.'; inp.focus(); return; }
          $('#huy-ok', ov).disabled = true;
          api('/api/ql/cham', { huy: id, khoi_phuc: false, ly_do: v }).then(function (j) {
            if (j && j.ok) { close(); after(j, 'Đã hủy lượt chấm.'); }
            else { $('#huy-ok', ov).disabled = false; err.textContent = (j && j.loi) || 'Không hủy được lượt chấm.'; }
          });
        };
        $('#huy-ok', ov).onclick = submit;
        inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(); } else if (e.key === 'Escape') close(); };
      };
    });
  }
  renderNgayTables();
  $('#f-q').oninput = function () { fn.q = this.value; renderNgayTables(); };
  var pbOpts = pbList.slice(); if (d.nv.some(function (x) { return !(x.pb && String(x.pb).trim()); })) pbOpts.unshift(PBN);
  function pbLabel() { var n = fn.pb.length; $('#f-pb-lbl').textContent = n === 0 ? 'Tất cả phòng ban' : n === 1 ? fn.pb[0] : n + ' phòng ban đã chọn'; }
  function pbDraw() {
    var q = nvNorm($('#f-pb-q').value).trim();
    var ls = pbOpts.filter(function (p) { return !q || nvNorm(p).indexOf(q) >= 0; });
    $('#f-pb-list').innerHTML = ls.length ? ls.map(function (p) { return '<label><input type="checkbox" value="' + esc(p) + '"' + (fn.pb.indexOf(p) >= 0 ? ' checked' : '') + '><span>' + esc(p) + '</span></label>'; }).join('') : '<div class="small muted" style="padding:8px">Không tìm thấy phòng ban.</div>';
    $('#f-pb-list').querySelectorAll('input').forEach(function (c) {
      c.onchange = function () { var i = fn.pb.indexOf(c.value); if (c.checked && i < 0) fn.pb.push(c.value); else if (!c.checked && i >= 0) fn.pb.splice(i, 1); pbLabel(); renderNgayTables(); };
    });
  }
  pbLabel();
  $('#f-pb-btn').onclick = function (e) { e.stopPropagation(); var pop = $('#f-pb-pop'); pop.hidden = !pop.hidden; if (!pop.hidden) { $('#f-pb-q').value = ''; pbDraw(); $('#f-pb-q').focus(); } };
  $('#f-pb-pop').onclick = function (e) { e.stopPropagation(); };
  $('#f-pb-q').oninput = pbDraw;
  $('#f-pb-all').onclick = function () { var q = nvNorm($('#f-pb-q').value).trim(); pbOpts.forEach(function (p) { if ((!q || nvNorm(p).indexOf(q) >= 0) && fn.pb.indexOf(p) < 0) fn.pb.push(p); }); pbLabel(); pbDraw(); renderNgayTables(); };
  $('#f-pb-none').onclick = function () { fn.pb = []; pbLabel(); pbDraw(); renderNgayTables(); };
  if (!window.__pbmDoc) { window.__pbmDoc = 1; document.addEventListener('click', function () { var p = document.getElementById('f-pb-pop'); if (p) p.hidden = true; }); }
  if ($('#f-st')) $('#f-st').onchange = function () { fn.st = this.value; renderNgayTables(); };
  $('#f-cach').onchange = function () { fn.cach = this.value; renderNgayTables(); };
  $('#f-mcc').onchange = function () { fn.mcc = this.value; renderNgayTables(); };
  $('#f-ip').onchange = function () { fn.ip = this.value; renderNgayTables(); };
  $('#f-loai').onchange = function () { fn.loai = this.value; renderNgayTables(); };
  $('#f-clr').onclick = function () {
    fn.q = ''; fn.pb = []; fn.st = ''; fn.cach = ''; fn.mcc = ''; fn.ip = ''; fn.loai = '';
    $('#f-q').value = ''; pbLabel(); if ($('#f-st')) $('#f-st').value = ''; $('#f-cach').value = ''; $('#f-mcc').value = ''; $('#f-ip').value = ''; $('#f-loai').value = '';
    renderNgayTables();
  };
  function goDay(v) { if (parseDMY(v) === null) return say('Ngày dạng dd/mm/yyyy.', 'err'); QL.mode = 'day'; QL.ngay = v; QL.tu = QL.den = null; qlLoad(); }
  function goRange(tu, den) { if (parseDMY(tu) === null || parseDMY(den) === null) return say('Ngày không hợp lệ.', 'err'); QL.tu = tu; QL.den = den; qlLoad(); }
  $('#body').querySelectorAll('[data-qmode]').forEach(function (b) {
    b.onclick = function () {
      var m = b.getAttribute('data-qmode');
      QL.mode = m;
      var base = QL.ngay || fDate(d.now);
      if (m === 'day') { QL.tu = QL.den = null; qlLoad(); }
      else if (m === 'week') { var wb = weekBounds(base); goRange(wb[0], wb[1]); }
      else if (m === 'month') { var mb = monthBounds(dmyToIso(base).slice(0, 7)); goRange(mb[0], mb[1]); }
      else { var wb2 = weekBounds(base); QL.tu = QL.tu || wb2[0]; QL.den = QL.den || wb2[1]; qlRender(); }
    };
  });
  if ($('#prev')) $('#prev').onclick = function () {
    if (mode === 'day') goDay(shiftDay(QL.ngay, -1));
    else if (mode === 'week') { var wb = weekBounds(shiftDay(QL.tu || QL.ngay, -7)); goRange(wb[0], wb[1]); }
    else if (mode === 'month') {
      var y = +curYm.slice(0, 4), m = +curYm.slice(5, 7) - 1; if (m < 1) { m = 12; y--; }
      var mb = monthBounds(y + '-' + pad(m)); goRange(mb[0], mb[1]);
    }
  };
  if ($('#next')) $('#next').onclick = function () {
    if (mode === 'day') goDay(shiftDay(QL.ngay, 1));
    else if (mode === 'week') { var wb = weekBounds(shiftDay(QL.tu || QL.ngay, 7)); goRange(wb[0], wb[1]); }
    else if (mode === 'month') {
      var y = +curYm.slice(0, 4), m = +curYm.slice(5, 7) + 1; if (m > 12) { m = 1; y++; }
      var mb = monthBounds(y + '-' + pad(m)); goRange(mb[0], mb[1]);
    }
  };
  if ($('#today')) $('#today').onclick = function () {
    var td = fDate(d.now);
    if (mode === 'day') { QL.ngay = null; qlLoad(); }
    else if (mode === 'week') { var wb = weekBounds(td); goRange(wb[0], wb[1]); }
    else if (mode === 'month') { var mb = monthBounds(dmyToIso(td).slice(0, 7)); goRange(mb[0], mb[1]); }
  };
  if ($('#ngay-iso')) $('#ngay-iso').onchange = function () {
    var dmy = isoToDmy(this.value); if (!dmy) return;
    if (mode === 'day') goDay(dmy);
    else { var wb = weekBounds(dmy); goRange(wb[0], wb[1]); }
  };
  if ($('#thang-iso')) $('#thang-iso').onchange = function () {
    if (!/^\d{4}-\d{2}$/.test(this.value)) return;
    var mb = monthBounds(this.value); goRange(mb[0], mb[1]);
  };
  if ($('#range-go')) $('#range-go').onclick = function () {
    var a = isoToDmy($('#tu-iso').value), b = isoToDmy($('#den-iso').value);
    if (!a || !b) return say('Chọn đủ Từ ngày và Đến ngày.', 'err');
    goRange(a, b);
  };
  $('#csv').onclick = function () { location.href = '/api/ql/xuat?thang=' + encodeURIComponent(curYm.slice(5, 7) + '/' + curYm.slice(0, 4)); };
  var nvInput = $('#bs-nv-q'), nvHid = $('#bs-ma'), nvList = $('#bs-nv-list'), nvClr = $('#bs-nv-clr'), nvIdx = -1, nvMatches = [];
  function nvRenderList(qStr) {
    var kq = nvNorm(qStr).trim();
    nvMatches = !kq ? d.nv : d.nv.filter(function (x) { return nvNorm(x.ma + ' ' + x.ten).indexOf(kq) >= 0; });
    nvIdx = nvMatches.length ? 0 : -1;
    nvList.innerHTML = nvMatches.length
      ? nvMatches.slice(0, 50).map(function (x, i) { return '<button type="button" class="bs-ac-it' + (i === 0 ? ' on' : '') + '" data-nv-ma="' + esc(x.ma) + '"><b>' + esc(x.ma) + '</b><span>' + esc(x.ten) + '</span></button>'; }).join('') + (nvMatches.length > 50 ? '<div class="bs-ac-empty">Còn ' + (nvMatches.length - 50) + ' người khác – gõ thêm để lọc</div>' : '')
      : '<div class="bs-ac-empty">Không tìm thấy nhân viên phù hợp</div>';
    nvList.hidden = false;
    nvList.querySelectorAll('[data-nv-ma]').forEach(function (b) {
      b.onmousedown = function (ev) { ev.preventDefault(); nvPick(b.getAttribute('data-nv-ma')); };
    });
  }
  function nvPick(ma) {
    var x = d.nv.filter(function (o) { return o.ma === ma; })[0];
    if (!x) return;
    nvHid.value = x.ma; nvInput.value = x.ma + ' – ' + x.ten;
    nvClr.hidden = false; nvList.hidden = true;
  }
  if (nvInput) {
    nvInput.onfocus = function () { nvRenderList(nvHid.value ? '' : nvInput.value); };
    nvInput.oninput = function () { nvHid.value = ''; nvClr.hidden = !nvInput.value; nvRenderList(nvInput.value); };
    nvInput.onkeydown = function (e) {
      if (e.key === 'Escape') { nvList.hidden = true; return; }
      var items = nvList.querySelectorAll('[data-nv-ma]');
      if (!items.length || nvList.hidden) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        nvIdx = (nvIdx + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach(function (el, idx) { el.classList.toggle('on', idx === nvIdx); });
        items[nvIdx].scrollIntoView({ block: 'nearest' });
      } else if (e.key === 'Enter') {
        e.preventDefault();
        var pickEl = items[nvIdx >= 0 ? nvIdx : 0];
        if (pickEl) nvPick(pickEl.getAttribute('data-nv-ma'));
      }
    };
    nvInput.onblur = function () { setTimeout(function () { if (nvList) nvList.hidden = true; }, 120); };
    nvClr.onclick = function () { nvHid.value = ''; nvInput.value = ''; nvClr.hidden = true; nvInput.focus(); };
  }
  $('#bs-go').onclick = function () {
    var ma = $('#bs-ma').value;
    if (!ma) {
      var qv = nvNorm($('#bs-nv-q').value).trim();
      var exact = qv ? d.nv.filter(function (x) { return nvNorm(x.ma) === qv || nvNorm(x.ma + ' - ' + x.ten) === qv || nvNorm(x.ma + ' – ' + x.ten) === qv; }) : [];
      if (exact.length === 1) { nvPick(exact[0].ma); ma = exact[0].ma; }
    }
    if (!ma) { $('#bs-nv-q').focus(); return say('Chọn nhân viên từ danh sách gợi ý.', 'err'); }
    api('/api/ql/cham', { ma: ma, ngay: QL.ngay, gio: $('#bs-gio').value.trim(), loai: $('#bs-loai').value, ghi: $('#bs-ghi').value }).then(function (j) { after(j, 'Đã thêm lượt chấm bổ sung.'); });
  };
}
function sharedMap() { var m = {}; QL.d.may_chung.forEach(function (x) { if (!x.bo_qua) m[x.may] = x.nv; }); return m; }
function shBadge(sh, r) {
  if (!r.may || !sh[r.may]) return '';
  var others = sh[r.may].filter(function (o) { return o.ma !== r.ma; }).map(function (o) { return o.ten; });
  return others.length ? '<div><span class="badge err" title="Điện thoại này cũng đã dùng cho: ' + esc(others.join(', ')) + '">Máy dùng chung với ' + esc(others.join(', ')) + '</span></div>' : '';
}
function tabMcHtml() {
  var d = QL.d, list = d.may_chung;
  var h = '<div class="card"><h3 style="font-size:16px">Điện thoại dùng cho nhiều nhân viên</h3><p class="muted small">Mỗi trình duyệt trên điện thoại có một <b>mã máy</b> riêng, đăng xuất không mất. Khi cùng một máy đăng nhập hoặc chấm công cho từ 2 nhân viên trở lên, máy đó hiện ở đây. Thường gặp: một người cầm máy chấm hộ người khác; hoặc trường hợp hợp lệ như kế toán dùng máy mình để thử, nhân viên mượn máy khi điện thoại hỏng – kiểm tra xong bấm <b>Đã kiểm tra</b>.</p></div>';
  if (!list.length) h += '<div class="card"><div class="empty">Chưa phát hiện điện thoại nào dùng cho nhiều nhân viên.</div></div>';
  list.forEach(function (x) {
    h += '<div class="card mc' + (x.bo_qua ? ' ok' : '') + '"><div class="row" style="justify-content:space-between"><div><b>' + esc(x.nhan || 'Thiết bị') + '</b> <span class="ql-chip-code">mã ' + esc(x.may.slice(0, 6)) + '</span>' + (x.may === d.may_toi ? ' <span class="badge">máy bạn đang dùng</span>' : '') + '</div>' +
      (x.bo_qua ? '<span class="badge ok">Đã kiểm tra ' + fDate(x.bo_qua.t) + (x.bo_qua.ghi ? ': ' + esc(x.bo_qua.ghi) : '') + '</span>' : '<span class="badge err">Cần kiểm tra</span>') + '</div>' +
      '<div class="tblw" style="margin-top:8px"><table><thead><tr><th>Nhân viên</th><th class="num">Lần đầu trên máy này</th><th class="num">Lần gần nhất</th><th class="num">Số lần đăng nhập</th><th class="num">Số lượt chấm</th></tr></thead><tbody>' +
      x.nv.map(function (o) { return '<tr><td>' + esc(o.ma + ' – ' + o.ten) + '</td><td class="num">' + fTime(o.first) + ' ' + fDate(o.first) + '</td><td class="num">' + fTime(o.last) + ' ' + fDate(o.last) + '</td><td class="num">' + o.so_dn + '</td><td class="num">' + o.so_cham + '</td></tr>'; }).join('') +
      '</tbody></table></div><div class="row" style="margin-top:10px">' +
      (x.bo_qua ? '<button class="btn sm" data-bl="' + esc(x.may) + '">Theo dõi lại</button>' : '<input type="text" id="g-' + esc(x.may) + '" placeholder="Ghi chú (vd: máy kế toán dùng để thử)" style="max-width:340px"><button class="btn sm" data-bq="' + esc(x.may) + '">Đã kiểm tra</button>') + '</div></div>';
  });
  return h;
}
function bindMcEvents() {
  $('#body').querySelectorAll('[data-bq]').forEach(function (b) { b.onclick = function () { var m = b.getAttribute('data-bq'); api('/api/ql/may', { may: m, ghi: $('#g-' + m).value }).then(function (j) { after(j, 'Đã đánh dấu đã kiểm tra.'); }); }; });
  $('#body').querySelectorAll('[data-bl]').forEach(function (b) { b.onclick = function () { api('/api/ql/may', { may: b.getAttribute('data-bl'), bat_lai: true }).then(function (j) { after(j, 'Đã theo dõi lại máy này.'); }); }; });
}
function tabNv() {
  var d = Object.assign({}, QL.d, { nv: QL.d.nv.filter(function (x) { return qlInCty(x.ma); }) }), multi = qlCtys().length > 1;
  var fnv = QL.fNv || (QL.fNv = { q: '', st: '' });
  var h = '<div class="card" style="border-left:4px solid var(--accent);background:var(--accent-soft)"><div style="display:flex;align-items:flex-start;gap:12px"><div style="font-size:22px;line-height:1">ℹ️</div><div><h3 style="font-size:15.5px;margin:0 0 4px;color:var(--accent-strong)">Nguồn dữ liệu nhân sự duy nhất (Single Source of Truth)</h3><p class="muted small" style="margin:0 0 10px;line-height:1.5">Để hồ sơ có đầy đủ công ty con, phòng ban, chức vụ, hợp đồng, <b>mã chấm công (MCC)</b> và lịch làm việc, vui lòng tạo và quản lý nhân sự tại trang Quản trị toàn diện. Dữ liệu sẽ tự động đồng bộ sang đây.</p><a href="/quan-tri#appnv" class="btn pri sm" style="text-decoration:none;display:inline-flex;align-items:center;gap:6px">Sang Trang Quản trị Nhân sự (/quan-tri) &rarr;</a></div></div></div>';
  h += '<div class="card" style="padding:10px 14px"><details class="muted" style="font-size:13px"><summary style="cursor:pointer;font-weight:600">Thêm nhanh kỹ thuật khẩn cấp (Không khuyến khích – chỉ dùng khi lỗi mạng)</summary><div style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--border)"><p class="small muted" style="margin:0 0 8px">Lưu ý: Thêm tại đây chỉ cấp tài khoản chấm công nhanh, nhân viên sẽ chưa có hồ sơ ở trang Quản trị.</p><div class="grid2" style="margin-top:4px"><div><label class="lbl">Mã nhân viên</label><input id="n-ma" type="text" autocapitalize="characters" placeholder="AB001"></div><div><label class="lbl">Họ tên</label><input id="n-ten" type="text"></div></div><div class="grid2" style="margin-top:4px"><div><label class="lbl">Mã PIN ban đầu (4–8 chữ số)</label><input id="n-pin" type="tel" inputmode="numeric" style="max-width:220px"></div><div><label class="lbl">Công ty thành viên</label><input id="n-cty" type="text" placeholder="Vd: Sách Alpha, Omega Plus..."></div></div><div style="margin-top:10px"><button class="btn sm" id="n-go">Thêm nhanh</button></div></div></details></div>';
  h += '<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:10px"><h3 style="font-size:16px">Danh sách nhân viên (' + d.nv.length + ')</h3><div class="row" style="gap:8px;flex-wrap:wrap"><input id="nv-q" type="text" value="' + esc(fnv.q) + '" placeholder="Tìm mã NV, tên, MCC…" style="max-width:220px"><select id="nv-st" style="max-width:190px"><option value="">Tất cả trạng thái</option><option value="no_mcc"' + (fnv.st === 'no_mcc' ? ' selected' : '') + '>Chưa gắn Mã chấm công</option><option value="khoa"' + (fnv.st === 'khoa' ? ' selected' : '') + '>Đang tạm khóa PIN</option><option value="off"' + (fnv.st === 'off' ? ' selected' : '') + '>Đã ngừng</option></select></div></div>' +
    '<div class="tblw"><table><thead><tr><th>Mã NV</th><th>Họ tên</th><th>Mã chấm công (MCC)</th><th>Trạng thái</th><th>Đang đăng nhập trên</th><th></th></tr></thead><tbody id="nv-tbody"></tbody></table></div><p class="hint">Cột <b>Mã chấm công (MCC)</b> dùng để khớp với User ID trên máy chấm công vân tay/khuôn mặt (nếu để trống, hệ thống tự thử khớp theo Mã NV). Mỗi điện thoại/trình duyệt đăng nhập là một dòng.</p></div>';
  $('#body').innerHTML = h;
  function nvNorm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
  function drawNv() {
    var q = nvNorm(fnv.q).trim(), st = fnv.st;
    var rows = d.nv.filter(function (x) {
      if (st === 'no_mcc' && (!x.active || x.mcc)) return false;
      if (st === 'khoa' && !x.khoa) return false;
      if (st === 'off' && x.active) return false;
      if (q && nvNorm(x.ma + ' ' + x.ten + ' ' + (x.mcc || '') + ' ' + (x.cty || '')).indexOf(q) < 0) return false;
      return true;
    });
    $('#nv-tbody').innerHTML = rows.length ? rows.map(function (x) {
      return '<tr><td><span class="ql-chip-code">' + esc(x.ma) + '</span></td><td><b>' + esc(x.ten) + '</b>' + (multi && x.cty ? '<div class="muted small">' + esc(x.cty) + '</div>' : '') + '</td><td>' + (x.mcc ? '<span class="ql-chip-code">' + esc(x.mcc) + '</span>' : '<span class="faint small">Theo Mã NV</span>') + '</td><td>' + (x.active ? (x.khoa ? '<span class="badge err">Tạm khóa (sai PIN)</span>' : '<span class="badge ok">Đang dùng</span>') : '<span class="badge">Đã ngừng</span>') + '</td><td class="small">' + (x.thiet_bi.length ? x.thiet_bi.map(esc).join('<br>') : '<span class="faint">Chưa đăng nhập</span>') + '</td>' +
        '<td><div class="row" style="gap:6px"><button class="btn sm" data-a="pin" data-m="' + esc(x.ma) + '">Đặt lại PIN</button><button class="btn sm" data-a="go" data-m="' + esc(x.ma) + '">Gỡ đăng nhập</button>' + (x.khoa ? '<button class="btn sm" data-a="mo" data-m="' + esc(x.ma) + '">Mở khóa</button>' : '') + '<button class="btn sm ' + (x.active ? 'dan' : '') + '" data-a="act" data-v="' + (x.active ? 0 : 1) + '" data-m="' + esc(x.ma) + '">' + (x.active ? 'Ngừng' : 'Dùng lại') + '</button></div></td></tr>';
    }).join('') : '<tr><td colspan="6" class="empty">Không có nhân viên phù hợp</td></tr>';
    $('#nv-tbody').querySelectorAll('[data-a]').forEach(function (b) {
      b.onclick = function () {
        var ma = b.getAttribute('data-m'), a = b.getAttribute('data-a'), body = { ma: ma };
        if (a === 'pin') { var p = window.prompt('Mã PIN mới cho ' + ma + ' (4–8 chữ số):'); if (!p) return; body.pin = p; }
        if (a === 'go') body.go_thiet_bi = true;
        if (a === 'mo') body.mo_khoa = true;
        if (a === 'act') body.active = b.getAttribute('data-v') === '1';
        api('/api/ql/nv', body).then(function (j) { after(j, 'Đã cập nhật ' + ma + '.'); });
      };
    });
  }
  drawNv();
  $('#nv-q').oninput = function () { fnv.q = this.value; drawNv(); };
  $('#nv-st').onchange = function () { fnv.st = this.value; drawNv(); };
  if ($('#n-go')) {
    $('#n-go').onclick = function () { api('/api/ql/nv', { ma: $('#n-ma').value, ten: $('#n-ten').value, pin: $('#n-pin').value, cty: ($('#n-cty') ? $('#n-cty').value : '') }).then(function (j) { after(j, 'Đã thêm nhân viên.'); }); };
  }
}
/* 22/11/2026 (1.0.4, anh): IP văn phòng theo chi nhánh / địa điểm – đặt tên mới hoặc chọn tên đã có; 1 địa điểm nhiều IP */
function ipDdOf(ip) { var L = (QL.d && QL.d.ip_vp) || [], v6 = function (x) { return String(x).split(':').slice(0, 4).join(':').toLowerCase(); }; ip = String(ip || ''); var r = L.filter(function (x) { return x.ip === ip; })[0] || (ip.indexOf(':') >= 0 ? L.filter(function (x) { return x.ip.indexOf(':') >= 0 && v6(x.ip) === v6(ip); })[0] : null); return r && r.dd ? r.dd : ''; }
function mccInfo(raw) {
  var g = String(raw || '').trim();
  var meta = (QL.d && QL.d.cfg && QL.d.cfg.mcc_meta) || {};
  var m = g && meta[g];
  var ten = (m && m.ten) ? String(m.ten).trim() : g;
  var kv = (m && m.kv) ? String(m.kv).trim() : '';
  return { goc: g, ten: ten || g, kv: kv, renamed: !!(m && m.ten && m.ten !== g) };
}
function mccLabelHtml(raw) {
  var info = mccInfo(raw);
  if (!info.goc) return '';
  return '<span title="Tên gốc cầu nối: ' + esc(info.goc) + '"><b>' + esc(info.ten) + '</b>' + (info.kv ? ' <span class="badge" style="font-weight:500">' + esc(info.kv) + '</span>' : '') + '</span>';
}
function tabTb() {
  var d = QL.d, names = [], KO = '(Chưa đặt tên địa điểm)';
  d.ip_vp.forEach(function (r) { var k = r.dd || ''; if (k && names.indexOf(k) < 0) names.push(k); });
  var mccMeta = (d.cfg && d.cfg.mcc_meta) || {};
  Object.keys(mccMeta).forEach(function (k) { var kv = mccMeta[k] && mccMeta[k].kv; if (kv && names.indexOf(kv) < 0) names.push(kv); });
  names.sort();
  var onIpCnt = d.ip_vp.filter(function (r) { return r.hieu_luc; }).length;
  var mayList = d.may_cham || [];
  var mayLoiCnt = mayList.filter(function (m) { return (m.loi_tong || 0) > 0; }).length;
  var fDd = QL.fDd || '';
  var modeLabel = ({ wifi_hoac_qr: 'Wi‑Fi + QR + Máy chấm công', chi_wifi: 'Wi‑Fi + Máy chấm công', chi_qr: 'QR + Máy chấm công', chi_may: 'Chỉ Máy chấm công' })[d.cfg.che_do] || 'Wi‑Fi + QR + Máy chấm công';
  var dl = '<datalist id="dd-list">' + names.map(function (n) { return '<option value="' + esc(n) + '">'; }).join('') + '</datalist>';
  var h = '<div class="card" style="padding:12px 16px"><div class="row" style="justify-content:space-between"><div class="row"><span class="pill ' + (d.wifi ? 'ok' : 'no') + '"><span class="dot"></span>' + (d.wifi ? 'Máy này đang ở mạng văn phòng' : 'Máy này chưa ở mạng văn phòng') + '</span><span class="ql-chip-code">IP máy này (' + esc(d.ip_loai) + '): ' + esc(d.ip) + '</span></div><span class="small muted">Chế độ hiện tại: <b>' + esc(modeLabel) + '</b></span></div></div>';
  h += '<div class="ql-methods">' +
    '<div class="ql-mcard"><div class="ql-mcard-h"><span class="ql-mcard-t">' + qlIco('tb') + '1. Wi‑Fi văn phòng</span><span class="badge ' + (onIpCnt ? 'wifi' : 'no') + '">' + onIpCnt + ' IP hiệu lực</span></div><p class="muted small" style="margin:0">Nhân viên kết nối Wi‑Fi công ty và bấm Chấm vào/ra ngay trên App.</p></div>' +
    '<div class="ql-mcard"><div class="ql-mcard-h"><span class="ql-mcard-t">' + qlIco('qr') + '2. Trạm QR lễ tân</span><span class="badge qr">QR động 30s</span></div><p class="muted small" style="margin:0">Dùng khi điện thoại không bắt được Wi‑Fi văn phòng. <a href="/tram">Mở Trạm QR →</a></p></div>' +
    '<div class="ql-mcard"><div class="ql-mcard-h"><span class="ql-mcard-t">' + qlIco('fp') + '3. Máy chấm công</span><span class="badge ' + (mayList.length ? (mayLoiCnt ? 'err' : 'may') : '') + '">' + (mayList.length ? (mayList.length + ' máy' + (mayLoiCnt ? ' · ' + mayLoiCnt + ' có lỗi' : ' đã đồng bộ')) : 'Chưa có lượt') + '</span></div><p class="muted small" style="margin:0">Vân tay / Khuôn mặt (ZKTeco) tự đồng bộ qua cầu nối LAN về máy chủ.</p></div>' +
  '</div>';
  h += '<div class="card"><h3 style="font-size:16px">IP Wi‑Fi văn phòng theo chi nhánh, địa điểm</h3><p class="muted small">Lượt bấm qua Wi‑Fi được chấp nhận khi trùng một IP còn hiệu lực dưới đây. IPv4 so trùng hoàn toàn; IPv6 so theo 4 nhóm đầu. Chỉ IP do Quản lý thêm tay mới có hiệu lực lâu dài.</p>' + dl +
    '<div class="ipadd"><div><label class="lbl">Chi nhánh, địa điểm</label><input id="dd-v" type="text" list="dd-list" placeholder="VD: Trụ sở Hà Nội, Kho Long Biên" maxlength="60"></div><div><label class="lbl">IP</label><input id="ip-v" type="text" placeholder="Để trống = IP của máy này (' + esc(d.ip_loai) + ')" style="max-width:260px"></div><div class="ipadd-b"><button class="btn pri" id="ip-add">Thêm IP</button></div></div>' +
    '<p class="hint" style="margin-top:6px">Gõ tên mới hoặc chọn tên đã có trong danh sách. Để trống ô IP thì thêm IP của máy đang mở trang này.</p>' +
    (d.ip_vp.length ? '<div class="row" style="justify-content:space-between;margin:14px 0 8px;gap:8px;flex-wrap:wrap"><div class="row" style="gap:8px;flex-wrap:wrap;flex:1"><input id="ip-q" type="search" value="' + esc(QL.fIpQ || '') + '" placeholder="Tìm theo tên địa điểm hoặc IP…" style="min-width:210px;max-width:280px" aria-label="Tìm theo tên địa điểm hoặc IP"><select id="ip-f-dd" style="max-width:260px"><option value="">Tất cả địa điểm (' + d.ip_vp.length + ' IP)</option>' + names.map(function (n) { return '<option value="' + esc(n) + '"' + (fDd === n ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + (d.ip_vp.some(function (r) { return !r.dd; }) ? '<option value="__none__"' + (fDd === '__none__' ? ' selected' : '') + '>' + KO + '</option>' : '') + '</select>' + (fDd && fDd !== '__none__' ? '<button class="btn sm" id="ip-ren-btn">Đổi tên địa điểm</button><span id="ip-ren-box"></span>' : '') + '</div><span class="muted small" id="ip-cnt"></span></div><div class="tblw"><table><thead><tr><th>Chi nhánh / Địa điểm</th><th>IP</th><th>Loại</th><th>Nguồn</th><th class="num">Lần cuối</th><th>Hiệu lực</th><th></th></tr></thead><tbody id="ip-tbody"></tbody></table></div>'
      : '<div class="empty" style="margin-top:10px">Chưa có IP văn phòng. Nhập tên địa điểm rồi bấm Thêm IP khi máy này đang dùng Wi‑Fi văn phòng.</div>') +
    '</div>';
  h += '<div class="card"><div class="row" style="justify-content:space-between;margin-bottom:8px"><div><h3 style="font-size:16px">Máy chấm công (Vân tay / Khuôn mặt)</h3><p class="muted small" style="margin:4px 0 0">Dữ liệu từ máy chấm công ZKTeco trong mạng LAN được công cụ <code>AlphaBooks-ZKTeco-Bridge</code> đẩy tự động lên hệ thống. Bạn có thể đặt lại tên hiển thị và khu vực cho từng máy.</p></div><button class="btn sm" id="tb-go-cd">Cấu hình Mã kết nối →</button></div>' +
    '<div class="tblw"><table><thead><tr><th>Khu vực</th><th>Tên máy / Thiết bị</th><th class="num">Lượt hôm nay</th><th class="num">Đã đồng bộ</th><th class="num">Chưa khớp</th><th class="num">Đồng bộ gần nhất</th><th></th></tr></thead><tbody id="mcc-tbody">' +
    (mayList.length ? mayList.map(function (m, idx) {
      var info = mccInfo(m.ten);
      var lastTs = Math.max(m.last_t || 0, m.loi_last_t || 0);
      return '<tr data-mcc-row="' + idx + '">' +
        '<td>' + (info.kv ? '<span class="badge wifi">' + esc(info.kv) + '</span>' : '<span class="faint small">Chưa gắn</span>') + '</td>' +
        '<td><b>' + esc(info.ten) + '</b>' + (info.renamed ? '<div class="muted small">Tên gốc: <code>' + esc(info.goc) + '</code></div>' : '') + '</td>' +
        '<td class="num">' + (m.hom_nay || 0) + '</td>' +
        '<td class="num">' + (m.tong || 0) + '</td>' +
        '<td class="num">' + (m.loi_tong ? '<button type="button" class="badge err" data-mcc-err="' + esc(m.ten) + '" style="cursor:pointer;border:0" title="Xem nhật ký chưa khớp của máy này">' + m.loi_tong + ' lượt</button>' : '<span class="faint">0</span>') + '</td>' +
        '<td class="num">' + (lastTs ? (fTime(lastTs) + ' ' + fDate(lastTs)) : '—') + '</td>' +
        '<td>' + (DEMO ? '' : '<div class="row" style="gap:6px;justify-content:flex-end;flex-wrap:nowrap"><button type="button" class="btn sm" data-mcc-edit="' + idx + '">Đặt tên / Khu vực</button><button type="button" class="btn sm dan" data-mcc-del="' + idx + '">Xóa</button></div>') + '</td>' +
      '</tr>';
    }).join('') : '<tr><td colspan="7" class="empty">Chưa ghi nhận lượt đồng bộ nào từ máy chấm công.</td></tr>') +
    '</tbody></table></div></div>';
  h += '<div class="card"><h3 style="font-size:16px">Trạm Mã QR chấm công (/tram)</h3><p class="muted small">Mở trên một thiết bị đặt cố định ở văn phòng (điện thoại cũ, máy tính bảng, máy tính) đang dùng Wi‑Fi văn phòng. Dùng khi điện thoại nhân viên không bắt được Wi‑Fi văn phòng → mở camera trên App để quét mã.</p><a class="btn" href="/tram">Mở trang Mã QR chấm công trên máy này</a></div>';
  $('#body').innerHTML = h;
  if ($('#mcc-tbody')) {
    $('#mcc-tbody').querySelectorAll('[data-mcc-err]').forEach(function (b) {
      b.onclick = function () {
        QL.fTc = { q: '', loai: 'may', tb: b.getAttribute('data-mcc-err'), ngay: '' };
        QL.cbSub = 'tc';
        QL.tab = 'cb';
        qlRender();
      };
    });
    $('#mcc-tbody').querySelectorAll('[data-mcc-edit]').forEach(function (b) {
      b.onclick = function () {
        var idx = +b.getAttribute('data-mcc-edit'), m = mayList[idx];
        if (!m) return;
        var info = mccInfo(m.ten);
        var tr = b.closest('tr');
        tr.innerHTML = '<td colspan="7" style="background:var(--bg-surface-subtle);padding:10px 12px">' +
          '<div class="row" style="gap:8px;flex-wrap:wrap;align-items:flex-end">' +
            '<div><label class="lbl">Tên máy gốc</label><div class="ql-chip-code">' + esc(info.goc) + '</div></div>' +
            '<div><label class="lbl">Khu vực / Chi nhánh</label><input class="mcc-kv-in" type="text" list="dd-list" value="' + esc(info.kv) + '" placeholder="VD: Kho HN, VP HN" maxlength="60" style="min-width:170px"></div>' +
            '<div style="flex:1;min-width:200px"><label class="lbl">Tên hiển thị</label><input class="mcc-ten-in" type="text" value="' + esc(info.ten) + '" placeholder="VD: MCC Kho Hà Nội" maxlength="80"></div>' +
            '<div class="row" style="gap:6px"><button type="button" class="btn sm pri mcc-save">Lưu</button><button type="button" class="btn sm mcc-cancel">Hủy</button></div>' +
          '</div>' +
        '</td>';
        var kvIn = tr.querySelector('.mcc-kv-in'), tenIn = tr.querySelector('.mcc-ten-in');
        tenIn.focus();
        tr.querySelector('.mcc-cancel').onclick = function () { tabTb(); };
        tr.querySelector('.mcc-save').onclick = function () {
          api('/api/ql/mcc-ten', { goc: info.goc, ten: tenIn.value.trim(), kv: kvIn.value.trim() }).then(function (j) {
            after(j, 'Đã cập nhật tên máy chấm công.');
          });
        };
      };
    });
  }
  if ($('#mcc-tbody')) {
    $('#mcc-tbody').querySelectorAll('[data-mcc-del]').forEach(function (b) {
      b.onclick = function () {
        var idx = +b.getAttribute('data-mcc-del'), m = mayList[idx];
        if (!m) return;
        var info = mccInfo(m.ten);
        var label = info.ten + (info.kv ? ' (' + info.kv + ')' : '');
        if (!confirm('Xóa máy chấm công "' + label + '" khỏi danh sách?\n\nLưu ý:\n- Dữ liệu chấm công đã đồng bộ của nhân viên vẫn được giữ lại.\n- Các lượt chưa khớp của máy này (nếu có) sẽ bị xóa.\n- Nếu sau này cầu nối ZKTeco đẩy dữ liệu mới lên, máy sẽ tự hiện lại.')) return;
        api('/api/ql/mcc-xoa', { goc: info.goc }).then(function (j) {
          after(j, 'Đã xóa máy chấm công "' + label + '".');
        });
      };
    });
  }
  function ipNorm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd'); }
  function drawIpRows() {
    if (!$('#ip-tbody')) return;
    var q = ipNorm((QL.fIpQ || '').trim());
    var list = d.ip_vp.filter(function (r) {
      if (q && ipNorm((r.dd || '') + ' ' + (r.ip || '')).indexOf(q) < 0) return false;
      if (!QL.fDd) return true;
      if (QL.fDd === '__none__') return !r.dd;
      return r.dd === QL.fDd;
    });
    if ($('#ip-cnt')) $('#ip-cnt').textContent = (q || QL.fDd) ? ('Đang hiện ' + list.length + ' / ' + d.ip_vp.length + ' IP') : (d.ip_vp.length + ' IP');
    $('#ip-tbody').innerHTML = list.length ? list.map(function (r) {
      return '<tr><td><input class="dd-in" type="text" list="dd-list" data-sua="' + esc(r.ip) + '" value="' + esc(r.dd || '') + '" placeholder="Chọn / nhập địa điểm" style="min-width:170px" aria-label="Địa điểm của IP ' + esc(r.ip) + '"></td><td><span class="ql-chip-code">' + esc(r.ip) + '</span></td><td>' + (r.ip.indexOf(':') >= 0 ? 'IPv6' : 'IPv4') + '</td><td>' + (r.nguon === 'tay' ? 'Nhập tay' : 'Trang Mã QR') + '</td><td class="num">' + fTime(r.last) + ' ' + fDate(r.last) + '</td><td>' + (r.hieu_luc ? '<span class="badge wifi">Còn</span>' : '<span class="badge">Hết</span>') + '</td><td><button class="btn sm" data-x="' + esc(r.ip) + '">Xóa</button></td></tr>';
    }).join('') : '<tr><td colspan="7" class="empty">Không có IP nào khớp bộ lọc.</td></tr>';
    $('#ip-tbody').querySelectorAll('[data-sua]').forEach(function (el) { el.onchange = function () { api('/api/ql/ip', { sua: el.getAttribute('data-sua'), dd: el.value.trim() }).then(function (j) { after(j, el.value.trim() ? 'Đã gắn IP vào ' + el.value.trim() + '.' : 'Đã bỏ tên địa điểm của IP.'); }); }; });
    $('#ip-tbody').querySelectorAll('[data-x]').forEach(function (b) { b.onclick = function () { api('/api/ql/ip', { xoa: b.getAttribute('data-x') }).then(function (j) { after(j, 'Đã xóa IP.'); }); }; });
  }
  drawIpRows();
  if ($('#ip-q')) $('#ip-q').oninput = function () { QL.fIpQ = this.value; drawIpRows(); };
  if ($('#ip-f-dd')) $('#ip-f-dd').onchange = function () { QL.fDd = this.value; tabTb(); };
  if ($('#ip-ren-btn')) $('#ip-ren-btn').onclick = function () {
    var o = QL.fDd; $('#ip-ren-box').innerHTML = '<input id="ren-v" value="' + esc(o) + '" maxlength="60" style="max-width:220px"> <button class="btn sm pri" id="ren-ok">Lưu</button>';
    this.remove(); $('#ren-v').focus();
    $('#ren-ok').onclick = function () { var n = $('#ren-v').value.trim(); if (!n || n === o) return tabTb(); api('/api/ql/ip', { doi_ten: o, dd: n }).then(function (j) { QL.fDd = n; after(j, 'Đã đổi tên ' + o + ' thành ' + n + '.'); }); };
  };
  $('#ip-add').onclick = function () { var v = $('#ip-v').value.trim(), dd = $('#dd-v').value.trim(); var b = { dd: dd }; if (v) b.ip = v; api('/api/ql/ip', b).then(function (j) { after(j, v ? 'Đã thêm IP' + (dd ? ' cho ' + dd : '') + '.' : 'Đã thêm IP của máy này' + (dd ? ' cho ' + dd : '') + '.'); }); };
  $('#tb-go-cd').onclick = function () { QL.tab = 'cd'; qlRender(); };
}
function tabCb() {
  var d = QL.d, mc = d.may_chung.filter(function (x) { return !x.bo_qua; });
  if (!QL.cbSub) QL.cbSub = mc.length ? 'mc' : 'tc';
  var subHtml = '<div class="ql-subtabs" role="tablist">' +
    '<button type="button" class="ql-subtab' + (QL.cbSub === 'tc' ? ' on' : '') + '" data-cb="tc">Nhật ký từ chối &amp; chưa khớp (' + d.tu_choi.length + ')</button>' +
    '<button type="button" class="ql-subtab' + (QL.cbSub === 'mc' ? ' on' : '') + '" data-cb="mc">Máy dùng chung (' + mc.length + ' cần xử lý / ' + d.may_chung.length + ')</button>' +
    '</div><div id="cb-body"></div>';
  $('#body').innerHTML = subHtml;
  $('#body').querySelectorAll('[data-cb]').forEach(function (b) { b.onclick = function () { QL.cbSub = b.getAttribute('data-cb'); tabCb(); }; });
  if (QL.cbSub === 'mc') {
    $('#cb-body').innerHTML = tabMcHtml();
    bindMcEvents();
    return;
  }
  renderTcInto('#cb-body');
}
function renderTcInto(sel) {
  var d = QL.d, nvMap = {};
  d.nv.forEach(function (x) { nvMap[x.ma] = x.ten; });
  function tcKind(lyDo) {
    var s = String(lyDo || '');
    if (s.indexOf('Máy chấm công:') === 0) return 'may';
    if (s.indexOf('Đăng nhập sai') >= 0 || s.indexOf('PIN') >= 0) return 'dn';
    return 'wifi';
  }
  function fIsoVN(t) { var q = vp(t); return q.y + '-' + q.m + '-' + q.d; }
  var cntAll = d.tu_choi.length, cntMay = 0, cntWifi = 0, cntDn = 0;
  d.tu_choi.forEach(function (r) {
    var k = tcKind(r.ly_do);
    if (k === 'may') cntMay++; else if (k === 'dn') cntDn++; else cntWifi++;
  });
  var ft = QL.fTc || (QL.fTc = { q: '', loai: '', tb: '', ngay: '' });
  if (ft.ngay && /^\d{2}\/\d{2}\/\d{4}$/.test(ft.ngay)) {
    ft.ngay = ft.ngay.slice(6, 10) + '-' + ft.ngay.slice(3, 5) + '-' + ft.ngay.slice(0, 2);
  }
  var selIds = {};
  var keepDays = d.cfg && d.cfg.tu_choi_giu_ngay !== undefined ? String(d.cfg.tu_choi_giu_ngay) : '60';
  $(sel).innerHTML =
    '<div class="card"><h3 style="font-size:16px">Nhật ký từ chối &amp; chưa khớp (' + cntAll + ' lượt gần nhất)</h3>' +
    '<p class="muted small" style="margin-top:4px">Gồm lỗi Wi‑Fi/QR, đăng nhập sai và lượt đồng bộ từ <b>Máy chấm công</b> chưa khớp Mã NV / Mã chấm công (MCC). Có chống trùng nên không bị lặp lại mỗi giờ.</p>' +
    '<div class="ql-subtabs" id="tc-quick" style="margin:12px 0 10px;flex-wrap:wrap;align-items:center">' +
      '<button type="button" class="ql-subtab' + (!ft.loai ? ' on' : '') + '" data-ql="">Tất cả (' + cntAll + ')</button>' +
      '<button type="button" class="ql-subtab' + (ft.loai === 'may' ? ' on' : '') + '" data-ql="may">Lỗi Máy chấm công (' + cntMay + ')</button>' +
      '<button type="button" class="ql-subtab' + (ft.loai === 'wifi' ? ' on' : '') + '" data-ql="wifi">Lỗi Wi‑Fi / QR (' + cntWifi + ')</button>' +
      '<button type="button" class="ql-subtab' + (ft.loai === 'dn' ? ' on' : '') + '" data-ql="dn">Đăng nhập sai / PIN (' + cntDn + ')</button>' +
      (cntMay && !DEMO ? '<span class="grow"></span><button type="button" class="btn sm pri" id="tc-rematch" title="Đối chiếu lại các lượt lỗi máy chấm công với danh sách Mã NV / MCC hiện tại để ghi nhận công">Khớp lại lượt lỗi MCC</button>' : '') +
    '</div>' +
    '<details style="margin:0 0 12px;background:var(--bg-surface-subtle);padding:10px 12px;border-radius:10px">' +
      '<summary style="cursor:pointer;font-weight:600;font-size:13.5px">Dọn dẹp &amp; tự động xóa nhật ký cũ</summary>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px">' +
        '<label class="small" for="tc-auto">Tự động xóa log cũ hơn:</label>' +
        '<select id="tc-auto" style="max-width:220px"' + (DEMO ? ' disabled' : '') + '>' +
          '<option value="30"' + (keepDays === '30' ? ' selected' : '') + '>30 ngày (1 tháng)</option>' +
          '<option value="45"' + (keepDays === '45' ? ' selected' : '') + '>45 ngày</option>' +
          '<option value="60"' + (keepDays === '60' ? ' selected' : '') + '>60 ngày (2 tháng · mặc định)</option>' +
          '<option value="90"' + (keepDays === '90' ? ' selected' : '') + '>90 ngày (3 tháng)</option>' +
          '<option value="0"' + (keepDays === '0' ? ' selected' : '') + '>Tắt tự động xóa</option>' +
        '</select>' +
        '<div class="grow"></div>' +
        '<button type="button" class="btn sm" id="tc-del-30"' + (DEMO ? ' disabled' : '') + '>Xóa cũ hơn 30 ngày</button>' +
        '<button type="button" class="btn sm" id="tc-del-60"' + (DEMO ? ' disabled' : '') + '>Xóa cũ hơn 60 ngày</button>' +
      '</div>' +
      '<div class="row" style="gap:8px;flex-wrap:wrap;margin-top:10px;align-items:center">' +
        '<label class="small muted" for="tc-del-tu">Từ ngày</label><input id="tc-del-tu" type="date" style="max-width:165px">' +
        '<label class="small muted" for="tc-del-den">Đến ngày</label><input id="tc-del-den" type="date" style="max-width:165px">' +
        '<select id="tc-del-loai" style="max-width:190px">' +
          '<option value="">Tất cả loại log</option>' +
          '<option value="may">Chỉ máy chấm công</option>' +
          '<option value="wifi">Chỉ Wi‑Fi / QR</option>' +
          '<option value="dn">Chỉ đăng nhập sai / PIN</option>' +
        '</select>' +
        '<button type="button" class="btn sm dan" id="tc-del-btn"' + (DEMO ? ' disabled' : '') + '>Xóa theo khoảng ngày</button>' +
      '</div>' +
    '</details>' +
    '<div class="row" style="gap:8px;flex-wrap:wrap;margin:10px 0 12px">' +
      '<input id="tc-q" type="text" value="' + esc(ft.q) + '" placeholder="Tìm mã, tên, IP, thiết bị, chi tiết…" style="flex:1;min-width:200px">' +
      '<select id="tc-tb" style="max-width:210px"></select>' +
      '<input id="tc-ngay" type="date" value="' + esc(ft.ngay) + '" style="max-width:165px" aria-label="Lọc theo ngày" title="Lọc theo ngày">' +
      '<button type="button" class="btn sm" id="tc-clr" hidden>Xóa lọc</button>' +
      '<span class="muted small" id="tc-cnt"></span>' +
    '</div>' +
    '<div class="row" id="tc-bulk" hidden style="gap:10px;margin:0 0 10px;padding:8px 12px;border-radius:10px;background:var(--alpha-orange-soft);border:1px solid var(--alpha-orange-border)">' +
      '<b class="small" id="tc-bulk-cnt" style="color:var(--alpha-orange-active)"></b>' +
      '<button type="button" class="btn sm dan" id="tc-bulk-del"' + (DEMO ? ' disabled' : '') + '>Xóa các dòng đã chọn</button>' +
      '<button type="button" class="btn sm" id="tc-bulk-clr">Bỏ chọn</button>' +
    '</div>' +
    '<div class="tblw"><table><thead><tr><th style="width:36px;text-align:center"><input type="checkbox" id="tc-all" aria-label="Chọn tất cả"' + (DEMO ? ' disabled' : '') + '></th><th class="num" style="text-align:left!important">Lúc</th><th>Nhân viên / Mã máy</th><th>IP</th><th>Thiết bị</th><th>Chi tiết</th></tr></thead><tbody id="tc-body"></tbody></table></div></div>';

  var lastRows = [];
  function syncTbOptions() {
    var tbs = {}, list = [];
    d.tu_choi.forEach(function (r) {
      if (ft.loai && tcKind(r.ly_do) !== ft.loai) return;
      var t = String(r.tb || '').trim();
      if (t && !tbs[t]) { tbs[t] = 1; list.push(t); }
    });
    list.sort();
    if (ft.tb && list.indexOf(ft.tb) < 0) ft.tb = '';
    var tbEl = $('#tc-tb');
    var placeholder = ft.loai === 'may' ? 'Tất cả máy chấm công' : ft.loai === 'wifi' ? 'Tất cả thiết bị Wi‑Fi/QR' : 'Tất cả thiết bị';
    tbEl.innerHTML = '<option value="">' + placeholder + '</option>' +
      list.map(function (t) {
        var inf = mccInfo(t);
        var lbl = inf.ten + (inf.kv ? ' (' + inf.kv + ')' : '');
        return '<option value="' + esc(t) + '"' + (ft.tb === t ? ' selected' : '') + '>' + esc(lbl) + '</option>';
      }).join('');
  }
  function updateBulkBar() {
    var ids = Object.keys(selIds).filter(function (k) { return selIds[k]; });
    $('#tc-bulk').hidden = ids.length === 0;
    $('#tc-bulk-cnt').textContent = 'Đã chọn ' + ids.length + ' dòng nhật ký';
    var allEl = $('#tc-all');
    if (allEl) {
      var visIds = lastRows.filter(function (r) { return r.id; }).map(function (r) { return String(r.id); });
      allEl.checked = visIds.length > 0 && visIds.every(function (id) { return !!selIds[id]; });
      allEl.indeterminate = !allEl.checked && visIds.some(function (id) { return !!selIds[id]; });
    }
  }
  function tcReasonText(lyDo) {
    var s = String(lyDo || '');
    if (s.indexOf(' · chế độ ') >= 0) {
      if (s.indexOf('chế độ chi_may') >= 0) return 'Chấm qua App bị chặn: đơn vị chỉ cho chấm qua Máy chấm công';
      if (s.indexOf('QR quá 2 phút') >= 0) return 'Mã QR không hợp lệ hoặc đã hết hạn (quá 2 phút)';
      if (s.indexOf('chế độ chi_qr') >= 0) return 'Chấm Wi-Fi bị chặn: đơn vị đang bật chế độ chỉ quét QR';
      if (s.indexOf('IP không khớp') >= 0) return 'IP Wi-Fi không khớp danh sách văn phòng';
    }
    return s;
  }
  function tcDraw() {
    syncTbOptions();
    var q = ft.q.trim().toLowerCase(), ng = ft.ngay.trim();
    var hasF = !!(q || ft.loai || ft.tb || ng);
    $('#tc-clr').hidden = !hasF;
    var rows = d.tu_choi.filter(function (r) {
      if (ft.loai && tcKind(r.ly_do) !== ft.loai) return false;
      if (ft.tb && String(r.tb || '').trim() !== ft.tb) return false;
      if (ng && fIsoVN(r.t) !== ng) return false;
      if (q) {
        var nvLabel = r.ma ? (nvMap[r.ma] ? r.ma + ' ' + nvMap[r.ma] : r.ma) : '';
        var inf = mccInfo(r.tb);
        var hay = (nvLabel + ' ' + (r.ip || '') + ' ' + (r.tb || '') + ' ' + inf.ten + ' ' + inf.kv + ' ' + tcReasonText(r.ly_do) + ' ' + (r.ly_do || '') + ' ' + fDate(r.t)).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
    lastRows = rows;
    $('#tc-cnt').textContent = hasF ? ('Đang hiện ' + rows.length + ' / ' + d.tu_choi.length + ' lượt') : (d.tu_choi.length + ' lượt');
    $('#tc-body').innerHTML = rows.length
      ? rows.map(function (r) {
          var who = r.ma ? (nvMap[r.ma] ? nvMap[r.ma] + ' (' + r.ma + ')' : r.ma) : '';
          var chk = selIds[String(r.id)] ? ' checked' : '';
          return '<tr><td style="width:36px;text-align:center"><input type="checkbox" class="tc-chk" data-id="' + esc(r.id) + '"' + chk + (DEMO ? ' disabled' : '') + '></td><td class="num" style="text-align:left!important">' + fTimeS(r.t) + ' ' + fDate(r.t) + '</td><td>' + (who ? '<span class="ql-chip-code">' + esc(who) + '</span>' : '') + '</td><td>' + (r.ip ? '<span class="ql-chip-code">' + esc(r.ip) + '</span>' : '') + '</td><td class="small">' + (tcKind(r.ly_do) === 'may' ? mccLabelHtml(r.tb) : esc(r.tb)) + '</td><td class="small">' + esc(tcReasonText(r.ly_do)) + '</td></tr>';
        }).join('')
      : '<tr><td colspan="6" class="empty">' + (hasF ? 'Không có lượt nào khớp bộ lọc' : 'Chưa có lượt bị từ chối') + '</td></tr>';
    $('#tc-body').querySelectorAll('.tc-chk').forEach(function (el) {
      el.onchange = function () {
        var id = el.getAttribute('data-id');
        if (el.checked) selIds[id] = true; else delete selIds[id];
        updateBulkBar();
      };
    });
    updateBulkBar();
  }
  $('#tc-quick').querySelectorAll('[data-ql]').forEach(function (b) {
    b.onclick = function () {
      ft.loai = b.getAttribute('data-ql');
      $('#tc-quick').querySelectorAll('[data-ql]').forEach(function (x) { x.classList.toggle('on', x === b); });
      tcDraw();
    };
  });
  if ($('#tc-rematch')) $('#tc-rematch').onclick = function () {
    var b = this; b.disabled = true;
    api('/api/ql/mcc-khop-lai', {}).then(function (j) {
      b.disabled = false;
      var msg = j.khop
        ? ('Đã khớp ' + j.khop + ' lượt (thêm mới ' + (j.them || 0) + ' lượt công' + (j.trung ? ', bỏ qua trùng ' + j.trung : '') + '). Còn lại ' + (j.con_lai || 0) + ' lượt chưa khớp.')
        : ('Chưa khớp thêm lượt nào (còn ' + (j.con_lai || 0) + ' lượt chưa khớp Mã NV / MCC).');
      after(j, msg);
    }, function () { b.disabled = false; });
  };
  $('#tc-q').oninput = function () { ft.q = this.value; tcDraw(); };
  $('#tc-tb').onchange = function () { ft.tb = this.value; tcDraw(); };
  $('#tc-ngay').onchange = function () { ft.ngay = this.value; tcDraw(); };
  $('#tc-clr').onclick = function () {
    ft.q = ft.loai = ft.tb = ft.ngay = '';
    $('#tc-q').value = ''; $('#tc-ngay').value = '';
    $('#tc-quick').querySelectorAll('[data-ql]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-ql') === ''); });
    tcDraw();
  };
  $('#tc-all').onchange = function () {
    var on = this.checked;
    lastRows.forEach(function (r) { if (r.id) { if (on) selIds[String(r.id)] = true; else delete selIds[String(r.id)]; } });
    $('#tc-body').querySelectorAll('.tc-chk').forEach(function (el) { el.checked = on; });
    updateBulkBar();
  };
  $('#tc-bulk-clr').onclick = function () {
    selIds = {};
    $('#tc-body').querySelectorAll('.tc-chk').forEach(function (el) { el.checked = false; });
    updateBulkBar();
  };
  $('#tc-bulk-del').onclick = function () {
    var ids = Object.keys(selIds).filter(function (k) { return selIds[k]; }).map(Number);
    if (!ids.length) return;
    tcDel({ ids: ids }, ids.length + ' dòng nhật ký đã chọn');
  };
  $('#tc-auto').onchange = function () {
    var v = Number(this.value);
    api('/api/ql/cfg', { tu_choi_giu_ngay: v }).then(function (j) {
      after(j, v ? ('Đã đặt tự động xóa nhật ký cũ hơn ' + v + ' ngày.') : 'Đã tắt tự động xóa nhật ký cũ.');
    });
  };
  function tcDel(payload, label) {
    if (!confirm('Xác nhận xóa ' + label + '? Thao tác này không hoàn tác được.')) return;
    api('/api/ql/tu-choi-xoa', payload).then(function (j) {
      after(j, 'Đã xóa ' + (j.da_xoa || 0) + ' dòng nhật ký.');
    });
  }
  $('#tc-del-30').onclick = function () { tcDel({ cu_hon_ngay: 30 }, 'nhật ký cũ hơn 30 ngày'); };
  $('#tc-del-60').onclick = function () { tcDel({ cu_hon_ngay: 60 }, 'nhật ký cũ hơn 60 ngày'); };
  $('#tc-del-btn').onclick = function () {
    var tu = $('#tc-del-tu').value.trim(), den = $('#tc-del-den').value.trim(), loai = $('#tc-del-loai').value;
    if (!tu && !den) return say('Chọn Từ ngày hoặc Đến ngày.', 'err');
    tcDel({ tu: tu, den: den, loai: loai }, 'nhật ký trong khoảng ' + (tu ? vnD(tu) : 'đầu') + ' → ' + (den ? vnD(den) : 'hiện tại'));
  };
  tcDraw();
}
function tabCd() {
  var d0 = QL.d, c = d0.cfg, L = c.lark || {}, Z = c.zalo || {};
  var pbsSel = Array.isArray(L.pbs) ? L.pbs : ['Khối Marketing - Alpha', 'TMĐT Alpha'];
  var allPbs = (QL.d.pbs || []).slice();
  pbsSel.forEach(function (p) { if (p && allPbs.indexOf(p) < 0) allPbs.push(p); });
  var pbHtml = allPbs.length
    ? '<div class="row" style="flex-wrap:wrap;gap:8px;margin-top:6px">' + allPbs.map(function (p) {
        return '<label class="row small" style="gap:6px;background:var(--bg-surface-subtle);padding:5px 10px;border-radius:8px"><input type="checkbox" class="lk-pb" value="' + esc(p) + '"' + (pbsSel.indexOf(p) >= 0 ? ' checked' : '') + '> <span>' + esc(p) + '</span></label>';
      }).join('') + '</div>'
    : '<p class="hint">Chưa có danh sách phòng ban từ hồ sơ. Nhập tên phòng ban bên dưới (cách nhau bằng dấu phẩy).</p>';
  var colLeft =
    '<div class="card"><div class="row" style="justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px"><h3 style="font-size:16px;margin:0">Cách chấm công (Wi‑Fi · QR · Máy chấm công)</h3><span class="ql-chip ' + (d0.wifi ? 'ok' : 'no') + '" title="IP máy này (' + esc(d0.ip_loai) + '): ' + esc(d0.ip) + '"><span class="dot"></span>' + (d0.wifi ? 'Mạng văn phòng' : 'Ngoài mạng VP') + ' · ' + esc(d0.ip) + '</span></div>' +
      '<label class="lbl">Chế độ chấm công qua App nhân viên</label><select id="c-mode">' +
        '<option value="wifi_hoac_qr">Wi‑Fi văn phòng, quét QR, hoặc Máy chấm công (khuyến nghị)</option>' +
        '<option value="chi_wifi">Wi‑Fi văn phòng hoặc Máy chấm công (tắt quét QR)</option>' +
        '<option value="chi_qr">Quét QR hoặc Máy chấm công (tắt chấm Wi‑Fi)</option>' +
        '<option value="chi_may">Chỉ Máy chấm công vân tay / khuôn mặt (khóa chấm qua App)</option>' +
      '</select>' +
      '<p class="hint" style="margin-top:6px">Lượt chấm vân tay / khuôn mặt từ máy chấm công ZKTeco luôn được đồng bộ song song tự động (trừ khi tắt cầu nối).</p>' +
      '<label class="lbl">IP do Trạm QR báo còn hiệu lực (giờ)</label><input id="c-gio" type="tel" inputmode="numeric" value="' + esc(c.ip_gio) + '" style="max-width:120px">' +
      '<label class="row" style="margin-top:12px;gap:8px"><input type="checkbox" id="c-ip"' + (c.hien_ip === '1' ? ' checked' : '') + '> Hiện IP cho nhân viên (bật khi test)</label>' +
      '<label class="lbl">Tên đơn vị</label><input id="c-ten" type="text" value="' + esc(c.ten_cty) + '">' +
      '<div style="margin-top:12px"><button class="btn pri" id="c-go">Lưu cài đặt</button></div></div>' +
    '<div class="card"><h3 style="font-size:16px">Kết nối Phần mềm HRM &amp; Máy chấm công</h3>' +
      '<p class="muted small">Mã kết nối dùng cho <b>Trang Quản trị HRM</b> và công cụ <b>AlphaBooks-ZKTeco-Bridge</b> (đẩy dữ liệu vân tay/khuôn mặt từ máy chấm công LAN). ' + (c.ket_noi ? '<b>Đã có mã kết nối</b>' + (c.sync_at ? ' (tạo ' + fDate(+c.sync_at) + ')' : '') + '. Tạo mã mới thì mã cũ hết hiệu lực.' : 'Chưa có mã kết nối.') + '</p>' +
      '<button class="btn pri" id="c-key">' + (c.ket_noi ? 'Tạo mã kết nối mới' : 'Tạo mã kết nối') + '</button><div id="c-keyo"></div></div>' +
    '<div class="card"><h3 style="font-size:16px">Bảo mật</h3>' +
      '<label class="lbl">Đổi mật khẩu tài khoản quản trị hệ thống quantri (từ 8 ký tự, có chữ và số)</label><div class="row">' + pwField('<input id="c-pin" type="password" autocomplete="new-password">', 'max-width:220px') + '<button class="btn" id="c-pgo">Đổi mật khẩu</button></div>' +
      '<p class="hint">Đổi mã QR bí mật: mọi mã QR cũ (kể cả ảnh chụp) hết hiệu lực ngay.</p><button class="btn" id="c-qr">Đổi mã QR bí mật</button></div>' +
    '<div class="card"><h3 style="font-size:16px">Dữ liệu thử</h3><p class="muted small">Xóa toàn bộ lượt chấm và lượt bị từ chối (giữ nhân viên, IP, cài đặt). Dùng khi test xong muốn làm lại từ đầu.</p><div class="row"><input id="c-xoa" type="text" placeholder="Gõ XOA" style="max-width:140px"><button class="btn dan" id="c-xgo">Xóa dữ liệu chấm công</button></div></div>';
  var colRight =
    '<div class="card"><h3 style="font-size:16px">Bản tin chấm công Lark Bot (9h sáng)</h3>' +
      '<p class="muted small">Tự động tổng hợp tình hình chấm công theo lịch làm việc của công ty và gửi vào nhóm Lark qua Custom Bot Webhook.</p>' +
      '<label class="row" style="margin-top:8px;gap:8px"><input type="checkbox" id="lk-bat"' + (L.bat ? ' checked' : '') + '> <b>Bật gửi bản tin tự động mỗi ngày</b></label>' +
      '<label class="lbl">Webhook URL của Lark Custom Bot ' + (L.has_webhook ? '<span class="badge ok">Đã lưu</span>' : '<span class="badge">Chưa có</span>') + '</label>' +
      '<input id="lk-wh" type="text" autocomplete="off" placeholder="' + esc(L.has_webhook ? 'Đã lưu (' + L.webhook_mask + ') – chỉ dán lại nếu muốn đổi' : 'https://open.larksuite.com/open-apis/bot/v2/hook/...') + '">' +
      '<label class="lbl">Secret (Signature verification – tùy chọn) ' + (L.has_secret ? '<span class="badge ok">Đã bật</span>' : '') + '</label>' +
      '<div class="row" style="gap:10px">' + pwField('<input id="lk-sec" type="password" autocomplete="new-password" placeholder="' + (L.has_secret ? 'Đã lưu Secret – để trống nếu giữ nguyên' : 'Dán Secret nếu bạn bật Signature verification trên Lark') + '">', 'flex:1') +
      (L.has_secret ? '<label class="row small" style="gap:5px"><input type="checkbox" id="lk-xsec"> Xóa Secret</label>' : '') + '</div>' +
      '<div class="row" style="gap:14px;flex-wrap:wrap;margin-top:6px">' +
        '<div><label class="lbl">Giờ gửi (giờ VN)</label><input id="lk-gio" type="time" value="' + esc(L.gio || '09:00') + '" style="max-width:140px"></div>' +
        '<div><label class="lbl">Du di đi muộn (phút)</label><input id="lk-tol" type="number" min="0" max="120" value="' + esc(L.tol != null ? L.tol : 0) + '" style="max-width:120px"></div>' +
      '</div>' +
      '<label class="lbl">Phòng ban áp dụng</label>' + pbHtml +
      '<label class="lbl" style="margin-top:12px">Loại trừ khỏi bản tin <span class="muted small">(Quản lý / nhân sự đặc biệt)</span></label>' +
      '<input id="lk-ms" type="text" placeholder="Tìm nhanh theo tên hoặc mã NV..." style="max-width:280px;margin-bottom:6px">' +
      '<div id="lk-mien" class="row" style="flex-wrap:wrap;gap:8px;max-height:170px;overflow:auto;padding:8px;border:1px solid var(--border-subtle);border-radius:8px"></div>' +
      '<div class="row" style="flex-wrap:wrap;gap:12px;margin-top:12px">' +
        '<label class="row small" style="gap:6px"><input type="checkbox" id="lk-cp"' + (L.hien_co_phep !== false ? ' checked' : '') + '> Hiện đi muộn có phép</label>' +
        '<label class="row small" style="gap:6px"><input type="checkbox" id="lk-cc"' + (L.hien_chua_cham !== false ? ' checked' : '') + '> Hiện chưa chấm công</label>' +
        '<label class="row small" style="gap:6px"><input type="checkbox" id="lk-ng"' + (L.hien_nghi !== false ? ' checked' : '') + '> Hiện nghỉ có đơn</label>' +
        '<label class="row small" style="gap:6px"><input type="checkbox" id="lk-du"' + (L.gui_khi_du !== false ? ' checked' : '') + '> Gửi tin khen khi 100% đúng giờ</label>' +
        '<label class="row small" style="gap:6px"><input type="checkbox" id="lk-ch"' + (L.hien_chuoi !== false ? ' checked' : '') + '> Gắn tag chuỗi đi muộn</label>' +
      '</div>' +
      '<details style="margin-top:12px"><summary style="cursor:pointer;font-weight:600;font-size:14px">Tùy chỉnh nội dung bản tin (câu chào, câu "đóng họ"...)</summary>' +
        '<div style="margin-top:8px">' +
          '<label class="lbl">Tiêu đề bản tin <span class="muted small">(biến: {ngay})</span></label><input id="lk-td" type="text" value="' + esc(L.tieu_de || '') + '">' +
          '<label class="lbl">Kho câu chào đầu ngày <span class="muted small">(mỗi dòng 1 câu, bot chọn ngẫu nhiên)</span></label><textarea id="lk-chao" rows="3" style="width:100%">' + esc(L.cau_chao || '') + '</textarea>' +
          '<label class="lbl">Kho câu "đóng họ" đi muộn <span class="muted small">(mỗi dòng 1 câu; biến: {ten}, {pb}, {phut}, {gio})</span></label><textarea id="lk-muon" rows="4" style="width:100%">' + esc(L.cau_muon || '') + '</textarea>' +
          '<label class="lbl">Kho câu khen khi 100% đúng giờ</label><textarea id="lk-cdu" rows="2" style="width:100%">' + esc(L.cau_du || '') + '</textarea>' +
          '<label class="lbl">Câu nhắc nhở cuối bản tin</label><input id="lk-cuoi" type="text" value="' + esc(L.cau_cuoi || '') + '">' +
        '</div>' +
      '</details>' +
      '<div class="row" style="gap:10px;margin-top:14px;flex-wrap:wrap">' +
        '<button class="btn pri" id="lk-save">Lưu cấu hình Lark</button>' +
        '<button class="btn" id="lk-test">Gửi thử bản tin Lark ngay</button>' +
      '</div><div id="lk-out" class="small" style="margin-top:8px"></div></div>' +
    zlCardHtml();
  $('#body').innerHTML = (DEMO ? '<div class="msg inf" style="margin:0 0 12px">Bản thử dùng chung cho mọi người nên các nút ở trang này bị khóa (đổi chế độ, mã PIN, mã QR, mã kết nối, xóa dữ liệu). Khi triển khai riêng cho công ty thì dùng được đầy đủ.</div>' : '') +
    '<div class="ql-cd-grid"><div class="ql-cd-col">' + colLeft + '</div><div class="ql-cd-col">' + colRight + '</div></div>';
  $('#c-mode').value = c.che_do;
  var mienSel = {}; (Array.isArray(L.mien) ? L.mien : []).forEach(function (m) { mienSel[String(m).toUpperCase()] = true; });
  function renderMien() {
    var selPbs = {}; $('#body').querySelectorAll('.lk-pb:checked').forEach(function (el) { selPbs[el.value.trim().toLowerCase()] = true; });
    var hasPb = Object.keys(selPbs).length > 0, q = ($('#lk-ms').value || '').trim().toLowerCase();
    var list = (QL.d.nv || []).filter(function (x) {
      if (x.active === 0) return false;
      var ma = String(x.ma || '').toUpperCase();
      if (hasPb && !mienSel[ma] && !selPbs[String(x.pb || '').trim().toLowerCase()]) return false;
      if (q && String(x.ten || '').toLowerCase().indexOf(q) < 0 && ma.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var box = $('#lk-mien');
    if (!list.length) { box.innerHTML = '<span class="muted small">Không có nhân sự phù hợp.</span>'; return; }
    box.innerHTML = list.map(function (x) {
      var ma = String(x.ma || '').toUpperCase();
      return '<label class="row small" style="gap:5px;background:var(--bg-surface-subtle);padding:4px 8px;border-radius:6px"><input type="checkbox" class="lk-m" value="' + esc(ma) + '"' + (mienSel[ma] ? ' checked' : '') + '> <span>' + esc(x.ten) + '</span></label>';
    }).join('');
    box.querySelectorAll('.lk-m').forEach(function (el) { el.onchange = function () { if (el.checked) mienSel[el.value] = true; else delete mienSel[el.value]; }; });
  }
  renderMien();
  $('#lk-ms').oninput = renderMien;
  $('#body').querySelectorAll('.lk-pb').forEach(function (el) { el.onchange = renderMien; });
  $('#c-go').onclick = function () { api('/api/ql/cfg', { che_do: $('#c-mode').value, ip_gio: $('#c-gio').value, hien_ip: $('#c-ip').checked, ten_cty: $('#c-ten').value }).then(function (j) { after(j, 'Đã lưu cài đặt.'); }); };
  $('#lk-save').onclick = function () {
    var pbs = []; $('#body').querySelectorAll('.lk-pb:checked').forEach(function (el) { pbs.push(el.value); });
    var mien = Object.keys(mienSel);
    var b = {
      bat: $('#lk-bat').checked,
      webhook: $('#lk-wh').value.trim(),
      secret: $('#lk-sec').value.trim(),
      xoa_secret: !!($('#lk-xsec') && $('#lk-xsec').checked),
      gio: $('#lk-gio').value || '09:00',
      tol: +$('#lk-tol').value || 0,
      pbs: pbs,
      mien: mien,
      hien_co_phep: $('#lk-cp').checked,
      hien_chua_cham: $('#lk-cc').checked,
      hien_nghi: $('#lk-ng').checked,
      gui_khi_du: $('#lk-du').checked,
      hien_chuoi: $('#lk-ch').checked,
      tieu_de: $('#lk-td').value,
      cau_chao: $('#lk-chao').value,
      cau_muon: $('#lk-muon').value,
      cau_du: $('#lk-cdu').value,
      cau_cuoi: $('#lk-cuoi').value
    };
    api('/api/ql/lark-cfg', b).then(function (j) {
      if (!j.ok) return say(esc(j.loi), 'err');
      QL.d.cfg.lark = j.lark;
      say('Đã lưu cấu hình Lark Bot.', 'ok');
      tabCd();
    });
  };
  $('#lk-test').onclick = function () {
    var out = $('#lk-out'); out.textContent = 'Đang gửi bản tin thử lên Lark…';
    api('/api/ql/lark-test', {}).then(function (j) {
      if (!j.ok) { out.innerHTML = '<span style="color:#c62828">' + esc(j.loi || 'Gửi thất bại.') + '</span>'; return; }
      out.innerHTML = '<span style="color:#1b7f46">Đã gửi thử thành công lên nhóm Lark! (Có ca: ' + j.phai + ', Đi muộn: ' + j.muon + ', Chưa chấm: ' + j.chua + ', Nghỉ: ' + j.nghi + ')</span>';
    });
  };
  function zlCardHtml() {
    return '<div class="card"><h3 style="font-size:16px">Bản tin chấm công Zalo Bot (mỗi nhóm một cấu hình)</h3>' +
      '<p class="muted small">Một bot có thể ở nhiều nhóm. Mỗi nhóm bên dưới là <b>một cấu hình riêng</b>: <b>chat_id</b> quyết định tin gửi vào nhóm nào; giờ gửi, phòng ban, nhân sự loại trừ và nội dung đều tùy chỉnh riêng cho từng nhóm. Token bot đặt bằng secret <code>ZALO_BOT_TOKEN</code> ' + (Z.has_token ? '<span class="badge ok">Đã có</span>' : '<span class="badge">Chưa có</span>') + '.</p>' +
      '<div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn" id="zl-find">Tìm nhóm (sau khi @mention bot)</button><button class="btn" id="zl-new">+ Thêm nhóm thủ công</button></div>' +
      '<div id="zl-found" class="small" style="margin:6px 0"></div>' +
      '<div id="zl-groups"></div>' +
      '<div class="row" style="gap:10px;margin-top:14px;flex-wrap:wrap"><button class="btn pri" id="zl-save">Lưu cấu hình Zalo</button></div>' +
      '<div id="zl-out" class="small" style="margin-top:8px"></div></div>';
  }
  var ZG = JSON.parse(JSON.stringify(Z.groups || [])), zOpen = {};
  function zNew(id, ten) { var g = JSON.parse(JSON.stringify(Z.def || {})); g.id = id || ''; g.ten = ten || ''; g.bat = true; g.pbs = []; g.mien = []; return g; }
  function zMienHtml(i, q) {
    var g = ZG[i], sel = {}; (g.mien || []).forEach(function (m) { sel[String(m).toUpperCase()] = true; });
    var pbs = {}; (g.pbs || []).forEach(function (p) { pbs[String(p).trim().toLowerCase()] = true; });
    var hasPb = Object.keys(pbs).length > 0; q = (q || '').trim().toLowerCase();
    var list = (QL.d.nv || []).filter(function (x) {
      if (x.active === 0) return false;
      var ma = String(x.ma || '').toUpperCase();
      if (hasPb && !sel[ma] && !pbs[String(x.pb || '').trim().toLowerCase()]) return false;
      if (q && String(x.ten || '').toLowerCase().indexOf(q) < 0 && ma.toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    if (!list.length) return '<span class="muted small">Không có nhân sự phù hợp.</span>';
    return list.map(function (x) { var ma = String(x.ma || '').toUpperCase(); return '<label class="row small" style="gap:5px;background:var(--bg-surface-subtle);padding:4px 8px;border-radius:6px"><input type="checkbox" class="zg-m" value="' + esc(ma) + '"' + (sel[ma] ? ' checked' : '') + '> <span>' + esc(x.ten) + '</span></label>'; }).join('');
  }
  function zGroupHtml(g, i) {
    var all = (QL.d.pbs || []).slice(); (g.pbs || []).forEach(function (p) { if (p && all.indexOf(p) < 0) all.push(p); });
    var pbH = all.length ? '<div class="row" style="flex-wrap:wrap;gap:8px;margin-top:6px">' + all.map(function (p) { return '<label class="row small" style="gap:6px;background:var(--bg-surface-subtle);padding:5px 10px;border-radius:8px"><input type="checkbox" class="zg-pb" value="' + esc(p) + '"' + ((g.pbs || []).indexOf(p) >= 0 ? ' checked' : '') + '> <span>' + esc(p) + '</span></label>'; }).join('') + '</div><p class="hint">Không tick phòng ban nào = tất cả.</p>' : '';
    var ck = function (cls, on, txt) { return '<label class="row small" style="gap:6px"><input type="checkbox" class="' + cls + '"' + (on ? ' checked' : '') + '> ' + txt + '</label>'; };
    return '<details class="zg" data-i="' + i + '"' + (zOpen[g.id || ('n' + i)] ? ' open' : '') + ' style="border:1px solid var(--border-subtle);border-radius:10px;padding:10px 12px;margin-top:10px">' +
      '<summary style="cursor:pointer;font-weight:600">' + esc(g.ten || 'Nhóm chưa đặt tên') + ' <span class="muted small">· ' + esc(g.id || 'chưa có chat_id') + '</span> ' + (g.bat ? '<span class="badge ok">Bật · ' + esc(g.gio) + '</span>' : '<span class="badge">Tắt</span>') + '</summary>' +
      '<div class="row" style="gap:12px;flex-wrap:wrap;margin-top:8px">' +
        '<div style="flex:1;min-width:160px"><label class="lbl">Tên gợi nhớ</label><input class="zg-ten" type="text" value="' + esc(g.ten) + '"></div>' +
        '<div style="flex:1;min-width:200px"><label class="lbl">chat_id của nhóm</label><input class="zg-id" type="text" value="' + esc(g.id) + '"></div>' +
      '</div>' +
      ck('zg-bat', g.bat, '<b>Bật gửi tự động mỗi ngày cho nhóm này</b>') +
      '<div class="row" style="gap:14px;flex-wrap:wrap;margin-top:6px">' +
        '<div><label class="lbl">Giờ gửi (giờ VN)</label><input class="zg-gio" type="time" value="' + esc(g.gio) + '" style="max-width:140px"></div>' +
        '<div><label class="lbl">Du di đi muộn (phút)</label><input class="zg-tol" type="number" min="0" max="120" value="' + esc(g.tol) + '" style="max-width:120px"></div>' +
      '</div>' +
      '<label class="lbl">Phòng ban của nhóm này</label>' + pbH +
      '<label class="lbl" style="margin-top:12px">Loại trừ khỏi bản tin nhóm này</label>' +
      '<input class="zg-ms" type="text" placeholder="Tìm nhanh theo tên hoặc mã NV..." style="max-width:280px;margin-bottom:6px">' +
      '<div class="zg-mien row" style="flex-wrap:wrap;gap:8px;max-height:170px;overflow:auto;padding:8px;border:1px solid var(--border-subtle);border-radius:8px">' + zMienHtml(i, '') + '</div>' +
      '<div class="row" style="flex-wrap:wrap;gap:12px;margin-top:12px">' + ck('zg-cp', g.hien_co_phep, 'Hiện đi muộn có phép') + ck('zg-cc', g.hien_chua_cham, 'Hiện chưa chấm công') + ck('zg-ng', g.hien_nghi, 'Hiện nghỉ có đơn') + ck('zg-du', g.gui_khi_du, 'Gửi tin khen khi 100% đúng giờ') + ck('zg-ch', g.hien_chuoi, 'Gắn tag chuỗi đi muộn') + '</div>' +
      '<label class="lbl">Tiêu đề <span class="muted small">(biến: {ngay})</span></label><input class="zg-td" type="text" value="' + esc(g.tieu_de) + '">' +
      '<label class="lbl">Kho câu chào <span class="muted small">(mỗi dòng 1 câu, chọn ngẫu nhiên)</span></label><textarea class="zg-chao" rows="2" style="width:100%">' + esc(g.cau_chao) + '</textarea>' +
      '<label class="lbl">Kho câu đi muộn <span class="muted small">(biến: {ten}, {pb}, {phut}, {gio})</span></label><textarea class="zg-muon" rows="3" style="width:100%">' + esc(g.cau_muon) + '</textarea>' +
      '<label class="lbl">Kho câu khen khi 100% đúng giờ</label><textarea class="zg-cdu" rows="2" style="width:100%">' + esc(g.cau_du) + '</textarea>' +
      '<label class="lbl">Câu nhắc nhở cuối bản tin</label><input class="zg-cuoi" type="text" value="' + esc(g.cau_cuoi) + '">' +
      '<label class="lbl" style="margin-top:14px">🤖 Trợ lý hỏi đáp <span class="muted small">(thành viên @mention bot trong nhóm này để hỏi; dữ liệu giới hạn theo phòng ban/nhân sự loại trừ đã chọn ở trên)</span></label>' +
      ck('zg-aibat', g.ai_bat, '<b>Bật trả lời câu hỏi trong nhóm này</b>') +
      '<div class="row" style="flex-wrap:wrap;gap:10px;margin-top:4px">' + (Z.tools || []).map(function (t) { return '<label class="row small" style="gap:6px"><input type="checkbox" class="zg-aiq" value="' + esc(t[0]) + '"' + ((g.ai_quyen || []).indexOf(t[0]) >= 0 ? ' checked' : '') + '> ' + esc(t[1]) + '</label>'; }).join('') + '</div>' +
      '<div class="row" style="gap:10px;margin-top:12px;flex-wrap:wrap"><button class="btn zg-test">Gửi thử nhóm này</button><button class="btn dan zg-del">Xóa nhóm</button></div>' +
      '<div class="zg-out small" style="margin-top:6px"></div></details>';
  }
  function zCollect() {
    $('#body').querySelectorAll('.zg').forEach(function (el) {
      var g = ZG[+el.dataset.i]; if (!g) return; var q = function (s) { return el.querySelector(s); };
      g.ten = q('.zg-ten').value.trim(); g.id = q('.zg-id').value.trim(); g.bat = q('.zg-bat').checked;
      g.gio = q('.zg-gio').value || '09:00'; g.tol = +q('.zg-tol').value || 0;
      g.pbs = []; el.querySelectorAll('.zg-pb:checked').forEach(function (c) { g.pbs.push(c.value); });
      g.hien_co_phep = q('.zg-cp').checked; g.hien_chua_cham = q('.zg-cc').checked; g.hien_nghi = q('.zg-ng').checked; g.gui_khi_du = q('.zg-du').checked; g.hien_chuoi = q('.zg-ch').checked;
      g.tieu_de = q('.zg-td').value; g.cau_chao = q('.zg-chao').value; g.cau_muon = q('.zg-muon').value; g.cau_du = q('.zg-cdu').value; g.cau_cuoi = q('.zg-cuoi').value;
      g.ai_bat = q('.zg-aibat').checked; g.ai_quyen = []; el.querySelectorAll('.zg-aiq:checked').forEach(function (c) { g.ai_quyen.push(c.value); });
      zOpen[g.id || ('n' + el.dataset.i)] = el.open;
    });
  }
  function zRender() {
    var box = $('#zl-groups');
    box.innerHTML = ZG.length ? ZG.map(zGroupHtml).join('') : '<p class="hint">Chưa có nhóm nào. Bấm "Tìm nhóm" hoặc "+ Thêm nhóm thủ công".</p>';
    box.querySelectorAll('.zg').forEach(function (el) {
      var i = +el.dataset.i, g = ZG[i];
      var refill = function () { var o = el.querySelector('.zg-mien'); o.innerHTML = zMienHtml(i, el.querySelector('.zg-ms').value); bindM(); };
      var bindM = function () { el.querySelectorAll('.zg-m').forEach(function (c) { c.onchange = function () { var s = {}; (g.mien || []).forEach(function (m) { s[m] = 1; }); if (c.checked) s[c.value] = 1; else delete s[c.value]; g.mien = Object.keys(s); }; }); };
      bindM();
      el.querySelector('.zg-ms').oninput = refill;
      el.querySelectorAll('.zg-pb').forEach(function (c) { c.onchange = function () { zCollect(); var P = {}; (g.pbs || []).forEach(function (p) { P[String(p).trim().toLowerCase()] = 1; }); if (Object.keys(P).length) { var pbOf = {}; (QL.d.nv || []).forEach(function (x) { pbOf[String(x.ma || '').toUpperCase()] = String(x.pb || '').trim().toLowerCase(); }); g.mien = (g.mien || []).filter(function (m) { return P[pbOf[m]]; }); } refill(); }; });
      el.querySelector('.zg-del').onclick = function (ev) { ev.preventDefault(); if (!confirmBox('Xóa cấu hình nhóm "' + (g.ten || g.id) + '"? (Bấm Lưu sau đó để áp dụng)')) return; zCollect(); ZG.splice(i, 1); zRender(); };
      el.querySelector('.zg-test').onclick = function (ev) {
        ev.preventDefault(); zCollect();
        var out = el.querySelector('.zg-out'); if (!g.id) { out.innerHTML = '<span style="color:#c62828">Nhóm chưa có chat_id.</span>'; return; }
        out.textContent = 'Đang gửi thử vào nhóm "' + (g.ten || g.id) + '"…';
        api('/api/ql/zalo-test', { group: g }).then(function (j) {
          out.innerHTML = j.ok ? '<span style="color:#1b7f46">Đã gửi thử vào nhóm này! (Có ca: ' + j.phai + ', Đi muộn: ' + j.muon + ', Chưa chấm: ' + j.chua + ', Nghỉ: ' + j.nghi + ')</span>' : '<span style="color:#c62828">' + esc(j.loi || 'Gửi thất bại.') + '</span>';
        });
      };
    });
  }
  zRender();
  $('#zl-new').onclick = function () { zCollect(); ZG.push(zNew('', '')); zOpen['n' + (ZG.length - 1)] = true; zRender(); };
  $('#zl-find').onclick = function () {
    var box = $('#zl-found'); box.textContent = 'Đang tìm nhóm…';
    api('/api/ql/zalo-chats', {}).then(function (j) {
      if (!j.ok) { box.innerHTML = '<span style="color:#c62828">' + esc(j.loi || 'Lỗi') + '</span>'; return; }
      if (j.moi_ket_noi) { box.innerHTML = '<span style="color:#1b7f46">Đã bật kết nối nhận sự kiện từ Zalo. Giờ hãy <b>@mention bot trong từng nhóm</b> (gõ @ + tên bot + một câu bất kỳ), rồi bấm "Tìm nhóm" lại.</span>'; return; }
      if (!j.chats.length) { box.textContent = 'Chưa thấy nhóm nào. Hãy @mention bot trong nhóm (hoặc reply tin của bot) rồi bấm lại.'; return; }
      box.innerHTML = 'Bấm để thêm nhóm: ' + j.chats.map(function (x) { return '<button class="btn zl-add" data-id="' + esc(x.id) + '" data-ten="' + esc(x.ten || x.nguoi && ('Nhóm của ' + x.nguoi) || '') + '">' + esc((x.ten || x.nguoi || 'Nhóm') + ' · ' + (x.loai || '') + ' · ' + x.id) + '</button>'; }).join(' ');
      box.querySelectorAll('.zl-add').forEach(function (b) { b.onclick = function () { zCollect(); if (!ZG.some(function (g) { return g.id === b.dataset.id; })) { ZG.push(zNew(b.dataset.id, b.dataset.ten)); zOpen[b.dataset.id] = true; } zRender(); }; });
    });
  };
  $('#zl-save').onclick = function () {
    zCollect();
    api('/api/ql/zalo-cfg', { groups: ZG }).then(function (j) {
      if (!j.ok) return say(esc(j.loi), 'err');
      QL.d.cfg.zalo = j.zalo; Z = j.zalo; ZG = JSON.parse(JSON.stringify(j.zalo.groups || [])); zRender(); say('Đã lưu cấu hình Zalo Bot.', 'ok');
    });
  };
  $('#c-pgo').onclick = function () { api('/api/ql/cfg', { pin_moi: $('#c-pin').value }).then(function (j) { if (j.ok) qlLogin(); else say(esc(j.loi), 'err'); }); };
  $('#c-key').onclick = function () { if (QL.d.cfg.ket_noi && !confirmBox('Tạo mã mới thì Phần mềm nhân sự và Cầu nối Máy chấm công đang kết nối phải nhập lại mã. Tiếp tục?')) return; api('/api/ql/cfg', { tao_ma_ket_noi: true }).then(function (j) { if (!j.ok) return say(esc(j.loi), 'err'); $('#c-keyo').innerHTML = '<p class="small" style="margin-top:12px">Dán 2 thông tin sau vào <b>Phần mềm quản lý nhân sự</b> hoặc file <code>config.json</code> của <b>AlphaBooks-ZKTeco-Bridge</b>. <b>Mã chỉ hiện một lần</b> – chép ngay.</p><div class="small muted">Địa chỉ máy chủ</div><div class="keybox">' + esc(location.origin) + '</div><div class="small muted">Mã kết nối</div><div class="keybox">' + esc(j.ma_ket_noi) + '</div>'; QL.d.cfg.ket_noi = true; }); };
  $('#c-qr').onclick = function () { api('/api/ql/cfg', { doi_qr: true }).then(function (j) { after(j, 'Đã đổi mã QR bí mật.'); }); };
  $('#c-xgo').onclick = function () { api('/api/ql/xoa-du-lieu', { xac_nhan: $('#c-xoa').value.trim() }).then(function (j) { after(j, 'Đã xóa dữ liệu chấm công.'); }); };
}

/* ================= KHỞI ĐỘNG ================= */
if (ROUTE === 'tram') {
  api('/api/trang-thai').then(function (st) { if (st.ok && !st.setup) { location.href = '/quan-ly'; return; } tramBoot(); });
} else if (ROUTE === 'ql') qlLoad();
else boot();
