(function () {
  'use strict';
  var hub = window.AlphaHub = window.AlphaHub || {};
  hub.modules = hub.modules || {};
  var esc = function (v) { return hub.escHtml ? hub.escHtml(v) : String(v == null ? '' : v); };
  var toast = function (m, t) { if (hub.toast) hub.toast(m, t); else window.alert(m); };

  function req(url, method, body) {
    return fetch(url, {
      method: method || 'GET', credentials: 'same-origin',
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok || !d.ok) throw new Error(d && (d.loi || d.error) || ('HTTP ' + r.status));
        return d;
      });
    });
  }

  function fmtTime(at) {
    if (!at) return '—';
    var d = new Date(Number(at));
    return Number.isFinite(d.getTime()) ? d.toLocaleString('vi-VN', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
  }

  function fmtRange(startAt, endAt) {
    if (startAt == null && endAt == null) return 'Không giới hạn';
    if (startAt != null && endAt != null) return fmtTime(startAt) + ' – ' + fmtTime(endAt);
    if (startAt != null) return 'Từ ' + fmtTime(startAt);
    return 'Đến ' + fmtTime(endAt);
  }

  function toLocalInput(ts) {
    if (ts == null || ts === '') return '';
    var d = new Date(Number(ts));
    if (!Number.isFinite(d.getTime())) return '';
    var pad = function (n) { return String(n).padStart(2, '0'); };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function fromLocalInput(val) {
    if (!val || !String(val).trim()) return null;
    var ms = new Date(val).getTime();
    return Number.isFinite(ms) ? ms : null;
  }

  var RULE_LABEL = {
    kudos_give: 'Tặng Kudos cho đồng nghiệp',
    kudos_recv: 'Nhận Kudos từ đồng nghiệp',
    ontime_streak: 'Đi làm đúng giờ liên tiếp',
    event_checkin: 'Tham gia & check-in sự kiện',
    events_checkin: 'Tham gia & check-in sự kiện',
    course_complete: 'Hoàn thành khóa đào tạo',
    manual: 'Quản trị viên trao thủ công'
  };
  function ruleText(b) {
    var base = RULE_LABEL[b.rule_type] || 'Trao thủ công';
    var thr = b.threshold != null ? b.threshold : b.rule_threshold;
    if (thr && Number(thr) > 0) return base + ' (' + thr + ')';
    return base;
  }

  var STATUS_LABEL = {
    pending: { t: 'Chờ duyệt (chưa nhận)', c: 'hub-badge-nghi' },
    approved: { t: 'Đã duyệt · Chưa nhận quà', c: 'hub-badge-new' },
    fulfilled: { t: 'Đã nhận quà', c: 'hub-badge-lam' },
    rejected: { t: 'Từ chối (hoàn Coin)', c: 'hub-badge-khac' },
    cancelled: { t: 'Đã hủy', c: 'hub-badge-khac' }
  };

  var ITEM_CATS = [
    { value: 'gift', label: 'Quà tặng' },
    { value: 'book', label: 'Sách & Tri thức' },
    { value: 'privilege', label: 'Đặc quyền' },
    { value: 'experience', label: 'Trải nghiệm' }
  ];

  function catLabel(loai) {
    var raw = String(loai || '').toLowerCase().trim();
    if (raw === 'book' || raw === 'sach' || raw === 'tri_thuc' || raw === 'voucher') return 'Sách & Tri thức';
    if (raw === 'privilege' || raw === 'dac_quyen' || raw === 'perk' || raw === 'nghi') return 'Đặc quyền';
    if (raw === 'experience' || raw === 'trai_nghiem' || raw === 'event' || raw === 'workshop') return 'Trải nghiệm';
    return 'Quà tặng';
  }

  function normalizeCatValue(loai) {
    var raw = String(loai || '').toLowerCase().trim();
    if (raw === 'book' || raw === 'sach' || raw === 'tri_thuc' || raw === 'voucher') return 'book';
    if (raw === 'privilege' || raw === 'dac_quyen' || raw === 'perk' || raw === 'nghi') return 'privilege';
    if (raw === 'experience' || raw === 'trai_nghiem' || raw === 'event' || raw === 'workshop') return 'experience';
    return 'gift';
  }

  function getItemStatus(it, nowMs) {
    var now = nowMs || Date.now();
    if (!Number(it.active)) return { key: 'hidden', label: 'Đang ẩn', badge: 'hub-badge-khac', canRedeem: false };
    if (it.end_at != null && now > Number(it.end_at)) return { key: 'ended', label: 'Đã kết thúc', badge: 'hub-badge-khac', canRedeem: false };
    if (it.start_at != null && now < Number(it.start_at)) return { key: 'upcoming', label: 'Sắp diễn ra', badge: 'hub-badge-nghi', canRedeem: false };
    if (it.stock !== null && it.stock !== undefined && Number(it.stock) <= 0) return { key: 'out', label: 'Hết hàng', badge: 'hub-badge-khac', canRedeem: false };
    return { key: 'open', label: 'Đang mở', badge: 'hub-badge-lam', canRedeem: true };
  }

  function summarizeStock(items) {
    var limitedTotal = 0;
    var unlimitedCount = 0;
    var outCount = 0;
    (items || []).forEach(function (it) {
      if (it.stock === null || it.stock === undefined) {
        unlimitedCount++;
      } else {
        var s = Number(it.stock || 0);
        limitedTotal += s;
        if (s <= 0) outCount++;
      }
    });
    return { limitedTotal: limitedTotal, unlimitedCount: unlimitedCount, outCount: outCount };
  }

  var STYLE_ID = 'hub-rewards-style';
  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent =
      '.hrw-summary{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 16px;margin-bottom:14px;border-radius:18px;border:1px solid var(--mline,#EADFD2);background:linear-gradient(135deg,rgba(217,95,24,0.14),rgba(244,120,48,0.04));}' +
      '.hrw-sum-left{display:flex;flex-direction:column;gap:2px;min-width:0;}' +
      '.hrw-sum-label{font-size:11.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--mmut,#665E55);}' +
      '.hrw-sum-val{font-size:22px;font-weight:800;line-height:1.2;color:var(--m,#D95F18);font-variant-numeric:tabular-nums;}' +
      '.hrw-sum-unit{font-size:13px;font-weight:700;margin-left:3px;}' +
      '.hrw-sum-right{display:flex;align-items:center;gap:8px;flex-wrap:wrap;justify-content:flex-end;font-size:13px;font-weight:600;color:var(--mtx,#1E1B18);text-align:right;}' +
      '.hrw-sum-stat{display:inline-flex;align-items:center;gap:4px;white-space:nowrap;}' +
      '.hrw-sum-dot{color:var(--mmut,#665E55);}' +
      '.hrw-tabs{display:flex;align-items:center;gap:6px;border-bottom:1px solid var(--mline,#EADFD2);margin-bottom:14px;padding-bottom:8px;overflow-x:auto;scrollbar-width:none;-webkit-overflow-scrolling:touch;}' +
      '.hrw-tabs::-webkit-scrollbar{display:none;}' +
      '.hrw-tabs .hub-tab{white-space:nowrap;flex:0 0 auto;}' +
      '.hrw-chips{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;}' +
      '.hrw-chips::-webkit-scrollbar{display:none;}' +
      '.hrw-chip{flex:0 0 auto;padding:6px 13px;border-radius:999px;border:1px solid var(--mline,#EADFD2);background:var(--mcard,#fff);color:var(--mmut,#665E55);font-size:13px;font-weight:600;cursor:pointer;transition:all .15s ease;}' +
      '.hrw-chip:hover{border-color:var(--m,#D95F18);color:var(--mtx,#1E1B18);}' +
      '.hrw-chip.is-active{background:var(--m,#D95F18);border-color:var(--m,#D95F18);color:#fff;}' +
      '.hrw-card{background:var(--mcard,#fff);border:1px solid var(--mline,#EADFD2);border-radius:16px;padding:14px 16px;box-shadow:var(--shadow,0 2px 6px rgba(28,25,23,0.05));}' +
      '.hrw-item-img{width:100%;height:140px;object-fit:cover;border-radius:12px;margin-bottom:2px;background:var(--moff,#F1EFE8);}' +
      '.hrw-btn-muted{background:var(--moff,#F1EFE8);color:var(--mmut,#665E55);border:1px solid var(--mline,#EADFD2);box-shadow:none;}' +
      '.hrw-inline-box{margin-top:8px;padding:10px 12px;border-radius:12px;background:var(--moff,#F8F5F0);border:1px solid var(--mline,#EADFD2);display:flex;flex-direction:column;gap:8px;}' +
      '.hrw-kpi-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin-bottom:14px;}' +
      '.hrw-kpi{background:var(--mcard,#fff);border:1px solid var(--mline,#EADFD2);border-radius:12px;padding:12px 14px;}' +
      '.hrw-kpi-lbl{font-size:12px;color:var(--mmut,#665E55);font-weight:600;margin-bottom:4px;}' +
      '.hrw-kpi-val{font-size:20px;font-weight:800;color:var(--mtx,#1E1B18);font-variant-numeric:tabular-nums;}' +
      '.hrw-kpi-sub{font-size:11.5px;color:var(--mmut,#665E55);margin-top:2px;}' +
      '.hrw-stock-strip{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px;}' +
      '.hrw-stock-pill{display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:12px;background:var(--moff,#F8F5F0);border:1px solid var(--mline,#EADFD2);color:var(--mtx,#1E1B18);}' +
      '@media (max-width:420px){.hrw-summary{padding:12px 14px;}.hrw-sum-val{font-size:19px;}.hrw-sum-right{font-size:12px;gap:5px;}}';
    document.head.appendChild(st);
  }

  var SHOP_CATS = [
    { key: 'all', label: 'Tất cả' },
    { key: 'book', label: 'Sách & Tri thức' },
    { key: 'privilege', label: 'Đặc quyền' },
    { key: 'gift', label: 'Quà tặng' },
    { key: 'experience', label: 'Trải nghiệm' }
  ];

  function matchShopCategory(it, cat) {
    if (!cat || cat === 'all') return true;
    return normalizeCatValue(it.loai) === cat;
  }

  /* ==========================================================================
     1. Employee Inline View (/) — ZERO Popups
     ========================================================================== */
  var empRoot = null;

  function closeEmployeeView(restoreTab) {
    if (empRoot) { empRoot = null; if (hub.unmountInline) hub.unmountInline(restoreTab); }
  }

  function renderEmployeeInto(container, embedded) {
    if (!container) return;
    ensureStyles();
    var tab = 'shop', shopCat = 'all', balance = null, streak = 0, badgeCount = 0;
    var shopItems = null, gamificationData = null, serverNow = Date.now();
    var activeRedeemId = null;

    function updateSummaryDom() {
      var balEl = container.querySelector('#hrw-bal');
      var strEl = container.querySelector('#hrw-streak');
      var bdgEl = container.querySelector('#hrw-badges');
      if (balEl) balEl.innerHTML = (balance != null ? esc(balance) : '—') + '<span class="hrw-sum-unit">Coin</span>';
      if (strEl) strEl.textContent = '🔥 ' + streak + ' ngày đúng giờ';
      if (bdgEl) bdgEl.textContent = '🏅 ' + badgeCount + ' huy hiệu';
    }

    function ensureSummaryData() {
      req('/api/hub/gamification/me').then(function (d) {
        gamificationData = d;
        streak = Number(d.streak || 0);
        badgeCount = Array.isArray(d.badges) ? d.badges.length : 0;
        updateSummaryDom();
        if (tab === 'badges') {
          var body = container.querySelector('#hub-r-body');
          if (body) renderBadgesContent(body, d);
        }
      }).catch(function () { /* keep defaults */ });
    }

    function paint() {
      container.innerHTML =
        (embedded ? '' :
          '<div class="hub-head"><div class="hub-head-left">' +
            '<button type="button" class="hub-back hub-back-mobile-only" data-r-close>‹ Quay lại</button>' +
            '<h1 class="hub-title">Đổi quà &amp; Huy hiệu</h1>' +
          '</div></div>') +
        '<div class="hrw-summary">' +
          '<div class="hrw-sum-left">' +
            '<span class="hrw-sum-label">Ví đổi quà</span>' +
            '<div class="hrw-sum-val" id="hrw-bal">' + (balance != null ? esc(balance) : '—') + '<span class="hrw-sum-unit">Coin</span></div>' +
          '</div>' +
          '<div class="hrw-sum-right">' +
            '<span class="hrw-sum-stat" id="hrw-streak">🔥 ' + esc(streak) + ' ngày đúng giờ</span>' +
            '<span class="hrw-sum-dot">·</span>' +
            '<span class="hrw-sum-stat" id="hrw-badges">🏅 ' + esc(badgeCount) + ' huy hiệu</span>' +
          '</div>' +
        '</div>' +
        '<p class="hub-sub" style="margin:-4px 0 12px">Dùng Alpha Coin tích lũy từ lời cảm ơn của đồng nghiệp và chuỗi ngày đi làm đúng giờ để đổi sách, đặc quyền nghỉ phép &amp; quà tặng nội bộ.</p>' +
        '<div class="hrw-tabs" role="tablist">' +
          '<button type="button" role="tab" aria-selected="' + (tab === 'shop') + '" class="hub-tab' + (tab === 'shop' ? ' is-active' : '') + '" data-r-tab="shop">Cửa hàng</button>' +
          '<button type="button" role="tab" aria-selected="' + (tab === 'orders') + '" class="hub-tab' + (tab === 'orders' ? ' is-active' : '') + '" data-r-tab="orders">Quà của tôi</button>' +
          '<button type="button" role="tab" aria-selected="' + (tab === 'badges') + '" class="hub-tab' + (tab === 'badges' ? ' is-active' : '') + '" data-r-tab="badges">Huy hiệu</button>' +
        '</div>' +
        '<div id="hub-r-body"><div class="hub-state">Đang tải…</div></div>';

      container.querySelectorAll('[data-r-close]').forEach(function (b) { b.addEventListener('click', function () { closeEmployeeView(true); }); });
      container.querySelectorAll('[data-r-tab]').forEach(function (b) {
        b.addEventListener('click', function () { tab = b.dataset.rTab; activeRedeemId = null; paint(); });
      });

      var body = container.querySelector('#hub-r-body');
      if (tab === 'shop') loadShop(body);
      else if (tab === 'orders') loadOrders(body);
      else loadBadges(body);
    }

    function renderShopGrid(body) {
      var list = (shopItems || []).filter(function (it) { return matchShopCategory(it, shopCat); });
      var chipsHtml =
        '<div class="hrw-chips" role="group" aria-label="Nhóm quà">' +
          SHOP_CATS.map(function (c) {
            return '<button type="button" class="hrw-chip' + (shopCat === c.key ? ' is-active' : '') + '" data-r-cat="' + esc(c.key) + '">' + esc(c.label) + '</button>';
          }).join('') +
        '</div>';

      var gridHtml = list.length ? '<div class="hub-grid">' + list.map(function (it) {
        var st = getItemStatus(it, serverNow);
        var out = st.key === 'out';
        var upcoming = st.key === 'upcoming';
        var ended = st.key === 'ended';
        var notEnough = st.canRedeem && balance !== null && balance < Number(it.cost);
        var disabled = !st.canRedeem || notEnough;
        var btnLabel = upcoming ? 'Sắp mở bán' : (ended ? 'Đã kết thúc' : (out ? 'Hết hàng' : (notEnough ? 'Không đủ Coin' : 'Đổi quà')));
        var btnClass = disabled ? 'hub-btn hub-btn-sm hrw-btn-muted' : 'hub-btn hub-btn-sm hub-btn-pri';
        var imgSrc = it.anh_url || it.img_url;
        var isConfirming = activeRedeemId === it.id && !disabled;
        var maxQty = it.stock === null || it.stock === undefined ? 10 : Math.min(10, Math.max(1, Number(it.stock)));
        return '<div class="hrw-card hub-stack" style="gap:10px">' +
          (imgSrc ? '<img class="hrw-item-img" src="' + esc(imgSrc) + '" loading="lazy" alt="' + esc(it.ten) + '">' : '') +
          '<div class="hub-row-between" style="align-items:flex-start">' +
            '<strong style="font-size:15px;color:var(--mtx,#1E1B18);flex:1;min-width:0">' + esc(it.ten) + '</strong>' +
            '<span class="hub-badge hub-badge-new">' + esc(it.cost) + ' Coin</span>' +
          '</div>' +
          (it.mo_ta ? '<div class="hub-sub">' + esc(it.mo_ta) + '</div>' : '') +
          ((it.start_at != null || it.end_at != null)
            ? '<div class="hub-sub" style="font-size:12px">' + (upcoming ? '🕒 Mở từ: ' + esc(fmtTime(it.start_at)) : '🕒 ' + esc(fmtRange(it.start_at, it.end_at))) + '</div>'
            : '') +
          '<div class="hub-row-between" style="margin-top:auto;padding-top:4px">' +
            '<small class="hub-sub">' + (it.stock === null ? 'Không giới hạn' : (out ? 'Đã hết hàng' : 'Còn ' + esc(it.stock) + ' phần')) + '</small>' +
            (isConfirming ? '' : '<button type="button" class="' + btnClass + '" data-redeem-open="' + esc(it.id) + '"' + (disabled ? ' disabled' : '') + '>' + btnLabel + '</button>') +
          '</div>' +
          (isConfirming ? (
            '<form class="hrw-inline-box" data-redeem-form="' + esc(it.id) + '" data-cost="' + esc(it.cost) + '">' +
              '<div class="hub-row" style="gap:8px;align-items:center">' +
                '<label style="font-size:12px;font-weight:600;color:var(--mmut,#665E55)">Số lượng</label>' +
                '<input class="hub-input" type="number" name="qty" min="1" max="' + esc(maxQty) + '" value="1" style="width:72px;padding:4px 8px">' +
                '<span class="hub-sub" data-redeem-total style="margin-left:auto;font-weight:700;color:var(--m,#D95F18)">Tổng: ' + esc(it.cost) + ' Coin</span>' +
              '</div>' +
              '<input class="hub-input" name="note" maxlength="500" placeholder="Ghi chú nhận quà (không bắt buộc)">' +
              '<div class="hub-row" style="justify-content:flex-end;gap:6px">' +
                '<button type="button" class="hub-btn hub-btn-sm hrw-btn-muted" data-redeem-cancel>Hủy</button>' +
                '<button type="submit" class="hub-btn hub-btn-sm hub-btn-pri">Xác nhận đổi</button>' +
              '</div>' +
            '</form>'
          ) : '') +
        '</div>';
      }).join('') + '</div>' : '<div class="hub-state"><strong>Không có quà tặng trong nhóm này</strong></div>';

      body.innerHTML = chipsHtml + gridHtml;

      body.querySelectorAll('[data-r-cat]').forEach(function (cBtn) {
        cBtn.addEventListener('click', function () {
          shopCat = cBtn.dataset.rCat;
          activeRedeemId = null;
          renderShopGrid(body);
        });
      });

      body.querySelectorAll('[data-redeem-open]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeRedeemId = b.dataset.redeemOpen;
          renderShopGrid(body);
        });
      });

      body.querySelectorAll('[data-redeem-cancel]').forEach(function (b) {
        b.addEventListener('click', function () {
          activeRedeemId = null;
          renderShopGrid(body);
        });
      });

      body.querySelectorAll('[data-redeem-form]').forEach(function (f) {
        var unitCost = Number(f.dataset.cost || 0);
        var qtyInput = f.querySelector('input[name="qty"]');
        var totalEl = f.querySelector('[data-redeem-total]');
        if (qtyInput && totalEl) {
          qtyInput.addEventListener('input', function () {
            var q = Math.max(1, parseInt(qtyInput.value, 10) || 1);
            totalEl.textContent = 'Tổng: ' + (unitCost * q) + ' Coin';
          });
        }
        f.addEventListener('submit', function (e) {
          e.preventDefault();
          var btn = f.querySelector('button[type="submit"]');
          var qty = parseInt(f.qty.value, 10) || 1;
          btn.disabled = true;
          req('/api/hub/rewards/redeem', 'POST', {
            item_id: f.dataset.redeemForm,
            qty: qty,
            note: f.note.value.trim()
          })
            .then(function (d) {
              if (d.spend_balance != null) {
                balance = d.spend_balance;
                updateSummaryDom();
              }
              toast('Đã gửi yêu cầu đổi quà!', 'success');
              activeRedeemId = null;
              shopItems = null;
              tab = 'orders';
              paint();
            })
            .catch(function (err) { toast(err.message, 'error'); btn.disabled = false; });
        });
      });
    }

    function loadShop(body) {
      if (shopItems) {
        renderShopGrid(body);
        return;
      }
      req('/api/hub/rewards/items').then(function (d) {
        if (d.spend_balance != null) balance = d.spend_balance;
        if (d.server_now != null) serverNow = d.server_now;
        shopItems = d.list || [];
        updateSummaryDom();
        if (tab === 'shop') renderShopGrid(body);
      }).catch(function () { body.innerHTML = '<div class="hub-state">Không tải được danh sách quà.</div>'; });
    }

    function loadOrders(body) {
      req('/api/hub/rewards/orders').then(function (d) {
        var list = d.list || [];
        body.innerHTML = list.length ? '<div class="hub-stack">' + list.map(function (o) {
          var st = STATUS_LABEL[o.status] || { t: o.status, c: 'hub-badge-khac' };
          return '<div class="hrw-card hub-row-between"><div><strong style="color:var(--mtx,#1E1B18)">' + esc(o.item_ten || o.item_id) + '</strong> × ' + esc(o.qty || 1) +
            '<div class="hub-sub">' + esc(o.total_cost || o.cost) + ' Coin · ' + esc(fmtTime(o.created_at)) + (o.note ? ' · ' + esc(o.note) : '') + '</div>' +
            (o.admin_note ? '<div class="hub-sub" style="margin-top:2px">Phản hồi: ' + esc(o.admin_note) + '</div>' : '') +
            '</div>' +
            '<span class="hub-badge ' + st.c + '">' + st.t + '</span></div>';
        }).join('') + '</div>' : '<div class="hub-state"><strong>Bạn chưa có đơn đổi quà nào</strong></div>';
      }).catch(function () { body.innerHTML = '<div class="hub-state">Không tải được đơn đổi quà.</div>'; });
    }

    function renderBadgesContent(body, d) {
      var badges = d.badges || [];
      body.innerHTML =
        '<div class="hub-stack">' +
          (badges.length ? '<div class="hub-grid">' + badges.map(function (b) {
            return '<div class="hrw-card hub-row" style="align-items:flex-start">' +
              '<span style="font-size:28px;line-height:1">' + esc(b.icon || '🏅') + '</span>' +
              '<div style="min-width:0;flex:1">' +
                '<strong style="color:var(--mtx,#1E1B18)">' + esc(b.ten || b.name) + '</strong>' +
                (b.mo_ta ? '<div class="hub-sub">' + esc(b.mo_ta) + '</div>' : '') +
                (b.at ? '<small class="hub-sub" style="display:block;margin-top:4px">Đạt được: ' + esc(fmtTime(b.at)) + '</small>' : '') +
              '</div></div>';
          }).join('') + '</div>' : '<div class="hub-state">Chưa có huy hiệu nào được trao.</div>') +
        '</div>';
    }

    function loadBadges(body) {
      if (gamificationData) {
        renderBadgesContent(body, gamificationData);
        return;
      }
      req('/api/hub/gamification/me').then(function (d) {
        gamificationData = d;
        streak = Number(d.streak || 0);
        badgeCount = Array.isArray(d.badges) ? d.badges.length : 0;
        updateSummaryDom();
        if (tab === 'badges') renderBadgesContent(body, d);
      }).catch(function () { body.innerHTML = '<div class="hub-state">Không tải được thông tin huy hiệu.</div>'; });
    }

    paint();
    ensureSummaryData();
  }

  function openEmployeeView() {
    empRoot = hub.mountInline('rewards', '<div class="hub-state">Đang tải Đổi quà &amp; Huy hiệu…</div>');
    if (empRoot) renderEmployeeInto(empRoot);
  }

  /* ==========================================================================
     2. Admin Inline View (/quan-tri #page) — ZERO Popups
     ========================================================================== */
  function openAdminView() {
    ensureStyles();
    var box = hub.mountAdminInline('rewards',
      '<div class="page-head"><div><h1>Đổi quà &amp; Huy hiệu</h1><p>Quản lý danh mục quà tặng đổi bằng Alpha Coin, duyệt đơn đổi quà và quản trị hệ thống huy hiệu.</p></div></div>' +
      '<div class="hub-tabs">' +
        '<button type="button" class="hub-tab is-active" data-ra-tab="orders">Đơn đổi quà</button>' +
        '<button type="button" class="hub-tab" data-ra-tab="items">Danh mục quà tặng</button>' +
        '<button type="button" class="hub-tab" data-ra-tab="badges">Huy hiệu</button>' +
      '</div>' +
      '<div id="hub-ra-body"></div>'
    );
    if (!box) return;
    var body = box.querySelector('#hub-ra-body');

    var orderFilter = 'all';
    var rejectingOrderId = null;

    function renderOrders() {
      body.innerHTML = '<div class="card card-pad"><p class="hub-sub">Đang tải đơn đổi quà…</p></div>';
      req('/api/qt/hub/rewards/orders').then(function (d) {
        var list = d.list || [];
        var items = d.items || [];
        var counts = { all: list.length, unfulfilled: 0, pending: 0, approved: 0, fulfilled: 0, rejected: 0 };
        list.forEach(function (o) {
          if (o.status === 'pending') { counts.pending++; counts.unfulfilled++; }
          else if (o.status === 'approved') { counts.approved++; counts.unfulfilled++; }
          else if (o.status === 'fulfilled') counts.fulfilled++;
          else if (o.status === 'rejected') counts.rejected++;
        });
        var stockSum = summarizeStock(items);
        var filtered = list.filter(function (o) {
          if (orderFilter === 'all') return true;
          if (orderFilter === 'unfulfilled') return o.status === 'pending' || o.status === 'approved';
          return o.status === orderFilter;
        });

        var kpiHtml =
          '<div class="hrw-kpi-grid">' +
            '<div class="hrw-kpi"><div class="hrw-kpi-lbl">Chờ duyệt</div><div class="hrw-kpi-val">' + esc(counts.pending) + '</div><div class="hrw-kpi-sub">Đơn mới cần xử lý</div></div>' +
            '<div class="hrw-kpi"><div class="hrw-kpi-lbl">Chưa nhận quà</div><div class="hrw-kpi-val">' + esc(counts.unfulfilled) + '</div><div class="hrw-kpi-sub">Chờ duyệt + Đã duyệt</div></div>' +
            '<div class="hrw-kpi"><div class="hrw-kpi-lbl">Đã nhận quà</div><div class="hrw-kpi-val">' + esc(counts.fulfilled) + '</div><div class="hrw-kpi-sub">Hoàn tất trao quà</div></div>' +
            '<div class="hrw-kpi"><div class="hrw-kpi-lbl">Quà tặng còn lại</div><div class="hrw-kpi-val">' + esc(stockSum.limitedTotal) + '</div><div class="hrw-kpi-sub">' + (stockSum.unlimitedCount ? '+ ' + esc(stockSum.unlimitedCount) + ' loại không giới hạn' : 'Tổng tồn kho giới hạn') + '</div></div>' +
          '</div>';

        var stockStripHtml = items.length ? (
          '<div class="hrw-stock-strip">' +
            items.map(function (it) {
              var stText = it.stock === null || it.stock === undefined ? '∞' : (Number(it.stock) <= 0 ? 'Hết' : 'Còn ' + it.stock);
              return '<span class="hrw-stock-pill"><strong>' + esc(it.ten) + ':</strong> ' + esc(stText) + '</span>';
            }).join('') +
          '</div>'
        ) : '';

        var filterDefs = [
          { key: 'all', label: 'Tất cả (' + counts.all + ')' },
          { key: 'unfulfilled', label: 'Chưa nhận quà (' + counts.unfulfilled + ')' },
          { key: 'pending', label: 'Chờ duyệt (' + counts.pending + ')' },
          { key: 'approved', label: 'Đã duyệt · chờ nhận (' + counts.approved + ')' },
          { key: 'fulfilled', label: 'Đã nhận quà (' + counts.fulfilled + ')' },
          { key: 'rejected', label: 'Đã từ chối (' + counts.rejected + ')' }
        ];
        var filterHtml =
          '<div class="hrw-chips">' +
            filterDefs.map(function (f) {
              return '<button type="button" class="hrw-chip' + (orderFilter === f.key ? ' is-active' : '') + '" data-ord-filter="' + esc(f.key) + '">' + esc(f.label) + '</button>';
            }).join('') +
          '</div>';

        var tableHtml = '<div class="card card-pad">' + (filtered.length
          ? '<div class="hub-table-wrap"><table class="hub-table"><thead><tr><th>Thời gian</th><th>Nhân viên</th><th>Quà tặng</th><th>Coin</th><th>Trạng thái nhận quà</th><th>Xử lý</th></tr></thead><tbody>' +
            filtered.map(function (o) {
              var st = STATUS_LABEL[o.status] || { t: o.status, c: 'hub-badge-khac' };
              var isRejecting = rejectingOrderId === o.id;
              return '<tr><td><small>' + esc(fmtTime(o.created_at)) + '</small></td>' +
                '<td><strong>' + esc(o.ten || o.ma) + '</strong> (' + esc(o.ma) + ')' + (o.cn ? '<br><small class="hub-sub">' + esc(o.cn) + '</small>' : '') + '</td>' +
                '<td>' + esc(o.item_ten || o.item_id) + ' × ' + esc(o.qty || 1) +
                  (o.note ? '<br><small class="hub-sub">Ghi chú NV: ' + esc(o.note) + '</small>' : '') +
                  (o.admin_note ? '<br><small class="hub-sub">Ghi chú QT: ' + esc(o.admin_note) + '</small>' : '') +
                '</td>' +
                '<td><strong>' + esc(o.total_cost || o.cost) + '</strong></td>' +
                '<td><span class="hub-badge ' + st.c + '">' + st.t + '</span>' +
                  (o.handled_by ? '<br><small class="hub-sub">' + esc(o.handled_by) + ' · ' + esc(fmtTime(o.updated_at)) + '</small>' : '') +
                '</td>' +
                '<td>' +
                  (isRejecting
                    ? '<div class="hrw-inline-box" style="margin-top:0;min-width:200px">' +
                        '<input class="hub-input" data-rej-note="' + esc(o.id) + '" placeholder="Lý do từ chối (tùy chọn)">' +
                        '<div class="hub-row" style="gap:6px">' +
                          '<button type="button" class="btn sm" data-ord-rej-confirm="' + esc(o.id) + '">Xác nhận từ chối</button>' +
                          '<button type="button" class="btn sm" data-ord-rej-cancel>Hủy</button>' +
                        '</div>' +
                      '</div>'
                    : '<div class="hub-row">' +
                        (o.status === 'pending'
                          ? '<button type="button" class="btn btn-primary sm" data-ord="' + esc(o.id) + '" data-st="approved">Duyệt</button>' +
                            '<button type="button" class="btn sm" data-ord="' + esc(o.id) + '" data-st="fulfilled">Đã nhận quà</button>' +
                            '<button type="button" class="btn sm" data-ord-rej="' + esc(o.id) + '">Từ chối</button>'
                          : '') +
                        (o.status === 'approved'
                          ? '<button type="button" class="btn btn-primary sm" data-ord="' + esc(o.id) + '" data-st="fulfilled">Đã nhận quà</button>' +
                            '<button type="button" class="btn sm" data-ord-rej="' + esc(o.id) + '">Từ chối</button>'
                          : '') +
                      '</div>') +
                '</td></tr>';
            }).join('') + '</tbody></table></div>'
          : '<div class="hub-state">Không có đơn đổi quà nào trong mục này.</div>') + '</div>';

        body.innerHTML = kpiHtml + stockStripHtml + filterHtml + tableHtml;

        body.querySelectorAll('[data-ord-filter]').forEach(function (b) {
          b.addEventListener('click', function () {
            orderFilter = b.dataset.ordFilter;
            rejectingOrderId = null;
            renderOrders();
          });
        });
        body.querySelectorAll('[data-ord]').forEach(function (b) {
          b.addEventListener('click', function () {
            b.disabled = true;
            req('/api/qt/hub/rewards/orders/status', 'POST', { id: b.dataset.ord, status: b.dataset.st })
              .then(function () { toast('Đã cập nhật trạng thái đơn.', 'success'); renderOrders(); })
              .catch(function (err) { toast(err.message, 'error'); b.disabled = false; });
          });
        });
        body.querySelectorAll('[data-ord-rej]').forEach(function (b) {
          b.addEventListener('click', function () {
            rejectingOrderId = b.dataset.ordRej;
            renderOrders();
          });
        });
        body.querySelectorAll('[data-ord-rej-cancel]').forEach(function (b) {
          b.addEventListener('click', function () {
            rejectingOrderId = null;
            renderOrders();
          });
        });
        body.querySelectorAll('[data-ord-rej-confirm]').forEach(function (b) {
          b.addEventListener('click', function () {
            var oid = b.dataset.ordRejConfirm;
            var noteEl = body.querySelector('[data-rej-note="' + oid + '"]');
            var adminNote = noteEl ? noteEl.value.trim() : '';
            b.disabled = true;
            req('/api/qt/hub/rewards/orders/status', 'POST', { id: oid, status: 'rejected', admin_note: adminNote })
              .then(function () { rejectingOrderId = null; toast('Đã từ chối đơn và hoàn Coin.', 'success'); renderOrders(); })
              .catch(function (err) { toast(err.message, 'error'); b.disabled = false; });
          });
        });
      }).catch(function () { body.innerHTML = '<div class="hub-state">Không tải được đơn đổi quà.</div>'; });
    }

    function renderItems() {
      var editingItem = null;
      var cachedItems = [];
      var itemsServerNow = Date.now();

      body.innerHTML =
        '<div class="hub-stack">' +
          '<div id="ra-items-kpi"></div>' +
          '<form class="card card-pad hub-stack" id="ra-item-form">' +
            '<div class="card-head hub-row-between"><div><h3 id="ra-form-title">Thêm quà tặng mới</h3><p class="hub-sub" id="ra-form-hint" style="margin-top:2px;display:none">Lưu ý: Thay đổi giá Coin hoặc tồn kho chỉ áp dụng cho lượt đổi mới, không ảnh hưởng đơn đã tạo.</p></div>' +
              '<button type="button" class="btn sm" id="ra-form-cancel" style="display:none">Hủy sửa</button>' +
            '</div>' +
            '<div class="hub-row">' +
              '<div class="hub-field" style="flex:2;min-width:200px"><label class="hub-label">Tên quà tặng</label><input class="hub-input" name="ten" required maxlength="120" placeholder="VD: Voucher sách Alpha Books 100K"></div>' +
              '<div class="hub-field" style="width:160px"><label class="hub-label">Nhóm quà</label><select class="hub-input" name="loai">' +
                ITEM_CATS.map(function (c) { return '<option value="' + esc(c.value) + '">' + esc(c.label) + '</option>'; }).join('') +
              '</select></div>' +
              '<div class="hub-field" style="width:120px"><label class="hub-label">Giá Coin</label><input class="hub-input" type="number" name="cost" required min="1" value="100"></div>' +
              '<div class="hub-field" style="width:150px"><label class="hub-label">Tồn kho còn lại (trống = ∞)</label><input class="hub-input" type="number" name="stock" min="0" placeholder="Không giới hạn"></div>' +
              '<div class="hub-field" style="width:150px"><label class="hub-label">Giới hạn/người/tháng</label><input class="hub-input" type="number" name="max_per_user" min="0" value="0" title="0 = không giới hạn"></div>' +
            '</div>' +
            '<div class="hub-row">' +
              '<div class="hub-field" style="flex:1;min-width:200px"><label class="hub-label">Thời gian bắt đầu (trống = mở ngay)</label><input class="hub-input" type="datetime-local" name="start_at"></div>' +
              '<div class="hub-field" style="flex:1;min-width:200px"><label class="hub-label">Thời gian kết thúc (trống = vô thời hạn)</label><input class="hub-input" type="datetime-local" name="end_at"></div>' +
            '</div>' +
            '<div class="hub-field"><label class="hub-label">Mô tả</label><input class="hub-input" name="mo_ta" maxlength="1000" placeholder="Điều kiện áp dụng / cách nhận quà"></div>' +
            '<div class="hub-row"><button type="submit" class="btn btn-primary" id="ra-form-submit">Thêm quà tặng</button></div>' +
          '</form>' +
          '<div class="card card-pad" id="ra-items-list"><p class="hub-sub">Đang tải danh mục quà…</p></div>' +
        '</div>';

      var form = body.querySelector('#ra-item-form');
      var titleEl = body.querySelector('#ra-form-title');
      var hintEl = body.querySelector('#ra-form-hint');
      var cancelBtn = body.querySelector('#ra-form-cancel');
      var submitBtn = body.querySelector('#ra-form-submit');

      function resetFormMode() {
        editingItem = null;
        form.reset();
        form.cost.value = '100';
        form.max_per_user.value = '0';
        form.loai.value = 'gift';
        titleEl.textContent = 'Thêm quà tặng mới';
        hintEl.style.display = 'none';
        cancelBtn.style.display = 'none';
        submitBtn.textContent = 'Thêm quà tặng';
      }

      function enterEditMode(it) {
        editingItem = it;
        form.ten.value = it.ten || '';
        form.loai.value = normalizeCatValue(it.loai);
        form.cost.value = it.cost != null ? String(it.cost) : '100';
        form.stock.value = it.stock === null || it.stock === undefined ? '' : String(it.stock);
        form.max_per_user.value = it.max_per_user != null ? String(it.max_per_user) : '0';
        form.start_at.value = toLocalInput(it.start_at);
        form.end_at.value = toLocalInput(it.end_at);
        form.mo_ta.value = it.mo_ta || '';
        titleEl.textContent = 'Sửa quà tặng: ' + (it.ten || '');
        hintEl.style.display = 'block';
        cancelBtn.style.display = 'inline-flex';
        submitBtn.textContent = 'Lưu thay đổi';
        form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      cancelBtn.addEventListener('click', resetFormMode);

      function loadItems() {
        req('/api/qt/hub/rewards/items').then(function (d) {
          cachedItems = d.list || [];
          itemsServerNow = d.server_now || Date.now();
          var stockSum = summarizeStock(cachedItems);
          var openCount = cachedItems.filter(function (it) { return getItemStatus(it, itemsServerNow).key === 'open'; }).length;

          body.querySelector('#ra-items-kpi').innerHTML =
            '<div class="hrw-kpi-grid" style="margin-bottom:0">' +
              '<div class="hrw-kpi"><div class="hrw-kpi-lbl">Tổng loại quà</div><div class="hrw-kpi-val">' + esc(cachedItems.length) + '</div><div class="hrw-kpi-sub">' + esc(openCount) + ' đang mở bán</div></div>' +
              '<div class="hrw-kpi"><div class="hrw-kpi-lbl">Tổng tồn kho còn lại</div><div class="hrw-kpi-val">' + esc(stockSum.limitedTotal) + '</div><div class="hrw-kpi-sub">' + (stockSum.unlimitedCount ? '+ ' + esc(stockSum.unlimitedCount) + ' loại không giới hạn' : 'Tổng phần quà có hạn') + '</div></div>' +
              '<div class="hrw-kpi"><div class="hrw-kpi-lbl">Đã hết hàng</div><div class="hrw-kpi-val">' + esc(stockSum.outCount) + '</div><div class="hrw-kpi-sub">Cần nhập thêm hoặc ẩn</div></div>' +
            '</div>';

          body.querySelector('#ra-items-list').innerHTML = cachedItems.length
            ? '<div class="hub-table-wrap"><table class="hub-table"><thead><tr><th>Quà tặng</th><th>Giá Coin</th><th>Tồn kho còn lại</th><th>Thời gian diễn ra</th><th>Trạng thái</th><th>Thao tác</th></tr></thead><tbody>' +
              cachedItems.map(function (it) {
                var st = getItemStatus(it, itemsServerNow);
                var stockText = it.stock === null || it.stock === undefined ? '∞' : (Number(it.stock) <= 0 ? '0 (Hết)' : String(it.stock));
                return '<tr>' +
                  '<td><strong>' + esc(it.ten) + '</strong> <span class="hub-badge hub-badge-new" style="margin-left:4px">' + esc(catLabel(it.loai)) + '</span>' +
                    (Number(it.max_per_user) > 0 ? '<br><small class="hub-sub">Tối đa ' + esc(it.max_per_user) + ' phần/người/tháng</small>' : '') +
                    (it.mo_ta ? '<br><small class="hub-sub">' + esc(it.mo_ta) + '</small>' : '') +
                  '</td>' +
                  '<td><strong>' + esc(it.cost) + ' Coin</strong></td>' +
                  '<td><strong>' + esc(stockText) + '</strong></td>' +
                  '<td><small>' + esc(fmtRange(it.start_at, it.end_at)) + '</small></td>' +
                  '<td><span class="hub-badge ' + st.badge + '">' + st.label + '</span></td>' +
                  '<td class="hub-row">' +
                    '<button type="button" class="btn sm" data-it-edit="' + esc(it.id) + '">Sửa</button>' +
                    '<button type="button" class="btn sm" data-it-toggle="' + esc(it.id) + '" data-act="' + (it.active ? 0 : 1) + '">' + (it.active ? 'Tạm ẩn' : 'Mở bán') + '</button>' +
                  '</td></tr>';
              }).join('') + '</tbody></table></div>'
            : '<div class="hub-state">Chưa có quà tặng nào.</div>';

          body.querySelectorAll('[data-it-edit]').forEach(function (b) {
            b.addEventListener('click', function () {
              var found = cachedItems.find(function (x) { return x.id === b.dataset.itEdit; });
              if (found) enterEditMode(found);
            });
          });
          body.querySelectorAll('[data-it-toggle]').forEach(function (b) {
            b.addEventListener('click', function () {
              req('/api/qt/hub/rewards/items', 'POST', { id: b.dataset.itToggle, active: Number(b.dataset.act) })
                .then(function () { toast('Đã cập nhật trạng thái quà tặng.', 'success'); loadItems(); })
                .catch(function (err) { toast(err.message, 'error'); });
            });
          });
        }).catch(function () { body.querySelector('#ra-items-list').innerHTML = '<div class="hub-state">Không tải được danh mục.</div>'; });
      }

      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var stRaw = form.stock.value.trim();
        var startAt = fromLocalInput(form.start_at.value);
        var endAt = fromLocalInput(form.end_at.value);
        if (startAt !== null && endAt !== null && endAt <= startAt) {
          toast('Thời gian kết thúc phải sau thời gian bắt đầu.', 'error');
          return;
        }
        submitBtn.disabled = true;
        var payload = {
          ten: form.ten.value.trim(),
          loai: form.loai.value,
          mo_ta: form.mo_ta.value.trim(),
          cost: parseInt(form.cost.value, 10),
          stock: stRaw === '' ? null : parseInt(stRaw, 10),
          max_per_user: parseInt(form.max_per_user.value || '0', 10) || 0,
          start_at: startAt,
          end_at: endAt
        };
        if (editingItem) {
          payload.id = editingItem.id;
        } else {
          payload.active = 1;
        }
        req('/api/qt/hub/rewards/items', 'POST', payload)
          .then(function () {
            toast(editingItem ? 'Đã lưu cập nhật quà tặng.' : 'Đã thêm quà tặng.', 'success');
            resetFormMode();
            loadItems();
          })
          .catch(function (err) { toast(err.message, 'error'); })
          .finally(function () { submitBtn.disabled = false; });
      });
      loadItems();
    }

    function renderBadges() {
      body.innerHTML = '<div class="card card-pad"><p class="hub-sub">Đang tải danh sách huy hiệu…</p></div>';
      req('/api/qt/hub/badges').then(function (d) {
        var list = d.list || [];
        body.innerHTML = '<div class="card card-pad">' + (list.length
          ? '<div class="hub-table-wrap"><table class="hub-table"><thead><tr><th>Huy hiệu</th><th>Mô tả</th><th>Điều kiện</th><th>Trạng thái</th></tr></thead><tbody>' +
            list.map(function (b) {
              return '<tr><td><strong>' + esc(b.icon || '🏅') + ' ' + esc(b.ten || b.name) + '</strong></td><td>' + esc(b.mo_ta || '—') + '</td><td>' + esc(ruleText(b)) + '</td><td><span class="hub-badge ' + (b.active ? 'hub-badge-lam' : 'hub-badge-khac') + '">' + (b.active ? 'Đang áp dụng' : 'Tạm tắt') + '</span></td></tr>';
            }).join('') + '</tbody></table></div>'
          : '<div class="hub-state">Chưa có huy hiệu nào.</div>') + '</div>';
      }).catch(function () { body.innerHTML = '<div class="hub-state">Không tải được huy hiệu.</div>'; });
    }

    box.querySelector('.hub-tabs').addEventListener('click', function (e) {
      var t = e.target.closest('[data-ra-tab]');
      if (!t) return;
      box.querySelectorAll('[data-ra-tab]').forEach(function (x) { x.classList.toggle('is-active', x === t); });
      if (t.dataset.raTab === 'orders') renderOrders();
      else if (t.dataset.raTab === 'items') renderItems();
      else renderBadges();
    });
    renderOrders();
  }

  function closeAdminView() {
    if (hub.unmountAdminInline) hub.unmountAdminInline();
  }

  hub.modules.rewards = {
    openEmployeeView: openEmployeeView,
    closeEmployeeView: closeEmployeeView,
    renderInto: renderEmployeeInto,
    mountPanel: function (container) { return renderEmployeeInto(container, true); },
    openAdminView: openAdminView,
    closeAdminView: closeAdminView
  };
})();
