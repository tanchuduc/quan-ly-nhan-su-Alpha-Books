// Alpha Books HRM — Admin Settings Card for Employee App Seasonal Themes
(function () {
  let currentRevision = null;
  let presetsMeta = [
    { id: 'default', label: 'Mặc định Alpha Books' },
    { id: 'xmas-2026', label: 'Giáng Sinh 2026 (Festive Alpha Warmth)' }
  ];

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  }

  function statusBadge(eff) {
    if (!eff) return '<span class="faint">Đang tải...</span>';
    if (eff.status === 'active') return '<span style="color:#1E7E48;font-weight:700">● Đang bật trên App Nhân viên</span>';
    if (eff.status === 'scheduled') return '<span style="color:#B45309;font-weight:700">● Đã lên lịch</span>';
    if (eff.status === 'ended') return '<span class="faint">● Đã hết lịch</span>';
    return '<span class="faint">● Đang tắt</span>';
  }

  function renderCard(host, data, errMsg) {
    if (!host) return;
    if (typeof window.QTT_SV === 'undefined' || !window.QTT_SV) {
      host.innerHTML =
        '<div class="card card-pad nh-card"><div class="card-head"><div><h3>Giao diện App Nhân viên theo mùa (Noel / Tết / Sinh nhật)</h3><p>Chế độ xem trước trên trình duyệt chưa kết nối máy chủ. Tính năng bật/tắt theme App Nhân viên hoạt động trên bản đầy đủ có máy chủ.</p></div></div></div>';
      return;
    }
    if (errMsg) {
      host.innerHTML =
        '<div class="card card-pad nh-card"><div class="card-head"><div><h3>Giao diện App Nhân viên theo mùa</h3><p class="st-red">' + esc(errMsg) + '</p></div></div></div>';
      return;
    }
    if (!data || !data.config) {
      host.innerHTML = '<div class="card card-pad nh-card"><div class="card-head"><div><h3>Giao diện App Nhân viên theo mùa</h3><p class="faint">Đang tải cấu hình...</p></div></div></div>';
      return;
    }

    const c = data.config;
    currentRevision = c.revision;
    if (Array.isArray(data.presets) && data.presets.length) presetsMeta = data.presets;

    const presetOpts = presetsMeta.map(p =>
      '<option value="' + esc(p.id) + '"' + (c.preset === p.id ? ' selected' : '') + '>' + esc(p.label) + '</option>'
    ).join('');

    host.innerHTML =
      '<div class="card card-pad nh-card" id="abSeasonCard">' +
        '<div class="card-head">' +
          '<div><h3>Giao diện App Nhân viên theo mùa (Noel / Tết / Sinh nhật)</h3><p>Chỉ áp dụng cho <b>App Nhân viên</b>; trang Quản trị giữ nguyên giao diện tiêu chuẩn.</p></div>' +
          '<div class="nh-act" id="abSeasonStatus">' + statusBadge(data.effective) + '</div>' +
        '</div>' +
        '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-top:12px">' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px"><b>Giao diện (Preset)</b>' +
            '<select id="abThPreset" class="inp">' + presetOpts + '</select>' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px"><b>Chế độ kích hoạt</b>' +
            '<select id="abThMode" class="inp">' +
              '<option value="off"' + (c.mode === 'off' ? ' selected' : '') + '>Tắt</option>' +
              '<option value="manual"' + (c.mode === 'manual' ? ' selected' : '') + '>Bật ngay</option>' +
              '<option value="scheduled"' + (c.mode === 'scheduled' ? ' selected' : '') + '>Theo lịch (giờ VN)</option>' +
            '</select>' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px"><b>Từ ngày</b>' +
            '<input id="abThStart" type="date" class="inp" value="' + esc(c.schedule.startDate) + '">' +
          '</label>' +
          '<label style="display:flex;flex-direction:column;gap:4px;font-size:13px"><b>Đến hết ngày</b>' +
            '<input id="abThEnd" type="date" class="inp" value="' + esc(c.schedule.endDate) + '">' +
          '</label>' +
        '</div>' +
        '<div style="display:flex;flex-wrap:wrap;gap:16px;margin-top:12px;font-size:13px">' +
          '<label style="display:inline-flex;align-items:center;gap:6px"><input type="checkbox" id="abThSnow"' + (c.effects.snow ? ' checked' : '') + '> Tuyết rơi nhẹ trên Hero</label>' +
          '<label style="display:inline-flex;align-items:center;gap:6px">Mức tuyết: <select id="abThInt" class="inp" style="width:auto;padding:4px 8px"><option value="low"' + (c.effects.intensity === 'low' ? ' selected' : '') + '>Nhẹ</option><option value="medium"' + (c.effects.intensity === 'medium' ? ' selected' : '') + '>Vừa</option></select></label>' +
          '<label style="display:inline-flex;align-items:center;gap:6px"><input type="checkbox" id="abThOverride"' + (c.allowEmployeeOverride ? ' checked' : '') + '> Cho phép nhân viên tự tắt</label>' +
        '</div>' +
        '<div style="margin-top:12px">' +
          '<label style="display:inline-flex;align-items:center;gap:6px;font-size:13px;margin-bottom:6px"><input type="checkbox" id="abThBanOn"' + (c.banner.enabled ? ' checked' : '') + '> <b>Hiển thị lời chúc lễ hội trên App Nhân viên</b></label>' +
          '<input id="abThMsg" type="text" maxlength="160" class="inp" style="width:100%" value="' + esc(c.banner.message) + '" placeholder="Nhập lời chúc tối đa 160 ký tự...">' +
        '</div>' +
        '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px">' +
          '<span id="abThFeedback" class="faint" style="font-size:12.5px"></span>' +
          '<button type="button" class="btn btn-pri" id="abThSave">Lưu cấu hình giao diện</button>' +
        '</div>' +
      '</div>';

    const saveBtn = host.querySelector('#abThSave');
    const fb = host.querySelector('#abThFeedback');
    if (saveBtn) {
      saveBtn.addEventListener('click', async () => {
        saveBtn.disabled = true;
        if (fb) fb.textContent = 'Đang lưu...';
        const payload = {
          expectedRevision: currentRevision,
          config: {
            preset: host.querySelector('#abThPreset').value,
            mode: host.querySelector('#abThMode').value,
            schedule: {
              startDate: host.querySelector('#abThStart').value,
              endDate: host.querySelector('#abThEnd').value
            },
            allowEmployeeOverride: host.querySelector('#abThOverride').checked,
            effects: {
              snow: host.querySelector('#abThSnow').checked,
              intensity: host.querySelector('#abThInt').value
            },
            banner: {
              enabled: host.querySelector('#abThBanOn').checked,
              message: host.querySelector('#abThMsg').value
            }
          }
        };
        try {
          const res = await fetch('/api/qt/theme', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(payload)
          });
          const j = await res.json();
          if (!res.ok || !j.ok) {
            if (j.config) renderCard(host, j);
            if (fb) fb.textContent = j.loi || 'Không lưu được cấu hình.';
          } else {
            renderCard(host, j);
            const newFb = host.querySelector('#abThFeedback');
            if (newFb) newFb.textContent = 'Đã lưu! Nhân viên mở lại app sẽ nhận giao diện mới.';
          }
        } catch (e) {
          if (fb) fb.textContent = 'Lỗi kết nối máy chủ.';
        } finally {
          const b = host.querySelector('#abThSave');
          if (b) b.disabled = false;
        }
      });
    }
  }

  async function mount(selector) {
    const host = typeof selector === 'string' ? document.querySelector(selector) : selector;
    if (!host) return;
    if (typeof window.QTT_SV === 'undefined' || !window.QTT_SV) {
      renderCard(host, null);
      return;
    }
    renderCard(host, null);
    try {
      const res = await fetch('/api/qt/theme');
      const j = await res.json();
      if (!res.ok || !j.ok) {
        renderCard(host, null, j.loi || 'Bạn chưa có quyền Quản trị hệ thống để chỉnh giao diện theo mùa.');
        return;
      }
      renderCard(host, j);
    } catch {
      renderCard(host, null, 'Không tải được cấu hình giao diện theo mùa.');
    }
  }

  window.AlphaThemeAdmin = { mount };
})();
