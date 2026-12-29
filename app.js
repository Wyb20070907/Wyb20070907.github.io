/* 克劳斯钱币目录查询 — 前端逻辑（无依赖，可直接 file:// 打开） */
(function () {
  'use strict';
  var COINS = window.COINS || [], META = window.META || {}, PHASH = window.PHASH || {}, ALIASES = window.ALIASES || [];
  var ASSET = window.ASSET_BASE || '';
  function asset(p) { return ASSET + p; }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]; }); }
  function unique(a) { var o = {}, r = []; a.forEach(function (x) { if (x && !o[x]) { o[x] = 1; r.push(x); } }); return r; }

  var CHIPS = ['袁大头', '孙小头', '船洋', '英国马剑', '戎装马克', '普鲁士', '德意志帝国', '光绪元宝', '大清银币', '乾隆通宝', '五帝钱', '熊猫币', '长城币', '硬分币', '梅花五角', '坐洋', '站洋', '日本龙洋', '苏维埃币', '伪满洲国', '香港硬币', '台湾硬币'];
  var PERIOD_ORDER = ['明清', '清代', '清末民初', '民国', '苏维埃', '日伪政权', '中华人民共和国', '台湾'];
  var METALS = [
    ['银', /silver|银/], ['金', /gold|金/], ['镍', /nickel|镍/], ['铝', /alumin[ui]?m|铝/],
    ['钢', /steel|钢/], ['锌', /zinc|锌/], ['铂', /platinum|铂/], ['铜', /copper|brass|bronze|铜/]
  ];
  var SYN = {
    '银元': ['silver', 'dollar'], '银币': ['silver'], '大洋': ['silver', 'dollar'], '洋钱': ['silver', 'dollar'],
    '铜元': ['cash', 'copper'], '铜板': ['cash', 'copper'], '铜钱': ['cash', 'copper'],
    '金币': ['gold'], '镍币': ['nickel'], '铝币': ['aluminum'], '硬分币': ['fen', 'aluminum'], 'panda': ['熊猫']
  };

  /* ---------- 预处理：别名、材质、检索文本 ---------- */
  COINS.forEach(function (c, i) {
    c._idx = i; c._al = []; c._alShowArr = [];
    var m = null;
    if (/金/.test(c.comp)) m = '金';
    var src = c.comp || '';
    for (var k = 0; k < METALS.length && !m; k++) { if (METALS[k][1].test(src)) m = METALS[k][0]; }
    if (!m) { var head = (c.desc || '').slice(0, 90); for (var k2 = 0; k2 < METALS.length && !m; k2++) { if (METALS[k2][1].test(head)) m = METALS[k2][0]; } }
    c._metal = m || '其他';
  });
  ALIASES.forEach(function (rule) {
    for (var i = 0; i < COINS.length; i++) {
      var c = COINS[i], ok = false;
      try { ok = rule.test(c); } catch (e) { ok = false; }
      if (ok) { c._al = c._al.concat(rule.k); c._alShowArr.push(rule.k[0]); }
    }
  });
  COINS.forEach(function (c) {
    c._alShow = unique(c._alShowArr).slice(0, 4).join('、');
    var rows = (c.rows || []).map(function (r) { return r.date; }).join(' ');
    c._hay = [c.name, c.cat, c.denom, c.country, c.period, c.subject, c.ruler, c.series, c.note, c.desc, c.comp, (c.years || []).join(' '), rows, c._al.join(' ')].join(' ').toLowerCase();
    c._nameL = (c.name || '').toLowerCase(); c._catL = (c.cat || '').toLowerCase();
    c._alL = c._al.join(' ').toLowerCase(); c._denomL = (c.denom || '').toLowerCase();
  });
  var fileCoin = {};
  COINS.forEach(function (c) { (c.img || []).forEach(function (f) { fileCoin[f] = c; }); });

  /* ---------- 状态 ---------- */
  var state = { q: '', tokens: [], country: '', period: '', metal: '', onlyImg: false, mode: 'text', list: [], shown: 0, size: 48, rank: null };

  /* ---------- 筛选 ---------- */
  function buildSelects() {
    var countries = unique(COINS.map(function (c) { return c.country; }));
    var sel = $('fCountry');
    countries.forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = v; sel.appendChild(o); });
    var metals = unique(COINS.map(function (c) { return c._metal; }));
    var mOrder = METALS.map(function (x) { return x[0]; });
    metals.sort(function (a, b) { var ia = mOrder.indexOf(a), ib = mOrder.indexOf(b); if (ia < 0) ia = 99; if (ib < 0) ib = 99; return ia - ib; });
    var sm = $('fMetal');
    metals.forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = v; sm.appendChild(o); });
    fillPeriods();
  }
  function fillPeriods() {
    var country = state.country;
    var list = unique(COINS.filter(function (c) { return !country || c.country === country; }).map(function (c) { return c.period; }).filter(Boolean));
    list.sort(function (a, b) { var ia = PERIOD_ORDER.indexOf(a), ib = PERIOD_ORDER.indexOf(b); if (ia < 0) ia = 99; if (ib < 0) ib = 99; return ia - ib || (a < b ? -1 : 1); });
    var sel = $('fPeriod');
    sel.innerHTML = '<option value="">全部时期</option>';
    list.forEach(function (v) { var o = document.createElement('option'); o.value = v; o.textContent = v; sel.appendChild(o); });
    if (list.indexOf(state.period) < 0) state.period = '';
    sel.value = state.period;
  }
  function passFilter(c) {
    if (state.country && c.country !== state.country) return false;
    if (state.period && c.period !== state.period) return false;
    if (state.metal && c._metal !== state.metal) return false;
    if (state.onlyImg && !(c.img && c.img.length)) return false;
    return true;
  }

  /* ---------- 文本检索 ---------- */
  function matchCoin(c, tokens) {
    var score = 0;
    for (var i = 0; i < tokens.length; i++) {
      var t = tokens[i], h = 0;
      if (c._hay.indexOf(t) >= 0) {
        if (c._nameL.indexOf(t) >= 0) h += 12;
        if (c._alL.indexOf(t) >= 0) h += 14;
        if (c._catL.indexOf(t) >= 0) h += 10;
        if (c._catL === t) h += 20;
        if (c._denomL.indexOf(t) >= 0) h += 3;
        if (!h) h = 2;
      } else {
        var alts = SYN[t];
        if (alts) { for (var j = 0; j < alts.length; j++) { if (c._hay.indexOf(alts[j]) >= 0) { h = Math.max(h, 3); break; } } }
        if (!h) return -1;
      }
      score += h;
    }
    return score;
  }
  function run() {
    state.q = $('q').value;
    state.tokens = state.q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    state.mode = 'text'; state.rank = null;
    $('photoNote').hidden = true; $('photoNote').innerHTML = '';
    var arr = [];
    for (var i = 0; i < COINS.length; i++) {
      var c = COINS[i];
      if (!passFilter(c)) continue;
      if (state.tokens.length) { var sc = matchCoin(c, state.tokens); if (sc < 0) continue; arr.push({ c: c, sc: sc }); }
      else arr.push({ c: c, sc: 0 });
    }
    if (state.tokens.length) arr.sort(function (a, b) { return b.sc - a.sc || (b.c.img.length ? 1 : 0) - (a.c.img.length ? 1 : 0) || a.c._idx - b.c._idx; });
    else arr.sort(function (a, b) { return (b.c.img.length ? 1 : 0) - (a.c.img.length ? 1 : 0) || a.c._idx - b.c._idx; });
    state.list = arr.map(function (x) { return x.c; });
    state.shown = 0; $('grid').innerHTML = '';
    loadMore(); updateChips(); updateStat();
  }

  /* ---------- 列表渲染 ---------- */
  function cardHTML(c) {
    var im = c.img && c.img[0];
    var thumb = im ? '<img loading="lazy" src="' + esc(asset('img/' + im)) + '" onerror="this.onerror=null;this.src=\'img/' + esc(im) + '\'" alt="">' : '<div class="noimg">无目录图</div>';
    var sim = (state.mode === 'photo' && state.rank && state.rank[c.id]) ? '<span class="sim">候选 #' + state.rank[c.id] + '</span>' : '';
    var yr = (c.years && c.years.length) ? '<span class="year">' + esc(c.years.length > 1 ? c.years[0] + '–' + c.years[c.years.length - 1] : c.years[0]) + '</span>' : '';
    var meta = [c.country, c.period, c.w, c.dia].filter(Boolean).join(' · ');
    return '<article class="card" data-id="' + esc(c.id) + '">' +
      '<div class="thumb">' + thumb + sim + yr + '</div>' +
      '<div class="cbody"><div class="cname">' + esc(c.name) + '</div>' +
      '<div class="ccat">' + esc(c.cat) + '</div>' +
      '<div class="cmeta">' + esc(meta) + '</div>' +
      (c._alShow ? '<div class="calias">俗称：' + esc(c._alShow) + '</div>' : '') +
      '</div></article>';
  }
  function loadMore() {
    var end = Math.min(state.list.length, state.shown + state.size);
    if (end <= state.shown) { $('more').hidden = true; }
    else {
      var html = '';
      for (var i = state.shown; i < end; i++) html += cardHTML(state.list[i]);
      $('grid').insertAdjacentHTML('beforeend', html);
      state.shown = end;
      $('more').hidden = state.shown >= state.list.length;
      if (state.shown < state.list.length) $('more').textContent = '加载更多（已显示 ' + state.shown + ' / ' + state.list.length + '）';
    }
    var empty = $('empty');
    if (!state.list.length) {
      empty.hidden = false;
      empty.innerHTML = '<b>没有找到匹配的钱币</b><br>试试更换关键词（如只用“袁大头”“船洋”“Y# 329”），或放宽左侧筛选条件。';
    } else empty.hidden = true;
    if (state.cur) {
      var el = document.querySelector('.card[data-id="' + (window.CSS && CSS.escape ? CSS.escape(state.cur.id) : state.cur.id) + '"]');
      if (el) el.classList.add('on');
    }
  }
  function updateStat() {
    var n = state.list.length, im = 0;
    for (var i = 0; i < n; i++) if (state.list[i].img && state.list[i].img.length) im++;
    if (state.mode === 'photo') $('stat').textContent = '照片相似候选 ' + n + ' 个（按图像相似度从高到低排序）';
    else $('stat').textContent = '共 ' + n + ' 条 · 其中有目录图 ' + im + ' 条';
  }
  function updateChips() {
    var q = $('q').value.trim();
    var chips = $('chips').querySelectorAll('.chip');
    for (var i = 0; i < chips.length; i++) chips[i].classList.toggle('on', chips[i].dataset.k === q);
  }

  /* ---------- 详情面板 ---------- */
  var GRADE_RE = /^(G|VG|F|VF|XF|EF|AU|MS|PR|PF|SP|PL|BN|RB|RD|C|P)\d{0,2}$/;
  var GRADE_ORDER = ['G4', 'VG8', 'F12', 'VF20', 'XF40', 'AU50', 'AU53', 'AU55', 'AU58', 'MS60', 'MS61', 'MS62', 'MS63', 'MS64', 'MS65', 'MS66', 'MS67', 'MS68', 'MS69', 'MS70', 'PR60', 'PR63', 'PR65', 'PR66', 'PR67', 'PR68', 'PR69', 'PR70', 'PF63', 'PF65'];
  function isNa(v) { return v == null || v === '' || v === '—' || v === '-'; }
  function priceTable(c) {
    var rows = c.rows || [];
    if (!rows.length) return '<div class="desc"><p>该条目在目录中未附评级价格表。</p></div>';
    var cols = unique((c.grades || []).filter(function (g) { return g !== 'Date' && g !== 'Mintage' && GRADE_RE.test(g); }));
    cols.sort(function (a, b) { var ia = GRADE_ORDER.indexOf(a), ib = GRADE_ORDER.indexOf(b); if (ia < 0) ia = 99; if (ib < 0) ib = 99; return ia - ib; });
    var use = rows.filter(function (r) {
      if (!isNa(r.date) || !isNa(r.mintage)) return true;
      for (var i = 0; i < cols.length; i++) if (r.grades && !isNa(r.grades[cols[i]])) return true;
      return false;
    });
    if (!use.length) return '<div class="desc"><p>该条目在目录中未附评级价格表。</p></div>';
    var thead = '<tr><th>年份 / 日期</th><th>铸造量</th>' + cols.map(function (g) { return '<th>' + esc(g) + '</th>'; }).join('') + '</tr>';
    var tbody = use.map(function (r) {
      var tds = '<td>' + esc(isNa(r.date) ? '—' : r.date) + (r.extra ? '<span class="extra">' + esc(r.extra) + '</span>' : '') + '</td>';
      tds += '<td class="' + (isNa(r.mintage) ? 'na' : '') + '">' + esc(isNa(r.mintage) ? '—' : r.mintage) + '</td>';
      cols.forEach(function (g) { var v = r.grades ? r.grades[g] : ''; tds += '<td class="' + (isNa(v) ? 'na' : '') + '">' + esc(isNa(v) ? '—' : v) + '</td>'; });
      return '<tr>' + tds + '</tr>';
    }).join('');
    return '<div class="tablewrap"><table class="price"><thead>' + thead + '</thead><tbody>' + tbody + '</tbody></table></div>';
  }
  function detailHTML(c) {
    var h = '<div class="dbody">';
    h += '<button class="dclose" title="关闭" aria-label="关闭">×</button>';
    h += '<div class="dhead"><h2>' + esc(c.name) + '</h2><div class="dbadges"><span class="badge">' + esc(c.cat) + '</span><span class="badge ghost">' + esc(c.denom) + '</span>' + (c.period ? '<span class="badge ghost">' + esc(c.period) + '</span>' : '') + '</div>';
    h += '<div class="dsub">' + esc(c.country) + ' · ' + esc(c.countryEn) + '</div></div>';
    h += '<div class="gallery">';
    if (c.img && c.img.length) {
      h += '<div class="mainimg"><img id="dMain" src="' + esc(asset('img/' + c.img[0])) + '" onerror="this.onerror=null;this.src=\'img/' + esc(c.img[0]) + '\'" alt="' + esc(c.name) + ' 目录图"></div>';
      if (c.img.length > 1) h += '<div class="thumbs">' + c.img.map(function (f, i) { return '<img data-src="' + esc(asset('img/' + f)) + '" src="' + esc(asset('img/' + f)) + '" onerror="this.onerror=null;this.src=\'img/' + esc(f) + '\'" class="' + (i === 0 ? 'on' : '') + '" alt="图 ' + (i + 1) + '">'; }).join('') + '</div>';
    } else {
      h += '<div class="mainimg"><div class="noimg">该条目在目录 PDF 中未裁出目录图</div></div>';
    }
    h += '</div>';
    if (c._alShow) h += '<div class="aliasrow"><b>俗称 / 别名：</b>' + esc(c._alShow) + '</div>';
    var facts = [];
    if (c.w) facts.push(['重量', c.w]);
    if (c.dia) facts.push(['直径', c.dia]);
    if (c.comp) facts.push(['材质 / 成色', c.comp]);
    if (c.ruler) facts.push(['统治者 / 年号', c.ruler]);
    if (c.subject) facts.push(['主题', c.subject]);
    if (c.series) facts.push(['系列', c.series]);
    if (c.years && c.years.length) facts.push(['涉及年份', c.years.join('、')]);
    if (c.note) facts.push(['备注', c.note]);
    if (facts.length) h += '<div class="facts">' + facts.map(function (f) { return '<div class="fact' + (String(f[1]).length > 24 ? ' wide' : '') + '"><div class="k">' + esc(f[0]) + '</div><div class="v">' + esc(f[1]) + '</div></div>'; }).join('') + '</div>';
    if (c.desc) h += '<div class="dsec desc"><h3>目录原文描述</h3><p>' + esc(c.desc) + '</p></div>';
    h += '<div class="dsec"><h3>评级价格表（目录参考价）</h3>' + priceTable(c) + '</div>';
    var bk = META.books && META.books[c.book];
    h += '<div class="src"><b>出处：</b>' + esc(bk ? bk.zh : c.book) + ' · 目录 PDF 第 ' + esc(c.page) + ' 页<br><b>目录号：</b>' + esc(c.cat) + '　<b>条目 ID：</b>' + esc(c.id) + '</div>';
    h += '</div>';
    return h;
  }
  function showDetail(c) {
    state.cur = c;
    var d = $('detail');
    d.innerHTML = detailHTML(c);
    d.classList.add('open');
    d.scrollTop = 0;
    var on = document.querySelectorAll('.card.on'); for (var i = 0; i < on.length; i++) on[i].classList.remove('on');
    var el = document.querySelector('.card[data-id="' + (window.CSS && CSS.escape ? CSS.escape(c.id) : c.id) + '"]');
    if (el) { el.classList.add('on'); var r = el.getBoundingClientRect(); if (r.top < 0 || r.bottom > window.innerHeight) el.scrollIntoView({ block: 'nearest' }); }
    var thumbs = d.querySelectorAll('.thumbs img');
    for (var j = 0; j < thumbs.length; j++) {
      thumbs[j].addEventListener('click', function () {
        var m = $('dMain'); if (m) m.src = this.dataset.src;
        var ts = d.querySelectorAll('.thumbs img'); for (var k = 0; k < ts.length; k++) ts[k].classList.remove('on');
        this.classList.add('on');
      });
    }
    var main = $('dMain');
    if (main) main.addEventListener('click', function () { openLightbox(this.src, c.name); });
    var dc = d.querySelector('.dclose'); if (dc) dc.addEventListener('click', closeDetail);
  }
  function closeDetail() { $('detail').classList.remove('open'); }

  /* ---------- 大图预览 ---------- */
  var lb = document.createElement('div'); lb.className = 'lb'; lb.id = 'lb';
  lb.innerHTML = '<img id="lbImg" alt=""><div class="lbcap"></div>';
  document.body.appendChild(lb);
  function openLightbox(src, cap) { $('lbImg').src = src; lb.querySelector('.lbcap').textContent = cap || ''; lb.classList.add('open'); }
  lb.addEventListener('click', function () { lb.classList.remove('open'); });

  /* ---------- 照片匹配（感知哈希） ---------- */
  var N = 32, DCT8 = (function () {
    var D = [];
    for (var u = 0; u < 8; u++) {
      var row = new Float32Array(N);
      for (var x = 0; x < N; x++) row[x] = Math.cos((2 * x + 1) * u * Math.PI / (2 * N)) * (u === 0 ? Math.sqrt(1 / N) : Math.sqrt(2 / N));
      D.push(row);
    }
    return D;
  })();
  function hashCanvas(cv) {
    var d = cv.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, N, N).data;
    var gray = new Float32Array(N * N);
    for (var i = 0; i < N * N; i++) gray[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
    var tmp = new Float32Array(N * 8);
    for (var y = 0; y < N; y++) for (var vx = 0; vx < 8; vx++) { var s = 0, dv = DCT8[vx]; for (var x = 0; x < N; x++) s += dv[x] * gray[y * N + x]; tmp[y * 8 + vx] = s; }
    var coeff = [];
    for (var u = 0; u < 8; u++) for (var vx2 = 0; vx2 < 8; vx2++) { var s2 = 0, du = DCT8[u]; for (var y2 = 0; y2 < N; y2++) s2 += du[y2] * tmp[y2 * 8 + vx2]; if (u || vx2) coeff.push(s2); }
    var sorted = coeff.slice().sort(function (a, b) { return a - b; }), med = sorted[31];
    var hex = '';
    for (var n = 15; n >= 0; n--) { var val = 0; for (var b = 3; b >= 0; b--) { var p = n * 4 + b; val = (val << 1) | ((p < 63 && coeff[p] > med) ? 1 : 0); } hex += val.toString(16); }
    return hex;
  }
  function regionCanvas(src, sx, sy, sw, sh) {
    var c = document.createElement('canvas'); c.width = N; c.height = N;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(src, sx, sy, Math.max(1, sw), Math.max(1, sh), 0, 0, N, N);
    return c;
  }
  function detectBox(ctx, w, h) {
    var full = { x: 0, y: 0, w: w, h: h };
    try {
      var data = ctx.getImageData(0, 0, w, h).data;
      var rs = [], gs = [], bs = [];
      function push(px, py) { var i = (py * w + px) * 4; rs.push(data[i]); gs.push(data[i + 1]); bs.push(data[i + 2]); }
      for (var x = 0; x < w; x += 2) { push(x, 0); push(x, h - 1); }
      for (var y = 0; y < h; y += 2) { push(0, y); push(w - 1, y); }
      rs.sort(function (a, b) { return a - b; }); gs.sort(function (a, b) { return a - b; }); bs.sort(function (a, b) { return a - b; });
      var br = rs[rs.length >> 1], bg = gs[gs.length >> 1], bb = bs[bs.length >> 1];
      var x0 = w, y0 = h, x1 = -1, y1 = -1, cnt = 0;
      for (var yy = 0; yy < h; yy += 2) for (var xx = 0; xx < w; xx += 2) {
        var i2 = (yy * w + xx) * 4;
        var dist = Math.abs(data[i2] - br) + Math.abs(data[i2 + 1] - bg) + Math.abs(data[i2 + 2] - bb);
        if (dist > 96) { cnt++; if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
      }
      if (x1 < 0) return full;
      var bw = x1 - x0 + 2, bh = y1 - y0 + 2, ratio = (bw * bh) / (w * h);
      if (ratio < 0.06 || ratio > 0.97 || bw < w * 0.15 || bh < h * 0.15) return full;
      var pad = Math.round(Math.min(bw, bh) * 0.02);
      var rx = Math.max(0, x0 - pad), ry = Math.max(0, y0 - pad), rw = Math.min(w - rx, bw + pad * 2), rh = Math.min(h - ry, bh + pad * 2);
      return { x: rx, y: ry, w: rw, h: rh };
    } catch (e) { return full; }
  }
  function borderColor(ctx, w, h) {
    try {
      var data = ctx.getImageData(0, 0, w, h).data;
      var rs = [], gs = [], bs = [];
      function push(px, py) { var i = (py * w + px) * 4; rs.push(data[i]); gs.push(data[i + 1]); bs.push(data[i + 2]); }
      for (var x = 0; x < w; x += 2) { push(x, 0); push(x, h - 1); }
      for (var y = 0; y < h; y += 2) { push(0, y); push(w - 1, y); }
      rs.sort(function (a, b) { return a - b; }); gs.sort(function (a, b) { return a - b; }); bs.sort(function (a, b) { return a - b; });
      return [rs[rs.length >> 1], gs[gs.length >> 1], bs[bs.length >> 1]];
    } catch (e) { return [255, 255, 255]; }
  }
  function rotateCanvas(src, deg, bg) {
    var rad = deg * Math.PI / 180;
    var w = src.width, h = src.height;
    var cw = Math.ceil(Math.abs(w * Math.cos(rad)) + Math.abs(h * Math.sin(rad)));
    var ch = Math.ceil(Math.abs(w * Math.sin(rad)) + Math.abs(h * Math.cos(rad)));
    var out = document.createElement('canvas'); out.width = cw; out.height = ch;
    var ctx = out.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = 'rgb(' + bg[0] + ',' + bg[1] + ',' + bg[2] + ')';
    ctx.fillRect(0, 0, cw, ch);
    ctx.translate(cw / 2, ch / 2); ctx.rotate(rad); ctx.drawImage(src, -w / 2, -h / 2);
    return out;
  }
  function photoHashes(img) {
    var mw = img.naturalWidth || img.width, mh = img.naturalHeight || img.height;
    var sc = Math.min(1, 480 / Math.max(mw, mh));
    var w = Math.max(32, Math.round(mw * sc)), h = Math.max(32, Math.round(mh * sc));
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var ctx = cv.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    var bg = borderColor(ctx, w, h);
    var angles = [0, 10, -10, 20, -20, 180];
    var all = [];
    function pushSet(src, box, t) {
      var hs = setOf(src, box.x, box.y, box.w, box.h);
      for (var i = 0; i < hs.length; i++) all.push({ h: hs[i], t: t });
    }
    pushSet(cv, { x: 0, y: 0, w: w, h: h }, 'frame');
    for (var ai = 0; ai < angles.length; ai++) {
      var src = angles[ai] === 0 ? cv : rotateCanvas(cv, angles[ai], bg);
      var sctx = src.getContext('2d', { willReadFrequently: true });
      var box = detectBox(sctx, src.width, src.height);
      pushSet(src, box, 'crop');
      var scales = [0.72, 0.5];
      for (var si = 0; si < scales.length; si++) {
        var s2 = scales[si];
        var cw = Math.round(box.w * s2), ch = Math.round(box.h * s2);
        if (cw < 16 || ch < 16) continue;
        pushSet(src, { x: box.x + Math.round((box.w - cw) / 2), y: box.y + Math.round((box.h - ch) / 2), w: cw, h: ch }, 'crop');
      }
    }
    return all;
  }
  function setOf(src, x, y, bw, bh) {
    var half = Math.floor(bw / 2);
    return [
      hashCanvas(regionCanvas(src, x, y, bw, bh)),
      hashCanvas(regionCanvas(src, x, y, half, bh)),
      hashCanvas(regionCanvas(src, x + half, y, bw - half, bh))
    ];
  }
  function hexToPair(h) { return [parseInt(h.slice(0, 8), 16) | 0, parseInt(h.slice(8, 16), 16) | 0]; }
  var PH = [];
  for (var fname in PHASH) { if (PHASH.hasOwnProperty(fname)) PH.push({ f: fname, h: PHASH[fname].map(hexToPair) }); }
  function popcount(x) { x = x - ((x >>> 1) & 0x55555555); x = (x & 0x33333333) + ((x >>> 2) & 0x33333333); return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24; }
  function ham(a, b) { return popcount((a[0] ^ b[0]) | 0) + popcount((a[1] ^ b[1]) | 0); }
  function matchPH(qh) {
    var q = qh.map(function (o) { return { h: hexToPair(o.h), t: o.t }; });
    var res = [];
    for (var i = 0; i < PH.length; i++) {
      var hh = PH[i].h, best = 65;
      for (var a = 0; a < q.length; a++) {
        var ca = q[a];
        var idxs = ca.t === 'frame' ? [0, 1, 2] : (hh.length > 3 ? [3, 4, 5] : [0, 1, 2]);
        if (ca.t !== 'frame' && hh.length > 7) idxs = idxs.concat([6, 7]);
        for (var k = 0; k < idxs.length; k++) { var d = ham(ca.h, hh[idxs[k]]); if (d < best) best = d; }
      }
      res.push({ f: PH[i].f, d: best });
    }
    res.sort(function (x, y) { return x.d - y.d; });
    return res;
  }
  function showPhotoResults(res, previewUrl) {
    var seen = {}, out = [], rank = {};
    for (var i = 0; i < res.length && out.length < 36; i++) {
      var c = fileCoin[res[i].f];
      if (!c || seen[c.id]) continue;
      seen[c.id] = 1; out.push(c); rank[c.id] = out.length;
    }
    state.mode = 'photo'; state.list = out; state.rank = rank; state.shown = 0; $('grid').innerHTML = '';
    var note = $('photoNote'); note.hidden = false;
    note.innerHTML = '<img class="pico" src="' + previewUrl + '" alt=""><span><strong>照片找币：</strong>已按目录图视觉相似度由高到低排出 ' + out.length + ' 个候选。视觉相似只能把同类型、同版式的币排在前面，各省所造或相近版别外观往往很接近，请点开候选逐一核对币面文字（省别、年号、面值）后再下结论。</span><button type="button" id="clearPhoto">清除照片结果</button>';
    $('clearPhoto').addEventListener('click', function () { $('photo').value = ''; run(); });
    loadMore(); updateStat();
  }
  function handlePhotoFile(file) {
    if (!file || !/^image\//.test(file.type)) { alert('请选择图片文件（jpg / png / webp 等）'); return; }
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      try { var res = matchPH(photoHashes(img)); showPhotoResults(res, url); }
      catch (e) { alert('图片处理失败：' + e.message); URL.revokeObjectURL(url); }
    };
    img.onerror = function () { alert('无法读取这张图片'); URL.revokeObjectURL(url); };
    img.src = url;
  }

  /* ---------- 事件绑定 ---------- */
  function syncHdr() { var h = document.querySelector('.top').offsetHeight; document.documentElement.style.setProperty('--hdrH', h + 'px'); }
  function init() {
    var chips = $('chips');
    chips.innerHTML = '<span class="lbl">热门俗称：</span>' + CHIPS.map(function (k) { return '<button type="button" class="chip" data-k="' + esc(k) + '">' + esc(k) + '</button>'; }).join('');
    chips.addEventListener('click', function (e) {
      var t = e.target.closest('.chip'); if (!t) return;
      $('q').value = t.dataset.k; run();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    buildSelects();
    $('footStat').textContent = '已收录 ' + (META.count || COINS.length) + ' 条目录条目，其中 ' + (META.withImage || 0) + ' 条含目录图，共 ' + (META.images || 0) + ' 张插图；覆盖：' + unique(COINS.map(function (c) { return c.country; })).join('、') + '。';

    $('btnSearch').addEventListener('click', run);
    $('q').addEventListener('keydown', function (e) { if (e.key === 'Enter') { run(); window.scrollTo({ top: 0, behavior: 'smooth' }); } });
    $('q').addEventListener('search', function () { run(); });
    $('fCountry').addEventListener('change', function () { state.country = this.value; fillPeriods(); run(); });
    $('fPeriod').addEventListener('change', function () { state.period = this.value; run(); });
    $('fMetal').addEventListener('change', function () { state.metal = this.value; run(); });
    $('fImg').addEventListener('change', function () { state.onlyImg = this.checked; run(); });
    $('more').addEventListener('click', loadMore);
    $('grid').addEventListener('click', function (e) {
      var card = e.target.closest('.card'); if (!card) return;
      var c = COINS.filter(function (x) { return x.id === card.dataset.id; })[0];
      if (c) showDetail(c);
    });
    $('photo').addEventListener('change', function () { if (this.files && this.files[0]) handlePhotoFile(this.files[0]); });
    document.addEventListener('dragover', function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types, 'Files') >= 0) e.preventDefault(); });
    document.addEventListener('drop', function (e) {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) { e.preventDefault(); handlePhotoFile(e.dataTransfer.files[0]); }
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { lb.classList.remove('open'); closeDetail(); }
    });
    window.addEventListener('resize', syncHdr);
    if (window.ResizeObserver) new ResizeObserver(syncHdr).observe(document.querySelector('.top'));
    syncHdr(); run();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
