// Prize Bond Checker BD — pure logic (no DOM). UMD-style export so Node unit
// tests can require() it and the browser can use the global `PBLogic`.
//
// Facts (verified 2026-11-28 against the official gazette on dpp.gov.bd,
// the Financial Express, the Daily Star and Bangladesh Bank's prize-bond FAQ):
//  - ৳100 prize bond; bond numbers run 0000001–1000000 (7 digits).
//  - Draws 4x a year: 31 Jan, 30 Apr, 31 Jul, 31 Oct.
//  - 46 prizes per series: 1st ৳600,000 x1, 2nd ৳325,000 x1,
//    3rd ৳100,000 x2, 4th ৳50,000 x2, 5th ৳10,000 x40.
//  - 20% tax is deducted at source from prize money (Income Tax Act 2023,
//    section 118, per the gazette). A prize unclaimed for 2 years lapses.
//  - A bond bought less than 2 months before a draw is not eligible for it.
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PBLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var FACE_VALUE = 100;
  var TAX_RATE = 0.20; // 20% deducted at source
  var CLAIM_YEARS = 2;
  var ELIGIBILITY_MONTHS = 2;

  var PRIZE_TIERS = [
    { key: 'first',  amount: 600000, count: 1 },
    { key: 'second', amount: 325000, count: 1 },
    { key: 'third',  amount: 100000, count: 2 },
    { key: 'fourth', amount: 50000,  count: 2 },
    { key: 'fifth',  amount: 10000,  count: 40 },
  ];
  var TIER_KEYS = PRIZE_TIERS.map(function (t) { return t.key; });
  var DRAW_DATES = [ // month (1-based), day — the four fixed draw dates
    { m: 1, d: 31 }, { m: 4, d: 30 }, { m: 7, d: 31 }, { m: 10, d: 31 },
  ];

  // ---------- dates ----------
  function isValidDateStr(s) {
    if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
    var y = +s.slice(0, 4), m = +s.slice(5, 7), d = +s.slice(8, 10);
    if (m < 1 || m > 12 || d < 1 || d > 31) return false;
    var dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
  }

  function parseUTC(s) { // "YYYY-MM-DD" -> Date at UTC midnight
    return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10)));
  }

  function toISODate(dt) { // Date -> "YYYY-MM-DD" (UTC fields)
    function p(n) { return (n < 10 ? '0' : '') + n; }
    return dt.getUTCFullYear() + '-' + p(dt.getUTCMonth() + 1) + '-' + p(dt.getUTCDate());
  }

  function addDays(s, n) {
    var dt = parseUTC(s);
    dt.setUTCDate(dt.getUTCDate() + n);
    return toISODate(dt);
  }

  function daysBetween(a, b) { // b - a, in whole days
    return Math.round((parseUTC(b) - parseUTC(a)) / 86400000);
  }

  function addYears(s, n) { // clamps Feb 29 -> Feb 28 when target year is not leap
    var dt = parseUTC(s);
    var y = dt.getUTCFullYear() + n, m = dt.getUTCMonth(), d = dt.getUTCDate();
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return toISODate(new Date(Date.UTC(y, m, Math.min(d, last))));
  }

  function addMonths(s, n) { // calendar months, clamps day to month length
    var dt = parseUTC(s);
    var total = dt.getUTCFullYear() * 12 + dt.getUTCMonth() + n;
    var y = Math.floor(total / 12), m = total % 12;
    var last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    return toISODate(new Date(Date.UTC(y, m, Math.min(dt.getUTCDate(), last))));
  }

  function todayISO(asof) { // asof: optional "YYYY-MM-DD" override (tests / ?asof=)
    if (asof && isValidDateStr(asof)) return asof;
    var now = new Date();
    return now.getFullYear() + '-' +
      String(now.getMonth() + 1).padStart(2, '0') + '-' +
      String(now.getDate()).padStart(2, '0');
  }

  // ---------- bond numbers ----------
  var BN_DIGITS_RE = /[০১২৩৪৫৬৭৮৯]/g;
  var BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function asciiDigits(s) {
    return String(s).replace(BN_DIGITS_RE, function (d) { return String(BN_DIGITS.indexOf(d)); });
  }

  // Accepts 1-7 digits (leading zeros optional; Bengali digits accepted) and
  // normalises to 7 digits. Returns the normalised 7-digit string, or null.
  // Valid range: 0000001 .. 1000000 (0000000 is not a bond number).
  function parseBondNumber(raw) {
    if (raw === null || raw === undefined) return null;
    var s = asciiDigits(String(raw).trim());
    if (!/^\d{1,7}$/.test(s)) return null;
    var n = parseInt(s, 10);
    if (n < 1 || n > 1000000) return null;
    return ('0000000' + n).slice(-7);
  }

  function isValidBondNumber(raw) { return parseBondNumber(raw) !== null; }

  // Split a pasted blob on commas / whitespace / newlines and classify each
  // token against the numbers already held. Returns
  // { added: [7-digit strings, new + unique], duplicates: [raw tokens already
  //   held or repeated in the blob], invalid: [raw tokens that are not numbers] }
  function parseBulkBonds(text, existingNumbers) {
    var held = {};
    (existingNumbers || []).forEach(function (n) { held[n] = true; });
    var added = [], duplicates = [], invalid = [];
    var seen = {};
    String(text || '').split(/[\s,;]+/).forEach(function (tok) {
      if (!tok) return;
      var norm = parseBondNumber(tok);
      if (norm === null) { invalid.push(tok); return; }
      if (held[norm] || seen[norm]) { duplicates.push(tok); return; }
      seen[norm] = true;
      added.push(norm);
    });
    return { added: added, duplicates: duplicates, invalid: invalid };
  }

  // ---------- series ----------
  function isValidSeries(s) {
    if (s === null || s === undefined || s === '') return true; // optional
    return typeof s === 'string' && s.trim().length > 0 && s.trim().length <= 10;
  }

  // ---------- draws ----------
  // draw = { no: int, date: "YYYY-MM-DD",
  //          winners: { first: [n], second: [n], third: [n,n],
  //                     fourth: [n,n], fifth: [n x 40] } }
  // validateDraw returns { ok: true } or { ok: false, error: 'key' } where
  // error is a short machine key the UI maps to a message.
  function validateDraw(draw) {
    if (!draw || typeof draw !== 'object') return { ok: false, error: 'bad-draw' };
    if (!Number.isInteger(draw.no) || draw.no < 1 || draw.no > 9999) {
      return { ok: false, error: 'bad-draw-no' };
    }
    if (!isValidDateStr(draw.date)) return { ok: false, error: 'bad-date' };
    if (!draw.winners || typeof draw.winners !== 'object') {
      return { ok: false, error: 'bad-winners' };
    }
    var seen = {};
    for (var i = 0; i < PRIZE_TIERS.length; i++) {
      var tier = PRIZE_TIERS[i];
      var list = draw.winners[tier.key];
      if (!Array.isArray(list)) return { ok: false, error: 'bad-winners' };
      if (list.length !== tier.count) {
        return { ok: false, error: 'wrong-count-' + tier.key };
      }
      for (var j = 0; j < list.length; j++) {
        var norm = parseBondNumber(list[j]);
        if (norm === null) return { ok: false, error: 'bad-number-' + tier.key };
        if (seen[norm]) return { ok: false, error: 'duplicate-number' };
        seen[norm] = true;
      }
    }
    return { ok: true };
  }

  // Parse one tier textarea (numbers separated by comma / space / newline).
  // Returns { numbers: [normalised], invalid: [raw tokens] }.
  function parseTierInput(text) {
    var numbers = [], invalid = [];
    String(text || '').split(/[\s,;]+/).forEach(function (tok) {
      if (!tok) return;
      var norm = parseBondNumber(tok);
      if (norm === null) invalid.push(tok);
      else numbers.push(norm);
    });
    return { numbers: numbers, invalid: invalid };
  }

  // ---------- money ----------
  function taxFor(amount) { return Math.round(amount * TAX_RATE); }
  function netFor(amount) { return amount - taxFor(amount); }

  // Indian grouping: 6,00,000 / 1,25,000 / 10,000 (last 3, then pairs).
  function groupIndian(n) {
    var s = String(Math.abs(Math.round(n)));
    if (s.length <= 3) return (n < 0 ? '-' : '') + s;
    var tail = s.slice(-3), head = s.slice(0, -3);
    var parts = [];
    while (head.length > 2) { parts.unshift(head.slice(-2)); head = head.slice(0, -2); }
    if (head) parts.unshift(head);
    return (n < 0 ? '-' : '') + parts.join(',') + ',' + tail;
  }

  function formatTaka(n) { return '\u09F3' + groupIndian(n); }

  // ---------- win checking ----------
  // bonds: [{ number, series, bought }] ; draw: validated draw object.
  // Returns wins: [{ bondNumber, series, tier, gross, tax, net,
  //   claimBy, expired, eligible }] sorted best prize first.
  // A win counts only when the bond's number matches a winner number. The
  // same number wins in every series, so series never blocks a match.
  // `eligible` is false only when a bought date is recorded and it is less
  // than 2 months before the draw (the bond could not have been in the draw);
  // such a match is still listed but flagged, never silently hidden.
  function checkDraw(bonds, draw, asof) {
    var today = todayISO(asof);
    var winMap = {};
    PRIZE_TIERS.forEach(function (tier) {
      (draw.winners[tier.key] || []).forEach(function (num) {
        winMap[num] = tier;
      });
    });
    var claimBy = addYears(draw.date, CLAIM_YEARS);
    var cutoff = addMonths(draw.date, -ELIGIBILITY_MONTHS);
    var wins = [];
    (bonds || []).forEach(function (b) {
      var tier = winMap[b.number];
      if (!tier) return;
      var eligible = true;
      if (b.bought && isValidDateStr(b.bought)) {
        eligible = daysBetween(b.bought, cutoff) >= 0;
      }
      wins.push({
        bondNumber: b.number,
        series: b.series || '',
        tier: tier.key,
        gross: tier.amount,
        tax: taxFor(tier.amount),
        net: netFor(tier.amount),
        claimBy: claimBy,
        expired: daysBetween(today, claimBy) < 0,
        eligible: eligible,
      });
    });
    wins.sort(function (a, b) { return b.gross - a.gross; });
    return wins;
  }

  // All wins across all saved draws (each draw checked against all bonds).
  function checkAllDraws(bonds, draws, asof) {
    var all = [];
    (draws || []).forEach(function (d) {
      checkDraw(bonds, d, asof).forEach(function (w) {
        w.drawNo = d.no;
        w.drawDate = d.date;
        all.push(w);
      });
    });
    all.sort(function (a, b) {
      if (a.drawDate !== b.drawDate) return a.drawDate < b.drawDate ? 1 : -1;
      return b.gross - a.gross;
    });
    return all;
  }

  // ---------- dashboard ----------
  function totals(bonds, draws, asof) {
    var wins = checkAllDraws(bonds, draws, asof);
    var gross = 0, net = 0, liveWins = 0;
    wins.forEach(function (w) {
      if (w.eligible && !w.expired) { gross += w.gross; net += w.net; liveWins++; }
    });
    return {
      bondCount: (bonds || []).length,
      faceValue: (bonds || []).length * FACE_VALUE,
      drawCount: (draws || []).length,
      winCount: wins.length,
      liveWinCount: liveWins,
      totalGross: gross,
      totalNet: net,
    };
  }

  // Next scheduled draw date on/after `from` ("YYYY-MM-DD").
  function nextDrawDate(from) {
    var f = isValidDateStr(from) ? from : todayISO();
    var y = +f.slice(0, 4);
    for (var yy = y; yy <= y + 1; yy++) {
      for (var i = 0; i < DRAW_DATES.length; i++) {
        var cand = yy + '-' + String(DRAW_DATES[i].m).padStart(2, '0') + '-' +
          String(DRAW_DATES[i].d).padStart(2, '0');
        if (cand >= f) return cand;
      }
    }
    return (y + 2) + '-01-31';
  }

  function isDrawDate(iso) {
    if (!isValidDateStr(iso)) return false;
    var m = +iso.slice(5, 7), d = +iso.slice(8, 10);
    return DRAW_DATES.some(function (x) { return x.m === m && x.d === d; });
  }

  // ---------- import validation ----------
  function validateBond(b) {
    if (!b || typeof b !== 'object') return false;
    if (parseBondNumber(b.number) === null) return false;
    if (!isValidSeries(b.series)) return false;
    if (b.bought !== null && b.bought !== undefined && b.bought !== '' &&
        !isValidDateStr(b.bought)) return false;
    return true;
  }

  function validateImport(data) {
    if (!data || typeof data !== 'object') return { ok: false, error: 'bad-file' };
    if (data.app !== 'prize-bond-bd' || data.version !== 1) {
      return { ok: false, error: 'bad-file' };
    }
    if (!Array.isArray(data.bonds) || !Array.isArray(data.draws)) {
      return { ok: false, error: 'bad-file' };
    }
    var seen = {};
    for (var i = 0; i < data.bonds.length; i++) {
      var b = data.bonds[i];
      if (!validateBond(b)) return { ok: false, error: 'bad-bond' };
      var norm = parseBondNumber(b.number);
      if (seen[norm]) return { ok: false, error: 'duplicate-bond' };
      seen[norm] = true;
    }
    for (var j = 0; j < data.draws.length; j++) {
      var v = validateDraw(data.draws[j]);
      if (!v.ok) return { ok: false, error: 'bad-draw' };
    }
    var drawNos = {};
    for (var k = 0; k < data.draws.length; k++) {
      if (drawNos[data.draws[k].no]) return { ok: false, error: 'duplicate-draw' };
      drawNos[data.draws[k].no] = true;
    }
    return { ok: true };
  }

  return {
    FACE_VALUE: FACE_VALUE,
    TAX_RATE: TAX_RATE,
    CLAIM_YEARS: CLAIM_YEARS,
    PRIZE_TIERS: PRIZE_TIERS,
    TIER_KEYS: TIER_KEYS,
    DRAW_DATES: DRAW_DATES,
    isValidDateStr: isValidDateStr,
    parseUTC: parseUTC,
    toISODate: toISODate,
    addDays: addDays,
    daysBetween: daysBetween,
    addYears: addYears,
    addMonths: addMonths,
    todayISO: todayISO,
    parseBondNumber: parseBondNumber,
    isValidBondNumber: isValidBondNumber,
    parseBulkBonds: parseBulkBonds,
    isValidSeries: isValidSeries,
    validateDraw: validateDraw,
    parseTierInput: parseTierInput,
    taxFor: taxFor,
    netFor: netFor,
    groupIndian: groupIndian,
    formatTaka: formatTaka,
    checkDraw: checkDraw,
    checkAllDraws: checkAllDraws,
    totals: totals,
    nextDrawDate: nextDrawDate,
    isDrawDate: isDrawDate,
    validateBond: validateBond,
    validateImport: validateImport,
  };
});
