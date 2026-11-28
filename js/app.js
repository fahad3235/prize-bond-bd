// Prize Bond Checker BD — DOM app. All state in localStorage, zero network.
'use strict';
(function () {
  var L = window.PBLogic;
  var I = window.PBI18n;
  var KEY = 'prizeBondBD.v1';

  var params = new URLSearchParams(location.search);
  var ASOF = params.get('asof') || null;
  var TODAY = L.todayISO(ASOF);

  function defaultState() {
    return { app: 'prize-bond-bd', version: 1, lang: 'en', bonds: [], draws: [] };
  }
  var state = defaultState();
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.app === 'prize-bond-bd') {
        state = parsed;
        if (!Array.isArray(state.bonds)) state.bonds = [];
        if (!Array.isArray(state.draws)) state.draws = [];
        if (state.lang !== 'bn' && state.lang !== 'en') state.lang = 'en';
      }
    }
  } catch (e) { state = defaultState(); }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
  }
  function lang() { return state.lang; }
  function t(key, vars) { return I.t(key, lang(), vars); }
  function fmtMoney(n) {
    return lang() === 'bn'
      ? '\u09F3' + I.toBnDigits(L.groupIndian(n))
      : L.formatTaka(n);
  }
  function fmtNum(n) { return I.locNum(n, lang()); }
  function fmtDate(iso) { return I.shortDate(iso, lang()) + ' ' + I.locNum(iso.slice(0, 4), lang()); }

  function $(id) { return document.getElementById(id); }
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }
  var toastTimer = null;
  function toast(msg) {
    var toastEl = $('toast');
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2600);
  }
  function uid(prefix) {
    return prefix + '-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e6).toString(36);
  }
  function esc(s) { return String(s); } // textContent is used everywhere; no HTML injection.

  // ---------- i18n ----------
  function applyI18n() {
    document.documentElement.lang = lang() === 'bn' ? 'bn' : 'en';
    document.querySelectorAll('[data-i18n]').forEach(function (n) {
      n.textContent = t(n.getAttribute('data-i18n'));
    });
    document.querySelectorAll('[data-i18n-ph]').forEach(function (n) {
      n.setAttribute('placeholder', t(n.getAttribute('data-i18n-ph')));
    });
    $('lang-btn').textContent = t('lang.btn');
  }

  // ---------- tabs ----------
  document.querySelectorAll('.tab-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      document.querySelectorAll('.tab-btn').forEach(function (b) { b.classList.remove('active'); });
      document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.remove('active'); });
      btn.classList.add('active');
      $('panel-' + btn.getAttribute('data-tab')).classList.add('active');
    });
  });
  $('lang-btn').addEventListener('click', function () {
    state.lang = lang() === 'en' ? 'bn' : 'en';
    save();
    renderAll();
  });

  // ---------- dashboard ----------
  function renderDashboard() {
    var tot = L.totals(state.bonds, state.draws, ASOF);
    $('stat-bonds').textContent = fmtNum(tot.bondCount);
    $('stat-face').textContent = fmtMoney(tot.faceValue);
    $('stat-draws').textContent = fmtNum(tot.drawCount);
    $('stat-wins').textContent = fmtNum(tot.liveWinCount);
    $('stat-net').textContent = fmtMoney(tot.totalNet);

    var nd = L.nextDrawDate(TODAY);
    $('nd-date').textContent = fmtDate(nd);
    if (nd === TODAY) {
      $('nd-in').textContent = t('nextdraw.today');
    } else {
      $('nd-in').textContent = t('nextdraw.in', { n: fmtNum(L.daysBetween(TODAY, nd)) });
    }

    var wins = L.checkAllDraws(state.bonds, state.draws, ASOF);
    var list = $('wins-list');
    list.innerHTML = '';
    if (!wins.length) {
      list.appendChild(el('p', 'empty', t('wins.empty')));
      return;
    }
    wins.forEach(function (w) { list.appendChild(winRow(w, true)); });
  }

  function winRow(w, showDraw) {
    var row = el('div', 'win-row');
    var top = el('div', 'top');
    top.appendChild(el('span', 'tier', I.tierName(w.tier, lang())));
    top.appendChild(el('span', 'num', w.bondNumber));
    if (w.series) top.appendChild(el('span', 'muted small', w.series));
    if (showDraw) {
      top.appendChild(el('span', 'muted small',
        t('draws.result.title', { no: fmtNum(w.drawNo), date: fmtDate(w.drawDate) })));
    }
    if (w.expired) top.appendChild(el('span', 'badge expired', t('wins.expired')));
    if (!w.eligible) top.appendChild(el('span', 'badge flag', t('wins.noteligible')));
    row.appendChild(top);
    var amounts = el('div', 'amounts');
    amounts.appendChild(el('span', null, t('wins.gross') + ': '));
    amounts.lastChild.appendChild(el('b', null, fmtMoney(w.gross)));
    amounts.appendChild(el('span', null, t('wins.tax') + ': '));
    amounts.lastChild.appendChild(el('b', null, fmtMoney(w.tax)));
    amounts.appendChild(el('span', null, t('wins.net') + ': '));
    amounts.lastChild.appendChild(el('b', null, fmtMoney(w.net)));
    row.appendChild(amounts);
    row.appendChild(el('div', 'claim',
      t('wins.claimby') + ': ' + fmtDate(w.claimBy)));
    return row;
  }

  function renderPrizeTable() {
    var body = $('prize-body');
    body.innerHTML = '';
    var total = 0;
    L.PRIZE_TIERS.forEach(function (tier) {
      total += tier.amount * tier.count;
      var tr = document.createElement('tr');
      tr.appendChild(el('td', null, I.tierName(tier.key, lang())));
      tr.appendChild(el('td', 'num', fmtMoney(tier.amount)));
      tr.appendChild(el('td', 'num', fmtNum(tier.count)));
      tr.appendChild(el('td', 'num', fmtMoney(L.netFor(tier.amount))));
      body.appendChild(tr);
    });
    var tr = document.createElement('tr');
    tr.className = 'total';
    tr.appendChild(el('td', null, lang() === 'bn' ? 'মোট' : 'Total'));
    tr.appendChild(el('td', 'num', fmtMoney(total)));
    tr.appendChild(el('td', 'num', fmtNum(46)));
    tr.appendChild(el('td', 'num', '—'));
    body.appendChild(tr);
  }

  // ---------- bonds ----------
  function bondByNumber(num) {
    return state.bonds.find(function (b) { return b.number === num; });
  }

  function renderBonds() {
    var q = ($('bond-search').value || '').trim().toLowerCase();
    var list = $('bond-list');
    list.innerHTML = '';
    var bonds = state.bonds.slice().sort(function (a, b) {
      return a.number < b.number ? -1 : 1;
    });
    var shown = bonds.filter(function (b) {
      if (!q) return true;
      return b.number.indexOf(q) !== -1 ||
        (b.series || '').toLowerCase().indexOf(q) !== -1;
    });
    if (!shown.length) {
      list.appendChild(el('p', 'empty',
        state.bonds.length ? t('bonds.empty') : t('bonds.empty')));
      return;
    }
    shown.forEach(function (b) {
      var row = el('div', 'bond-row');
      row.appendChild(el('span', 'num', b.number));
      var meta = el('div', 'meta');
      meta.appendChild(document.createTextNode(
        (b.series ? b.series : t('bonds.series.none')) + ' · ' +
        (b.bought ? fmtDate(b.bought) : t('bonds.bought.none'))));
      row.appendChild(meta);
      var del = el('button', 'btn-ghost btn-small', t('bonds.delete'));
      del.type = 'button';
      del.setAttribute('data-del-bond', b.id);
      del.addEventListener('click', function () {
        if (!window.confirm(t('common.confirm.delete'))) return;
        state.bonds = state.bonds.filter(function (x) { return x.id !== b.id; });
        save();
        renderAll();
      });
      row.appendChild(del);
      list.appendChild(row);
    });
  }

  $('bond-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('bond-error');
    err.textContent = '';
    var num = L.parseBondNumber($('bond-number').value);
    if (num === null) { err.textContent = t('err.bond'); return; }
    if (bondByNumber(num)) { err.textContent = t('err.bond.dup'); return; }
    var series = $('bond-series').value.trim();
    if (!L.isValidSeries(series)) { err.textContent = t('err.series'); return; }
    var bought = $('bond-bought').value || null;
    if (bought && !L.isValidDateStr(bought)) { err.textContent = t('err.drawdate'); return; }
    if (bought && bought > TODAY) { err.textContent = t('err.bought.future'); return; }
    state.bonds.push({ id: uid('b'), number: num, series: series, bought: bought });
    save();
    $('bond-number').value = '';
    $('bond-series').value = '';
    $('bond-bought').value = '';
    renderAll();
    toast(t('bonds.bulk.ok', { n: fmtNum(1) }));
  });

  $('bulk-btn').addEventListener('click', function () {
    var msg = $('bulk-msg'), err = $('bulk-error');
    msg.textContent = '';
    err.textContent = '';
    var res = L.parseBulkBonds($('bulk-text').value,
      state.bonds.map(function (b) { return b.number; }));
    if (!res.added.length) {
      err.textContent = t('bonds.bulk.none');
      return;
    }
    res.added.forEach(function (num) {
      state.bonds.push({ id: uid('b'), number: num, series: '', bought: null });
    });
    save();
    $('bulk-text').value = '';
    var parts = [t('bonds.bulk.ok', { n: fmtNum(res.added.length) })];
    if (res.duplicates.length) parts.push(t('bonds.bulk.dup', { n: fmtNum(res.duplicates.length) }));
    if (res.invalid.length) parts.push(t('bonds.bulk.bad', { n: fmtNum(res.invalid.length) }));
    msg.textContent = parts.join(' ');
    renderAll();
  });

  $('bond-search').addEventListener('input', renderBonds);

  // ---------- draws ----------
  function buildTierFields() {
    var wrap = $('tier-fields');
    wrap.innerHTML = '';
    L.PRIZE_TIERS.forEach(function (tier) {
      var field = el('div', 'field grow');
      var label = el('label', null,
        t('draws.tier', { tier: I.tierName(tier.key, lang()), count: fmtNum(tier.count) }));
      label.setAttribute('for', 'tier-' + tier.key);
      var ta = document.createElement('textarea');
      ta.id = 'tier-' + tier.key;
      ta.setAttribute('data-i18n-ph', 'draws.tier.hint');
      ta.setAttribute('placeholder', t('draws.tier.hint'));
      field.appendChild(label);
      field.appendChild(ta);
      wrap.appendChild(field);
    });
  }

  $('draw-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('draw-error');
    err.textContent = '';
    var noRaw = $('draw-no').value.trim();
    var noAscii = String(noRaw).replace(/[০১২৩৪৫৬৭৮৯]/g, function (d) {
      return String('০১২৩৪৫৬৭৮৯'.indexOf(d));
    });
    var no = /^\d+$/.test(noAscii) ? parseInt(noAscii, 10) : NaN;
    if (!Number.isInteger(no) || no < 1 || no > 9999) { err.textContent = t('err.drawno'); return; }
    if (state.draws.some(function (d) { return d.no === no; })) {
      err.textContent = t('err.drawno.dup');
      return;
    }
    var date = $('draw-date').value;
    if (!L.isValidDateStr(date)) { err.textContent = t('err.drawdate'); return; }
    if (date > TODAY) { err.textContent = t('err.drawdate.future'); return; }

    var winners = {};
    for (var i = 0; i < L.PRIZE_TIERS.length; i++) {
      var tier = L.PRIZE_TIERS[i];
      var parsed = L.parseTierInput($('tier-' + tier.key).value);
      if (parsed.invalid.length) {
        err.textContent = t('err.tier.bad', {
          tier: I.tierName(tier.key, lang()), bad: esc(parsed.invalid[0]),
        });
        return;
      }
      if (parsed.numbers.length !== tier.count) {
        err.textContent = t('err.tier.count', {
          tier: I.tierName(tier.key, lang()),
          count: fmtNum(tier.count), got: fmtNum(parsed.numbers.length),
        });
        return;
      }
      winners[tier.key] = parsed.numbers;
    }
    var draw = { id: uid('d'), no: no, date: date, winners: winners };
    var v = L.validateDraw(draw);
    if (!v.ok) {
      if (v.error === 'duplicate-number') {
        // find the repeated number for the message
        var seen = {}, dup = '';
        L.TIER_KEYS.forEach(function (k) {
          winners[k].forEach(function (n) {
            if (seen[n]) dup = n;
            seen[n] = true;
          });
        });
        err.textContent = t('err.tier.dup', { num: dup });
      } else {
        err.textContent = t('err.drawdate');
      }
      return;
    }
    state.draws.push(draw);
    save();
    $('draw-no').value = '';
    $('draw-date').value = '';
    L.PRIZE_TIERS.forEach(function (tier) { $('tier-' + tier.key).value = ''; });
    renderAll();
    toast(t('draws.result.title', { no: fmtNum(no), date: fmtDate(date) }));
  });

  function renderDraws() {
    var list = $('draw-list');
    list.innerHTML = '';
    if (!state.draws.length) {
      list.appendChild(el('p', 'empty', t('draws.empty')));
      return;
    }
    var draws = state.draws.slice().sort(function (a, b) {
      return a.date < b.date ? 1 : -1;
    });
    draws.forEach(function (d) {
      var row = el('div', 'draw-row');
      var head = el('div', 'head');
      head.appendChild(el('span', 't', t('draws.result.title', { no: fmtNum(d.no), date: fmtDate(d.date) })));
      var wins = L.checkDraw(state.bonds, d, ASOF);
      var liveWins = wins.filter(function (w) { return w.eligible && !w.expired; }).length;
      var badge = el('span', 'badge ' + (liveWins ? 'win' : 'nowin'),
        liveWins ? t('draws.wins', { n: fmtNum(liveWins) }) : t('draws.nowins'));
      head.appendChild(badge);
      head.appendChild(el('span', 'spacer'));
      var del = el('button', 'btn-ghost btn-small', t('draws.delete'));
      del.type = 'button';
      del.addEventListener('click', function () {
        if (!window.confirm(t('common.confirm.delete'))) return;
        state.draws = state.draws.filter(function (x) { return x.id !== d.id; });
        save();
        renderAll();
      });
      head.appendChild(del);
      row.appendChild(head);
      var res = el('div', 'result');
      if (!wins.length) {
        res.appendChild(el('p', 'muted small', t('draws.nowins')));
      } else {
        wins.forEach(function (w) {
          w.drawNo = d.no;
          w.drawDate = d.date;
          res.appendChild(winRow(w, false));
        });
      }
      row.appendChild(res);
      list.appendChild(row);
    });
  }

  // ---------- data ----------
  $('export-btn').addEventListener('click', function () {
    var blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'prize-bond-bd-export-' + TODAY + '.json';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    toast(t('data.exported'));
  });

  $('import-file').addEventListener('change', function () {
    var file = $('import-file').files && $('import-file').files[0];
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var msg = $('data-msg'), err = $('data-error');
      msg.textContent = '';
      err.textContent = '';
      try {
        var data = JSON.parse(reader.result);
        var v = L.validateImport(data);
        if (!v.ok) throw new Error('invalid');
        state = {
          app: 'prize-bond-bd', version: 1,
          lang: data.lang === 'bn' ? 'bn' : 'en',
          bonds: data.bonds.map(function (b) {
            return {
              id: uid('b'), number: L.parseBondNumber(b.number),
              series: (b.series || '').trim(), bought: b.bought || null,
            };
          }),
          draws: data.draws.map(function (d) {
            return { id: uid('d'), no: d.no, date: d.date, winners: d.winners };
          }),
        };
        save();
        renderAll();
        msg.textContent = t('data.imported', {
          b: fmtNum(state.bonds.length), d: fmtNum(state.draws.length),
        });
      } catch (e2) {
        err.textContent = t('data.badimport');
      }
      $('import-file').value = '';
    };
    reader.readAsText(file);
  });

  $('erase-btn').addEventListener('click', function () {
    var answer = window.prompt(t('data.erase.prompt'));
    var msg = $('data-msg'), err = $('data-error');
    msg.textContent = '';
    err.textContent = '';
    if (answer === 'DELETE') {
      state = defaultState();
      state.lang = lang();
      save();
      renderAll();
      msg.textContent = t('data.erased');
    } else {
      msg.textContent = t('data.erase.kept');
    }
  });

  // ---------- render all ----------
  function renderAll() {
    applyI18n();
    renderPrizeTable();
    buildTierFields();
    renderDashboard();
    renderBonds();
    renderDraws();
  }

  renderAll();
})();
