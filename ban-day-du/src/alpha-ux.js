/**
 * Alpha Books HR - Enterprise UX Enhancement Library
 * Intercepts legacy alerts, adds Toast notifications, Bottom Sheets,
 * and Smart Fallback for attendance & approvals.
 */

(function () {
  'use strict';

  // Create AlphaUX Namespace
  window.AlphaUX = window.AlphaUX || {};

  /* ==========================================================================
     1. Toast Notification Container & Engine
     ========================================================================== */
  var toastContainer = null;

  function initToastContainer() {
    if (toastContainer && document.body.contains(toastContainer)) return;
    toastContainer = document.createElement('div');
    toastContainer.id = 'alpha-toast-container';
    toastContainer.setAttribute('aria-live', 'polite');
    toastContainer.setAttribute('role', 'region');
    toastContainer.style.cssText =
      'position: fixed; top: 16px; left: 50%; transform: translateX(-50%); z-index: 999999;' +
      'display: flex; flex-direction: column; gap: 8px; width: calc(100% - 32px); max-width: 420px; pointer-events: none;';
    document.body.appendChild(toastContainer);
  }

  /**
   * Display floating toast
   * @param {string} message - Message text or HTML
   * @param {'info'|'success'|'warning'|'error'} type - Feedback type
   * @param {number} duration - Auto dismiss ms
   */
  window.AlphaUX.toast = function (message, type, duration) {
    initToastContainer();
    type = type || 'info';
    duration = duration || 3500;

    var toast = document.createElement('div');
    toast.className = 'alpha-toast alpha-toast-' + type;

    var bg = '#ffffff';
    var border = '#E2E8F0';
    var text = '#0F172A';
    var icon = 'ℹ️';

    if (type === 'success') {
      bg = '#F0FDF4';
      border = '#86EFAC';
      text = '#14532D';
      icon = '✓';
    } else if (type === 'warning') {
      bg = '#FFFBEB';
      border = '#FDE68A';
      text = '#78350F';
      icon = '⚠️';
    } else if (type === 'error' || type === 'danger') {
      bg = '#FFF1F2';
      border = '#FECDD3';
      text = '#9F1239';
      icon = '✕';
    }

    toast.style.cssText =
      'background:' + bg + '; border: 1.5px solid ' + border + '; color:' + text + ';' +
      'padding: 12px 16px; border-radius: 12px; font-size: 14px; font-weight: 500;' +
      'box-shadow: 0 10px 25px -5px rgba(15, 23, 42, 0.12), 0 8px 10px -6px rgba(15, 23, 42, 0.08);' +
      'display: flex; align-items: center; gap: 12px; pointer-events: auto;' +
      'opacity: 0; transform: translateY(-10px); transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);';

    var iconSpan = '<span style="display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:99px;background:rgba(0,0,0,0.06);font-size:13px;font-weight:700;flex-shrink:0">' + icon + '</span>';
    var msgSpan = '<div style="flex:1;line-height:1.4">' + message + '</div>';

    toast.innerHTML = iconSpan + msgSpan;
    toastContainer.appendChild(toast);

    // Animation in
    requestAnimationFrame(function () {
      toast.style.opacity = '1';
      toast.style.transform = 'translateY(0)';
    });

    // Auto dismiss
    setTimeout(function () {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(-10px)';
      setTimeout(function () {
        if (toast.parentNode) toast.parentNode.removeChild(toast);
      }, 250);
    }, duration);
  };

  /* ==========================================================================
     2. Override Window Alert on Web & Mobile
     ========================================================================== */
  var originalAlert = window.alert;
  window.alert = function (msg) {
    if (typeof msg === 'string') {
      var isError = /lỗi|sai|không|thất bại|chưa|từ chối/i.test(msg);
      window.AlphaUX.toast(msg, isError ? 'error' : 'info', 4000);
    } else {
      originalAlert.apply(window, arguments);
    }
  };

  /* ==========================================================================
     3. Modern Confirmation Modal (Replaces browser confirm)
     ========================================================================== */
  window.AlphaUX.confirm = function (title, message, onConfirm, onCancel, options) {
    options = options || {};
    var isDestructive = options.destructive !== false;

    var backdrop = document.createElement('div');
    backdrop.style.cssText =
      'position: fixed; inset: 0; background: rgba(15, 23, 42, 0.55); backdrop-filter: blur(4px);' +
      'z-index: 1000000; display: flex; align-items: center; justify-content: center; padding: 20px;' +
      'opacity: 0; transition: opacity 0.2s ease;';

    var modal = document.createElement('div');
    modal.style.cssText =
      'background: #ffffff; border-radius: 16px; width: 100%; max-width: 400px; padding: 24px;' +
      'box-shadow: 0 20px 25px -5px rgba(15, 23, 42, 0.2); transform: scale(0.95); transition: transform 0.2s ease;';

    var btnOkStyle = isDestructive
      ? 'background: #F43F5E; color: #fff; border: none;'
      : 'background: var(--accent, #F47830); color: #fff; border: none;';

    modal.innerHTML =
      '<div style="font-size: 18px; font-weight: 700; color: #0F172A; margin-bottom: 8px;">' + title + '</div>' +
      '<div style="font-size: 14px; color: #475569; line-height: 1.5; margin-bottom: 24px;">' + message + '</div>' +
      '<div style="display: flex; gap: 10px; justify-content: flex-end;">' +
      '<button id="alpha-modal-cancel" style="padding: 10px 18px; border-radius: 10px; border: 1.5px solid #CBD5E1; background: #fff; color: #334155; font-size: 14px; font-weight: 600; cursor: pointer;">Hủy bỏ</button>' +
      '<button id="alpha-modal-ok" style="padding: 10px 20px; border-radius: 10px; ' + btnOkStyle + ' font-size: 14px; font-weight: 600; cursor: pointer;">Xác nhận</button>' +
      '</div>';

    backdrop.appendChild(modal);
    document.body.appendChild(backdrop);

    requestAnimationFrame(function () {
      backdrop.style.opacity = '1';
      modal.style.transform = 'scale(1)';
    });

    function close() {
      backdrop.style.opacity = '0';
      modal.style.transform = 'scale(0.95)';
      setTimeout(function () {
        if (backdrop.parentNode) backdrop.parentNode.removeChild(backdrop);
      }, 200);
    }

    modal.querySelector('#alpha-modal-cancel').onclick = function () {
      close();
      if (typeof onCancel === 'function') onCancel();
    };

    modal.querySelector('#alpha-modal-ok').onclick = function () {
      close();
      if (typeof onConfirm === 'function') onConfirm();
    };

    backdrop.onclick = function (e) {
      if (e.target === backdrop) {
        close();
        if (typeof onCancel === 'function') onCancel();
      }
    };
  };

  /* ==========================================================================
     4. Smart Attendance Fallback Helper
     ========================================================================== */
  function injectAttendanceHelper() {
    var checkInWrap = document.querySelector('#ch-box, .ch-wrap, #view-home');
    if (!checkInWrap) return;

    // Check if network indicator shows outside wifi
    var observer = new MutationObserver(function () {
      var netStatus = document.querySelector('.ch-wifi, #ch-wifi, .net-tag');
      if (netStatus && (netStatus.textContent.indexOf('Ngoài') !== -1 || netStatus.classList.contains('err'))) {
        if (!document.querySelector('#alpha-net-help')) {
          var helpCard = document.createElement('div');
          helpCard.id = 'alpha-net-help';
          helpCard.style.cssText =
            'margin: 16px 0; padding: 14px 16px; background: #FFFBEB; border: 1.5px solid #FDE68A;' +
            'border-radius: 12px; font-size: 13.5px; color: #78350F;';
          helpCard.innerHTML =
            '<div style="font-weight:700; margin-bottom:6px; display:flex; align-items:center; gap:6px;">' +
            '<span>⚠️ Không nhận được Wi-Fi văn phòng?</span>' +
            '</div>' +
            '<div style="font-size:12.5px; color:#92400E; margin-bottom:12px; line-height:1.4;">' +
            'Vui lòng tắt 4G/5G, tắt VPN hoặc tắt "Chuyển tiếp bảo mật" trên iPhone để nhận đúng Wi-Fi.' +
            '</div>' +
            '<div style="display:flex; gap:8px; flex-wrap:wrap;">' +
            '<button type="button" id="alpha-btn-qr" style="flex:1; min-height:38px; background:#fff; border:1px solid #CBD5E1; border-radius:8px; font-size:12.5px; font-weight:600; color:#334155; cursor:pointer;">📷 Quét mã QR</button>' +
            '<button type="button" id="alpha-btn-gt" style="flex:1; min-height:38px; background:#F47830; border:none; border-radius:8px; font-size:12.5px; font-weight:600; color:#fff; cursor:pointer;">📝 Tạo giải trình</button>' +
            '</div>';

          var targetParent = netStatus.closest('.ch-wrap') || netStatus.parentNode;
          if (targetParent) targetParent.appendChild(helpCard);

          var qrBtn = helpCard.querySelector('#alpha-btn-qr');
          if (qrBtn) {
            qrBtn.onclick = function () {
              var qrAction = document.querySelector('[data-tab="tram"], [data-qr], #btn-qr, a[href*="tram"]');
              if (qrAction) qrAction.click();
              else window.location.hash = '#tram';
            };
          }

          var gtBtn = helpCard.querySelector('#alpha-btn-gt');
          if (gtBtn) {
            gtBtn.onclick = function () {
              var donTab = document.querySelector('[data-tab="don"], [data-nv="don"], a[href*="don"]');
              if (donTab) donTab.click();
              window.AlphaUX.toast('Đã mở phân hệ Đơn để gửi giải trình công.', 'info');
            };
          }
        }
      } else {
        var existingHelp = document.querySelector('#alpha-net-help');
        if (existingHelp) existingHelp.parentNode.removeChild(existingHelp);
      }
    });

    observer.observe(document.body, { childList: true, subtree: true, attributes: true });
  }

  /* ==========================================================================
     5. Trợ lý Alpha HR (Cổng Quản trị /quan-tri) – hỏi đáp cách dùng phần mềm
     Gọi POST /api/tro-ly. Máy chủ chỉ gửi câu hỏi + tài liệu hướng dẫn cho AI,
     KHÔNG gửi dữ liệu nhân sự/lương. Nhắc người dùng không nhập thông tin cá nhân.
     ========================================================================== */
  function injectHcnsCopilotFab() {
    if (window.location.pathname.indexOf('/quan-tri') !== 0) return;
    if (document.getElementById('alpha-hr-copilot-fab')) return;

    var history = [];
    var busy = false;
    var SUGGEST = [
      'Nhân viên quên PIN thì làm thế nào?',
      'Cách thiết lập người duyệt đơn cho một phòng ban?',
      'Cách chốt công và gửi nhân viên xác nhận?',
      'Nhân viên nghỉ việc cần làm gì trên phần mềm?'
    ];

    var fab = document.createElement('button');
    fab.type = 'button';
    fab.id = 'alpha-hr-copilot-fab';
    fab.title = 'Hỏi Trợ lý Alpha HR về cách dùng phần mềm';
    fab.setAttribute('aria-label', 'Mở Trợ lý Alpha HR');
    var fabLabel = document.createElement('span');
    function placeFab() {
      var isCompact = window.innerWidth <= 960;
      var isMob = window.innerWidth <= 760;
      fab.style.right = isCompact ? '12px' : '20px';
      fab.style.bottom = isMob ? '128px' : isCompact ? '138px' : '88px';
      fab.style.padding = isMob ? '8px 11px' : '10px 16px';
      fab.style.fontSize = isMob ? '12px' : '13.5px';
      fabLabel.textContent = isMob ? 'Trợ lý HR' : 'Trợ lý Alpha HR';
      if (panel) applyGeom();
    }
    fab.style.cssText =
      'position: fixed; right: 20px; bottom: 88px; z-index: 85; border: 0; cursor: pointer; font-family: inherit;' +
      'display: inline-flex; align-items: center; gap: 6px;' +
      'padding: 10px 16px; border-radius: 999px;' +
      'background: #F47830; color: #ffffff;' +
      'font-size: 13.5px; font-weight: 600; line-height: 1;' +
      'box-shadow: 0 10px 24px -4px rgba(244, 120, 48, 0.45), 0 4px 10px -2px rgba(15, 23, 42, 0.12);' +
      'transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;';
    fab.innerHTML =
      '<span style="display:inline-flex;align-items:center;justify-content:center;width:20px;height:20px;border-radius:99px;background:rgba(255,255,255,0.22);font-size:12px;">✨</span>';
    fabLabel.textContent = 'Trợ lý Alpha HR';
    fab.appendChild(fabLabel);
    fab.onmouseenter = function () { fab.style.transform = 'translateY(-2px)'; fab.style.background = '#E0641C'; };
    fab.onmouseleave = function () { fab.style.transform = 'translateY(0)'; fab.style.background = '#F47830'; };

    var panel = document.createElement('div');
    panel.id = 'alpha-hr-copilot-panel';
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', 'Trợ lý Alpha HR');
    panel.style.cssText =
      'position: fixed; left: 0; top: 0; z-index: 95; width: 380px; height: 520px; display: none; flex-direction: column;' +
      'background: #fff; border: 1px solid #E2E8F0; border-radius: 16px; overflow: hidden; font-family: inherit;' +
      'box-shadow: 0 24px 48px -12px rgba(15,23,42,.28), 0 6px 16px -4px rgba(15,23,42,.12);';
    panel.innerHTML =
      '<div data-x="head" title="Kéo để di chuyển · bấm đúp để phóng to/thu lại" style="display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#F47830;color:#fff;cursor:move;user-select:none;touch-action:none;flex:none;">' +
        '<div><div style="font-weight:700;font-size:14px;">✨ Trợ lý Alpha HR</div>' +
        '<div style="font-size:11.5px;opacity:.9;margin-top:2px;">Hướng dẫn thao tác phần mềm cho HCNS</div></div>' +
        '<div style="display:flex;gap:6px;">' +
          '<button type="button" data-x="min" title="Thu gọn" aria-label="Thu gọn" style="background:rgba(255,255,255,.2);border:0;color:#fff;width:28px;height:28px;border-radius:8px;font-size:16px;cursor:pointer;">–</button>' +
          '<button type="button" data-x="max" title="Phóng to / thu lại" aria-label="Phóng to" style="background:rgba(255,255,255,.2);border:0;color:#fff;width:28px;height:28px;border-radius:8px;font-size:14px;cursor:pointer;">⤢</button>' +
          '<button type="button" data-x="close" title="Đóng" aria-label="Đóng" style="background:rgba(255,255,255,.2);border:0;color:#fff;width:28px;height:28px;border-radius:8px;font-size:16px;cursor:pointer;">✕</button>' +
        '</div>' +
      '</div>' +
      '<div data-x="msgs" style="flex:1;overflow-y:auto;padding:12px 14px;background:#FAF7F2;min-height:0;font-size:13.5px;line-height:1.55;color:#1E293B;"></div>' +
      '<div data-x="note" style="flex:none;padding:6px 12px;font-size:11px;color:#92400E;background:#FEF3C7;border-top:1px solid #FDE68A;">Trợ lý không xem được dữ liệu công ty. Vui lòng <b>không nhập lương hoặc thông tin cá nhân</b> của nhân viên.</div>' +
      '<form data-x="form" style="flex:none;display:flex;gap:8px;padding:10px 12px;border-top:1px solid #E2E8F0;background:#fff;">' +
        '<input data-x="inp" type="text" maxlength="800" autocomplete="off" placeholder="Hỏi cách làm… vd: quên PIN, người duyệt đơn" style="flex:1;min-height:40px;padding:0 12px;border:1px solid #CBD5E1;border-radius:10px;font-size:13.5px;font-family:inherit;">' +
        '<button type="submit" data-x="send" style="min-width:64px;border:0;border-radius:10px;background:#F47830;color:#fff;font-weight:600;font-size:13px;cursor:pointer;">Gửi</button>' +
      '</form>';

    var msgs = panel.querySelector('[data-x="msgs"]');
    var inp = panel.querySelector('[data-x="inp"]');
    var send = panel.querySelector('[data-x="send"]');

    function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
    function fmt(t) {
      return esc(t)
        .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
        .replace(/`([^`\n]+)`/g, '<code style="background:#F1F5F9;padding:1px 5px;border-radius:5px;font-size:12.5px;">$1</code>')
        .replace(/\n/g, '<br>');
    }
    function addMsg(role, text, isErr) {
      var d = document.createElement('div');
      var me = role === 'user';
      d.style.cssText = 'margin:0 0 10px;display:flex;' + (me ? 'justify-content:flex-end;' : '');
      d.innerHTML = '<div style="max-width:88%;padding:9px 12px;border-radius:12px;' +
        (me ? 'background:#F47830;color:#fff;border-bottom-right-radius:4px;' : 'background:#fff;border:1px solid ' + (isErr ? '#FCA5A5' : '#E2E8F0') + ';border-bottom-left-radius:4px;' + (isErr ? 'color:#B91C1C;' : '')) + '">' + (me ? esc(text) : fmt(text)) + '</div>';
      msgs.appendChild(d);
      msgs.scrollTop = msgs.scrollHeight;
      return d;
    }
    function welcome() {
      addMsg('assistant', 'Xin chào! Mình hướng dẫn anh/chị cách thao tác trên phần mềm, ví dụ: "vào Nhân sự → … → bấm …". Nếu tài liệu chưa có quy định, mình sẽ nói rõ để anh/chị hỏi quản lý.');
      var w = document.createElement('div');
      w.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;margin:2px 0 6px;';
      SUGGEST.forEach(function (q) {
        var b = document.createElement('button');
        b.type = 'button'; b.textContent = q;
        b.style.cssText = 'border:1px solid #F5C9A8;background:#FFF4EC;color:#9A3F0B;border-radius:999px;padding:6px 10px;font-size:12px;cursor:pointer;font-family:inherit;';
        b.onclick = function () { w.remove(); ask(q); };
        w.appendChild(b);
      });
      msgs.appendChild(w);
    }
    function ask(q) {
      q = (q || '').trim();
      if (!q || busy) return;
      busy = true; send.disabled = true; send.style.opacity = '.6';
      addMsg('user', q);
      var wait = addMsg('assistant', 'Đang tra tài liệu…');
      var h = history.slice(-6);
      fetch('/api/tro-ly', {
        method: 'POST', credentials: 'same-origin',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ q: q, h: h })
      }).then(function (r) { return r.json().catch(function () { return {}; }); })
        .then(function (j) {
          wait.remove();
          if (j && j.ok && j.tra_loi) {
            addMsg('assistant', j.tra_loi);
            history.push({ role: 'user', text: q }, { role: 'assistant', text: j.tra_loi });
          } else {
            addMsg('assistant', (j && j.loi) || 'Trợ lý chưa trả lời được. Anh/chị thử lại sau.', true);
          }
        })
        .catch(function () { wait.remove(); addMsg('assistant', 'Không kết nối được máy chủ. Anh/chị kiểm tra mạng rồi thử lại.', true); })
        .then(function () { busy = false; send.disabled = false; send.style.opacity = '1'; inp.focus(); });
    }

    panel.querySelector('[data-x="form"]').addEventListener('submit', function (e) {
      e.preventDefault(); var v = inp.value; inp.value = ''; ask(v);
    });
    panel.querySelector('[data-x="close"]').onclick = function () { panel.style.display = 'none'; };
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') panel.style.display = 'none'; });
    fab.onclick = function () {
      var open = panel.style.display === 'flex';
      panel.style.display = open ? 'none' : 'flex';
      if (!open) { collapsed = false; applyGeom(); }
      if (!open) { if (!msgs.childNodes.length) welcome(); setTimeout(function () { inp.focus(); }, 50); }
    };

    /* ---- Kéo thả, đổi cỡ, phóng to, thu gọn; nhớ vị trí trên máy này ---- */
    var GK = 'alpha-copilot-geom', geom = null, maxed = false, collapsed = false;
    try { geom = JSON.parse(localStorage.getItem(GK) || 'null'); } catch (e) { geom = null; }
    function vw() { return window.innerWidth; }
    function vh() { return window.innerHeight; }
    function isSmall() { return vw() <= 700; }
    function defGeom() { var w = Math.min(420, vw() - 16), h = Math.min(600, vh() - 170); return { w: w, h: h, x: vw() - w - 20, y: vh() - h - 140 }; }
    function clampG(g) {
      g.w = Math.max(320, Math.min(g.w, vw() - 8));
      g.h = Math.max(260, Math.min(g.h, vh() - 8));
      g.x = Math.max(4, Math.min(g.x, vw() - g.w - 4));
      g.y = Math.max(4, Math.min(g.y, vh() - g.h - 4));
      return g;
    }
    function saveGeom() { try { localStorage.setItem(GK, JSON.stringify(geom)); } catch (e) {} }
    function applyGeom() {
      var g;
      if (isSmall()) { var hh = Math.min(vh() - 150, 560); g = { w: vw() - 16, h: hh, x: 8, y: Math.max(8, vh() - hh - 74) }; }
      else if (maxed) g = { x: 16, y: 16, w: vw() - 32, h: vh() - 32 };
      else { if (!geom) geom = defGeom(); g = clampG(geom); }
      panel.style.left = g.x + 'px'; panel.style.top = g.y + 'px'; panel.style.width = g.w + 'px';
      panel.style.height = collapsed ? 'auto' : g.h + 'px';
      ['msgs', 'note', 'form'].forEach(function (k) { panel.querySelector('[data-x="' + k + '"]').style.display = collapsed ? 'none' : (k === 'form' ? 'flex' : 'block'); });
      panel.querySelector('[data-x="max"]').textContent = maxed ? '❐' : '⤢';
      panel.querySelector('[data-x="min"]').textContent = collapsed ? '+' : '–';
    }
    function toggleMax() { if (isSmall()) return; maxed = !maxed; collapsed = false; applyGeom(); }
    panel.querySelector('[data-x="max"]').onclick = toggleMax;
    panel.querySelector('[data-x="min"]').onclick = function () { collapsed = !collapsed; applyGeom(); if (!collapsed) msgs.scrollTop = msgs.scrollHeight; };

    var head = panel.querySelector('[data-x="head"]');
    head.addEventListener('dblclick', function (e) { if (!e.target.closest('button')) toggleMax(); });
    head.addEventListener('pointerdown', function (e) {
      if (e.target.closest('button') || isSmall() || maxed || e.button > 0) return;
      e.preventDefault();
      if (!geom) geom = defGeom();
      var sx = e.clientX, sy = e.clientY, ox = geom.x, oy = geom.y;
      head.setPointerCapture(e.pointerId);
      function mv(ev) { geom.x = ox + ev.clientX - sx; geom.y = oy + ev.clientY - sy; applyGeom(); }
      function up() { head.removeEventListener('pointermove', mv); head.removeEventListener('pointerup', up); saveGeom(); }
      head.addEventListener('pointermove', mv); head.addEventListener('pointerup', up);
    });

    // 8 tay nắm đổi kích thước (4 cạnh + 4 góc)
    [['n', 'left:10px;right:10px;top:0;height:6px;cursor:ns-resize'], ['s', 'left:10px;right:10px;bottom:0;height:6px;cursor:ns-resize'],
     ['w', 'top:10px;bottom:10px;left:0;width:6px;cursor:ew-resize'], ['e', 'top:10px;bottom:10px;right:0;width:6px;cursor:ew-resize'],
     ['nw', 'left:0;top:0;width:12px;height:12px;cursor:nwse-resize'], ['ne', 'right:0;top:0;width:12px;height:12px;cursor:nesw-resize'],
     ['sw', 'left:0;bottom:0;width:12px;height:12px;cursor:nesw-resize'], ['se', 'right:0;bottom:0;width:12px;height:12px;cursor:nwse-resize']
    ].forEach(function (d) {
      var h = document.createElement('div');
      h.style.cssText = 'position:absolute;z-index:3;touch-action:none;' + d[1];
      h.addEventListener('pointerdown', function (e) {
        if (isSmall() || maxed || collapsed || e.button > 0) return;
        e.preventDefault(); e.stopPropagation();
        if (!geom) geom = defGeom();
        var sx = e.clientX, sy = e.clientY, o = { x: geom.x, y: geom.y, w: geom.w, h: geom.h }, dir = d[0];
        h.setPointerCapture(e.pointerId);
        function mv(ev) {
          var dx = ev.clientX - sx, dy = ev.clientY - sy, MINW = 320, MINH = 260;
          if (dir.indexOf('e') >= 0) geom.w = Math.max(MINW, o.w + dx);
          if (dir.indexOf('s') >= 0) geom.h = Math.max(MINH, o.h + dy);
          if (dir.indexOf('w') >= 0) { geom.w = Math.max(MINW, o.w - dx); geom.x = o.x + (o.w - geom.w); }
          if (dir.indexOf('n') >= 0) { geom.h = Math.max(MINH, o.h - dy); geom.y = o.y + (o.h - geom.h); }
          applyGeom();
        }
        function up() { h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); saveGeom(); }
        h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
      });
      panel.appendChild(h);
    });

    document.body.appendChild(panel);
    document.body.appendChild(fab);
    placeFab();
    window.addEventListener('resize', placeFab);
  }

  function initAlphaUX() {
    injectAttendanceHelper();
    injectHcnsCopilotFab();
  }

  // Init when DOM is loaded
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAlphaUX);
  } else {
    initAlphaUX();
  }

})();
