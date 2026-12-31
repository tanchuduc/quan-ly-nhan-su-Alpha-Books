/* Resend multi-sender mail routing, email admin API, and delivery log sync. */
import { json, bad, randHex, regDomain, setCfg } from './helpers.js';

export function parseMailSenders(c) {
  let list = [];
  try { const arr = JSON.parse(String(c.mail_senders || '[]')); if (Array.isArray(arr)) list = arr.filter(x => x && x.from); } catch (e) { list = []; }
  if (!list.length && c.mail_from) {
    list = [{ id: 'default', label: 'Email mặc định', from: String(c.mail_from), name: String(c.mail_name || ''), reply: String(c.mail_reply || ''), isDefault: true }];
  }
  return list.map((x, idx) => ({
    id: String(x.id || ('snd_' + (idx + 1))).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || ('snd_' + (idx + 1)),
    label: String(x.label || '').replace(/[\r\n<>"]/g, '').trim().slice(0, 60) || ('Email ' + (idx + 1)),
    from: String(x.from || '').trim().toLowerCase(),
    name: String(x.name || '').replace(/[<>"\r\n]/g, '').trim().slice(0, 80),
    reply: String(x.reply || '').trim().toLowerCase(),
    isDefault: !!x.isDefault
  }));
}
export function parseMailFlows(c) {
  let f = {};
  try { const obj = JSON.parse(String(c.mail_flows || '{}')); if (obj && typeof obj === 'object' && !Array.isArray(obj)) f = obj; } catch (e) { f = {}; }
  return { pin: String(f.pin || ''), quantri: String(f.quantri || ''), tuyendung: String(f.tuyendung || ''), thuviec: String(f.thuviec || ''), khac: String(f.khac || '') };
}
export function resolveMailSender(c, loai, senderId) {
  const senders = parseMailSenders(c);
  if (!senders.length) return null;
  const flows = parseMailFlows(c);
  if (senderId) { const byArg = senders.find(s => s.id === senderId); if (byArg) return byArg; }
  const flowSid = flows[loai] || (loai === 'quantri' ? flows.pin : '');
  if (flowSid) { const byFlow = senders.find(s => s.id === flowSid); if (byFlow) return byFlow; }
  return senders.find(s => s.isDefault) || senders[0];
}

export async function handleMailAdmin({ r, req, url, db, cfg, body, now, U, QS }) {
    // 17/11/2026 đợt 2 (anh duyệt): GỬI EMAIL TỰ ĐỘNG QUA RESEND – khóa API lưu trong cfg (chỉ Quản trị hệ thống thiết lập, trả về dạng che), gửi từ máy chủ, không lộ khóa ra trình duyệt
    if (r === 'email-cfg') {
      // 17/11: email gửi đi phải thuộc tên miền của đơn vị. Tự nhận từ địa chỉ máy chủ; chạy trên workers.dev thì quản trị nhập tay (mail_domain)
      const autoDom = regDomain(new URL(req.url).hostname), dom = autoDom || String(cfg.mail_domain || '');
      if (req.method === 'POST') {
        if (!U.sys) return bad('Chỉ tài khoản Quản trị hệ thống được thiết lập gửi email.', 403);
        if (body.xoa) { await setCfg(db, { mail_key: '', mail_from: '', mail_name: '', mail_reply: '', mail_senders: '', mail_flows: '' }); return json({ ok: true }); }
        const o = {}, k = String(body.key || '').trim();
        if (k) { if (!/^re_[A-Za-z0-9_]{8,}$/.test(k)) return bad('Khóa API Resend chưa đúng – khóa bắt đầu bằng re_ (tạo ở resend.com → API Keys).'); o.mail_key = k; }
        if (!k && !cfg.mail_key) return bad('Chưa nhập khóa API Resend.');
        let d = autoDom; if (!d) { d = String(body.domain || cfg.mail_domain || '').trim().toLowerCase().replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/.*$/, ''); if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(d) || /(^|\.)(workers|pages)\.dev$/.test(d)) return bad('Nhập tên miền riêng của đơn vị (VD: tencongty.vn).'); o.mail_domain = d; }
        const emailRe = /^[^\s@<>"]+@[^\s@<>"]+\.[a-z]{2,}$/i;
        let rawSenders = Array.isArray(body.senders) ? body.senders : null;
        if (!rawSenders && body.from) {
          rawSenders = [{ id: 'default', label: 'Email mặc định', from: body.from, name: body.name || '', reply: body.reply || '', isDefault: true }];
        }
        if (!rawSenders || !rawSenders.length) return bad('Cần ít nhất 1 địa chỉ email gửi đi.');
        const senders = [], usedIds = new Set();
        for (let i = 0; i < rawSenders.length; i++) {
          const it = rawSenders[i] || {};
          const from = String(it.from || '').trim().toLowerCase();
          if (!emailRe.test(from)) return bad('Email gửi đi chưa đúng (dòng ' + (i + 1) + ', VD: tuyendung@tencongty.vn).');
          const rep = String(it.reply || '').trim().toLowerCase();
          if (rep && !emailRe.test(rep)) return bad('Email nhận phản hồi chưa đúng (' + from + ').');
          const fd = from.split('@')[1];
          if (fd !== d && !fd.endsWith('.' + d)) return bad('Email gửi đi phải thuộc tên miền của đơn vị (@' + d + '). Email ' + from + ' không thuộc tên miền này.');
          let sid = String(it.id || ('snd_' + (i + 1))).replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 40) || ('snd_' + (i + 1));
          while (usedIds.has(sid)) sid = sid.slice(0, 34) + '_' + (i + 1);
          usedIds.add(sid);
          senders.push({
            id: sid,
            label: String(it.label || '').replace(/[\r\n<>"]/g, '').trim().slice(0, 60) || ('Email ' + (i + 1)),
            from,
            name: String(it.name || '').replace(/[<>"\r\n]/g, '').trim().slice(0, 80),
            reply: rep,
            isDefault: !!it.isDefault
          });
        }
        if (!senders.some(s => s.isDefault)) senders[0].isDefault = true;
        else { let seenDef = false; senders.forEach(s => { if (s.isDefault) { if (seenDef) s.isDefault = false; else seenDef = true; } }); }
        const defSender = senders.find(s => s.isDefault) || senders[0];
        const rawFlows = (body.flows && typeof body.flows === 'object') ? body.flows : parseMailFlows(cfg);
        const flows = {};
        for (const fk of ['pin', 'quantri', 'tuyendung', 'thuviec', 'khac']) {
          const fv = String(rawFlows[fk] || '');
          flows[fk] = usedIds.has(fv) ? fv : '';
        }
        o.mail_from = defSender.from; o.mail_name = defSender.name; o.mail_reply = defSender.reply;
        o.mail_senders = JSON.stringify(senders);
        o.mail_flows = JSON.stringify(flows);
        await setCfg(db, o); return json({ ok: true, senders, flows });
      }
      const senders = parseMailSenders(cfg), flows = parseMailFlows(cfg);
      const defSender = senders.find(s => s.isDefault) || senders[0] || {};
      return json({
        ok: true,
        on: !!(cfg.mail_key && senders.length),
        key: cfg.mail_key ? 're_…' + String(cfg.mail_key).slice(-4) : '',
        from: defSender.from || cfg.mail_from || '',
        name: defSender.name || cfg.mail_name || '',
        reply: defSender.reply || cfg.mail_reply || '',
        senders,
        flows,
        dom: dom,
        autoDom: !!autoDom,
        admin: !!U.sys
      });
    }
    const mailCleanStr = (v, n) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, n || 200);
    const mailTypeNorm = v => ['pin', 'quantri', 'thuviec', 'tuyendung', 'test', 'khac'].includes(String(v || '')) ? String(v) : 'khac';
    async function recordMailLog(opts) {
      const loai = mailTypeNorm(opts.loai);
      const batchId = mailCleanStr(opts.batchId, 64) || ('mb_' + now + '_' + randHex(4));
      const cty = mailCleanStr(opts.cty, 120);
      const tieuDe = mailCleanStr(opts.batchTitle || opts.subject, 250);
      const st = opts.status === 'ok' ? 'ok' : (opts.status === 'skip' ? 'skip' : 'err');
      try {
        await db.prepare('INSERT OR IGNORE INTO mail_batch (id, tao, nguoi_ma, nguoi_ten, loai, tieu_de, cty, tong, ok_n, err_n, skip_n) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0)')
          .bind(batchId, now, U.ma || '', U.ten || '', loai, tieuDe, cty, Math.max(1, Number(opts.tong || 1))).run();
        await db.prepare('INSERT INTO mail_log (batch_id, tao, nguoi_ma, nguoi_ten, loai, cty, emp_id, emp_name, to_email, subject, has_attach, status, error_msg, resend_id, from_email) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
          .bind(batchId, now, U.ma || '', U.ten || '', loai, cty, mailCleanStr(opts.empId, 60), mailCleanStr(opts.empName, 120), mailCleanStr(opts.to, 200), mailCleanStr(opts.subject, 250), Number(opts.hasAttach || 0), st, mailCleanStr(opts.error, 400), mailCleanStr(opts.resendId, 120), mailCleanStr(opts.fromEmail, 160)).run();
        const col = st === 'ok' ? 'ok_n' : (st === 'skip' ? 'skip_n' : 'err_n');
        await db.prepare(`UPDATE mail_batch SET ${col} = ${col} + 1 WHERE id = ?`).bind(batchId).run();
      } catch (e) { /* không làm hỏng luồng gửi thư nếu ghi log lỗi */ }
      return batchId;
    }
    if (r === 'email-batch' && req.method === 'POST') {
      const batchId = mailCleanStr(body.batchId, 64) || ('mb_' + now + '_' + randHex(4));
      const loai = mailTypeNorm(body.loai);
      const tieuDe = mailCleanStr(body.tieuDe, 250) || 'Gửi email';
      const cty = mailCleanStr(body.cty, 120);
      const skips = Array.isArray(body.skips) ? body.skips.slice(0, 500) : [];
      const tong = Math.max(skips.length, Number(body.tong || 0));
      await db.prepare('INSERT OR IGNORE INTO mail_batch (id, tao, nguoi_ma, nguoi_ten, loai, tieu_de, cty, tong, ok_n, err_n, skip_n) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0)')
        .bind(batchId, now, U.ma || '', U.ten || '', loai, tieuDe, cty, tong).run();
      for (const s of skips) {
        if (!s) continue;
        await db.prepare('INSERT INTO mail_log (batch_id, tao, nguoi_ma, nguoi_ten, loai, cty, emp_id, emp_name, to_email, subject, has_attach, status, error_msg, resend_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)')
          .bind(batchId, now, U.ma || '', U.ten || '', loai, cty, mailCleanStr(s.empId, 60), mailCleanStr(s.empName, 120), '', tieuDe, 'skip', mailCleanStr(s.reason || 'Chưa có email trong hồ sơ', 250), '').run();
      }
      if (skips.length) await db.prepare('UPDATE mail_batch SET skip_n = skip_n + ? WHERE id = ?').bind(skips.length, batchId).run();
      return json({ ok: true, batchId });
    }
    if (r === 'email-gui' && req.method === 'POST') {
      const loai = mailTypeNorm(body.loai);
      const sender = resolveMailSender(cfg, loai, String(body.senderId || ''));
      if (!cfg.mail_key || !sender || !sender.from) return bad('Chưa thiết lập gửi email tự động. Vào Cài đặt hệ thống → Quản lý Email để thiết lập.');
      const to = String(body.to || '').trim(); if (!/^[^\s@<>,;"]+@[^\s@<>,;"]+\.[a-z]{2,}$/i.test(to)) return bad('Email người nhận chưa đúng.');
      const subject = String(body.subject || '').replace(/[\r\n]+/g, ' ').trim().slice(0, 250), text = String(body.text || '').slice(0, 50000);
      if (!subject || !text.trim()) return bad('Thiếu tiêu đề hoặc nội dung thư.');
      const h = v => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      const msg = { from: sender.name ? sender.name + ' <' + sender.from + '>' : sender.from, to: [to], subject, text, html: '<div style="font-family:Arial,Helvetica,sans-serif;font-size:14px;line-height:1.6;color:#1f2a1c;white-space:pre-wrap">' + h(text) + '</div>' };
      if (sender.reply) msg.reply_to = sender.reply;
      // 1.0.10: tệp đính kèm (phiếu đánh giá thử việc…) – tối đa 3 tệp, tổng ~3 MB
      let attachCount = 0;
      if (Array.isArray(body.files) && body.files.length) { const fs2 = body.files.slice(0, 3).filter(f => f && f.name && typeof f.data === 'string' && /^[A-Za-z0-9+/=]+$/.test(f.data)); if (fs2.reduce((t, f) => t + f.data.length, 0) > 4200000) return bad('Tệp đính kèm quá lớn (tối đa khoảng 3 MB).'); if (fs2.length) { msg.attachments = fs2.map(f => ({ filename: String(f.name).replace(/[\\/:*?"<>|\r\n]+/g, '_').slice(0, 120), content: f.data })); attachCount = fs2.length; } }
      const logMeta = { batchId: body.batchId, batchTitle: body.batchTitle, loai, cty: body.cty, empId: body.empId, empName: body.empName, to, subject, hasAttach: attachCount, fromEmail: sender.from };
      let rs, j = {};
      try { rs = await fetch('https://api.resend.com/emails', { method: 'POST', headers: { authorization: 'Bearer ' + cfg.mail_key, 'content-type': 'application/json' }, body: JSON.stringify(msg) }); j = await rs.json().catch(() => ({})); }
      catch (e) {
        const errTxt = 'Không kết nối được Resend. Thử lại sau ít phút.';
        await recordMailLog({ ...logMeta, status: 'err', error: errTxt });
        return bad(errTxt, 502);
      }
      if (!rs.ok) {
        const errTxt = 'Resend chưa gửi được: ' + String(j.message || j.name || ('mã ' + rs.status)).slice(0, 300);
        await recordMailLog({ ...logMeta, status: 'err', error: errTxt });
        return bad(errTxt, 502);
      }
      const batchId = await recordMailLog({ ...logMeta, status: 'ok', resendId: j.id || '' });
      return json({ ok: true, id: j.id || '', batchId });
    }
    if (r === 'email-log' && req.method === 'GET') {
      if (QS.none) return bad('Tài khoản chưa được gán vai trò.', 403);
      const mode = String(url.searchParams.get('mode') || 'batches');
      const batchId = mailCleanStr(url.searchParams.get('batchId'), 64);
      const loai = mailCleanStr(url.searchParams.get('loai'), 30);
      const st = mailCleanStr(url.searchParams.get('status'), 30);
      const q = mailCleanStr(url.searchParams.get('q'), 100).toLowerCase();
      const scopeWhere = QS.sys ? '1=1' : 'nguoi_ma = ?';
      const scopeBind = QS.sys ? [] : [U.ma || ''];
      const stRow = await db.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN status IN ('ok','delivered') THEN 1 ELSE 0 END) AS ok_n, SUM(CASE WHEN status IN ('err','bounced','complained') THEN 1 ELSE 0 END) AS err_n, SUM(CASE WHEN status = 'skip' THEN 1 ELSE 0 END) AS skip_n FROM mail_log WHERE ${scopeWhere}`).bind(...scopeBind).first();
      const stats = { total: Number(stRow && stRow.total || 0), ok: Number(stRow && stRow.ok_n || 0), err: Number(stRow && stRow.err_n || 0), skip: Number(stRow && stRow.skip_n || 0) };
      if (mode === 'batches' && !batchId) {
        const conds = [scopeWhere], binds = [...scopeBind];
        if (loai) { conds.push('loai = ?'); binds.push(loai); }
        if (st === 'ok') conds.push('ok_n > 0 AND err_n = 0');
        else if (st === 'err') conds.push('err_n > 0');
        else if (st === 'skip') conds.push('skip_n > 0');
        if (q) { conds.push('(LOWER(COALESCE(tieu_de,"")) LIKE ? OR LOWER(COALESCE(nguoi_ten,"")) LIKE ? OR LOWER(COALESCE(cty,"")) LIKE ?)'); const lk = '%' + q + '%'; binds.push(lk, lk, lk); }
        const list = (await db.prepare(`SELECT id, tao, nguoi_ma, nguoi_ten, loai, tieu_de, cty, tong, ok_n, err_n, skip_n FROM mail_batch WHERE ${conds.join(' AND ')} ORDER BY tao DESC LIMIT 150`).bind(...binds).all()).results;
        return json({ ok: true, mode: 'batches', stats, list });
      }
      const conds = [scopeWhere], binds = [...scopeBind];
      if (batchId) { conds.push('batch_id = ?'); binds.push(batchId); }
      if (loai) { conds.push('loai = ?'); binds.push(loai); }
      if (st === 'ok') conds.push("status IN ('ok','delivered')");
      else if (st === 'err') conds.push("status IN ('err','bounced','complained','delayed')");
      else if (st) { conds.push('status = ?'); binds.push(st); }
      if (q) { conds.push('(LOWER(COALESCE(emp_id,"")) LIKE ? OR LOWER(COALESCE(emp_name,"")) LIKE ? OR LOWER(COALESCE(to_email,"")) LIKE ? OR LOWER(COALESCE(subject,"")) LIKE ?)'); const lk = '%' + q + '%'; binds.push(lk, lk, lk, lk); }
      const list = (await db.prepare(`SELECT id, batch_id, tao, nguoi_ma, nguoi_ten, loai, cty, emp_id, emp_name, to_email, subject, has_attach, status, error_msg, resend_id, delivery_at, from_email FROM mail_log WHERE ${conds.join(' AND ')} ORDER BY id DESC LIMIT 300`).bind(...binds).all()).results;
      return json({ ok: true, mode: 'items', stats, list });
    }
    if (r === 'email-sync' && req.method === 'POST') {
      if (QS.none) return bad('Tài khoản chưa được gán vai trò.', 403);
      if (!cfg.mail_key) return bad('Chưa có khóa API Resend.');
      const ids = Array.isArray(body.ids) ? body.ids.map(x => Number(x)).filter(x => Number.isInteger(x) && x > 0).slice(0, 20) : [];
      if (!ids.length) return json({ ok: true, updated: 0 });
      const ph = ids.map(() => '?').join(',');
      const rows = (await db.prepare(`SELECT id, resend_id, status, nguoi_ma FROM mail_log WHERE id IN (${ph}) AND resend_id <> ''`).bind(...ids).all()).results
        .filter(row => QS.sys || row.nguoi_ma === (U.ma || ''));
      let updated = 0;
      const mapEv = { delivered: 'delivered', bounced: 'bounced', delivery_delayed: 'delayed', complained: 'complained' };
      for (const row of rows) {
        try {
          const rs = await fetch('https://api.resend.com/emails/' + encodeURIComponent(row.resend_id), { headers: { authorization: 'Bearer ' + cfg.mail_key } });
          if (!rs.ok) continue;
          const j = await rs.json().catch(() => ({}));
          const ev = String(j.last_event || '').toLowerCase();
          const nextSt = mapEv[ev] || (ev === 'sent' ? 'ok' : row.status);
          const errMsg = nextSt === 'bounced' ? ('Email bị trả lại (bounced)' + (j.bounce_type ? ': ' + j.bounce_type : '')) : (nextSt === 'complained' ? 'Người nhận đánh dấu spam' : '');
          if (nextSt !== row.status || !row.delivery_at) {
            await db.prepare('UPDATE mail_log SET status = ?, delivery_at = ?, error_msg = CASE WHEN ? <> "" THEN ? ELSE error_msg END WHERE id = ?')
              .bind(nextSt, now, errMsg, errMsg, row.id).run();
            updated++;
          }
        } catch (e) { /* bỏ qua lỗi mạng từng dòng */ }
      }
      return json({ ok: true, updated });
    }
    if (r === 'email-pull' && req.method === 'POST') {
      if (!QS.sys) return bad('Chỉ Quản trị hệ thống mới có quyền kéo lịch sử từ Resend.', 403);
      if (!cfg.mail_key) return bad('Chưa có khóa API Resend.');
      let rs, j = {};
      try {
        rs = await fetch('https://api.resend.com/emails?limit=100', { headers: { authorization: 'Bearer ' + cfg.mail_key } });
        j = await rs.json().catch(() => ({}));
      } catch (e) {
        return bad('Không kết nối được Resend.', 502);
      }
      if (!rs.ok) return bad('Resend không cho phép đọc danh sách (' + (j.message || ('mã ' + rs.status)) + '). Nếu khóa API đang ở quyền Sending-only thì chỉ theo dõi được các thư gửi từ sau khi cập nhật.', 502);
      const list = Array.isArray(j.data) ? j.data : [];
      if (!list.length) return json({ ok: true, added: 0, total: 0 });
      const existing = new Set((await db.prepare("SELECT resend_id FROM mail_log WHERE resend_id <> ''").all()).results.map(x => x.resend_id));
      const mapEv = { delivered: 'delivered', bounced: 'bounced', delivery_delayed: 'delayed', complained: 'complained' };
      const guessLoai = sub => {
        const s = String(sub || '').toLowerCase();
        if (s.includes('mã pin') || s.includes('ma pin') || s.includes('đăng nhập app')) return 'pin';
        if (s.includes('thử việc')) return 'thuviec';
        if (s.includes('thư thử')) return 'test';
        if (s.includes('phỏng vấn') || s.includes('nhận việc') || s.includes('ứng tuyển')) return 'tuyendung';
        return 'khac';
      };
      const newItems = list.filter(x => x && x.id && !existing.has(x.id));
      if (!newItems.length) return json({ ok: true, added: 0, total: list.length });
      const batchId = 'pull_' + now + '_' + randHex(3);
      let okN = 0, errN = 0;
      for (const item of newItems) {
        const ev = String(item.last_event || '').toLowerCase();
        const st = mapEv[ev] || 'ok';
        if (st === 'bounced' || st === 'complained') errN++; else okN++;
        const to = Array.isArray(item.to) ? item.to.join(', ') : String(item.to || '');
        const ts = item.created_at ? (Date.parse(item.created_at) || now) : now;
        const loai = guessLoai(item.subject);
        await db.prepare('INSERT INTO mail_log (batch_id, tao, nguoi_ma, nguoi_ten, loai, cty, emp_id, emp_name, to_email, subject, has_attach, status, error_msg, resend_id, delivery_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?)')
          .bind(batchId, ts, U.ma || '', 'Đồng bộ từ Resend', loai, '', '', '', mailCleanStr(to, 200), mailCleanStr(item.subject, 250), st, st === 'bounced' ? 'Email bị trả lại (bounced)' : '', mailCleanStr(item.id, 120), now).run();
      }
      await db.prepare('INSERT INTO mail_batch (id, tao, nguoi_ma, nguoi_ten, loai, tieu_de, cty, tong, ok_n, err_n, skip_n) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)')
        .bind(batchId, now, U.ma || '', U.ten || 'Hệ thống', 'khac', 'Đồng bộ lịch sử cũ từ Resend (' + newItems.length + ' thư)', '', newItems.length, okN, errN).run();
      return json({ ok: true, added: newItems.length, total: list.length });
    }
  return null;
}
