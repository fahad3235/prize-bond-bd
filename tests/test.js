// Prize Bond Checker BD — Node unit tests for js/logic.js + js/i18n.js.
// Run from the project root:  node tests/test.js
// Exits non-zero if any check fails.
'use strict';
const L = require('../js/logic.js');
const I = require('../js/i18n.js');

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}

// ---- dates ----
check('valid date accepted', L.isValidDateStr('2026-11-28'));
check('2026-02-30 rejected', !L.isValidDateStr('2026-02-30'));
check('2028-02-29 accepted (leap)', L.isValidDateStr('2028-02-29'));
check('2026-13-01 rejected', !L.isValidDateStr('2026-13-01'));
check('short string rejected', !L.isValidDateStr('2026-1-5'));
check('non-string rejected', !L.isValidDateStr(null) && !L.isValidDateStr(20261128));
check('addDays +1', L.addDays('2026-11-28', 1) === '2026-11-29');
check('addDays -1 across month', L.addDays('2026-11-01', -1) === '2026-10-31');
check('daysBetween 7', L.daysBetween('2026-11-21', '2026-11-28') === 7);
check('addYears 2 (claim window)', L.addYears('2026-04-30', 2) === '2028-04-30');
check('addYears clamps Feb 29', L.addYears('2028-02-29', 1) === '2029-02-28');
check('addMonths -2 (eligibility cutoff)', L.addMonths('2027-01-31', -2) === '2026-11-30');
check('addMonths clamps Jan 31 -1', L.addMonths('2027-01-31', -1) === '2026-12-31');
check('addMonths Mar 31 -1 clamps Feb 28', L.addMonths('2027-03-31', -1) === '2027-02-28');

// ---- bond numbers ----
check('7-digit accepted', L.parseBondNumber('0123456') === '0123456');
check('1,000,000 accepted', L.parseBondNumber('1000000') === '1000000');
check('0000001 accepted', L.parseBondNumber('0000001') === '0000001');
check('0000000 rejected', L.parseBondNumber('0000000') === null);
check('1000001 rejected', L.parseBondNumber('1000001') === null);
check('short number padded', L.parseBondNumber('12345') === '0012345');
check('single digit padded', L.parseBondNumber('7') === '0000007');
check('letters rejected', L.parseBondNumber('01234ab') === null);
check('8 digits rejected', L.parseBondNumber('01234567') === null);
check('empty rejected', L.parseBondNumber('') === null);
check('null rejected', L.parseBondNumber(null) === null);
check('Bengali digits accepted', L.parseBondNumber('০১২৩৪৫৬') === '0123456');
check('spaces trimmed', L.parseBondNumber('  0123456  ') === '0123456');

// ---- bulk parse ----
var bulk = L.parseBulkBonds('0123456, 0234567\n0345678 0123456 bad 0000000', ['0234567']);
check('bulk added 2 new', bulk.added.length === 2 && bulk.added[0] === '0123456' && bulk.added[1] === '0345678', JSON.stringify(bulk));
check('bulk duplicates 2 (repeat + held)', bulk.duplicates.length === 2, JSON.stringify(bulk));
check('bulk invalid 2', bulk.invalid.length === 2, JSON.stringify(bulk));
check('bulk empty', L.parseBulkBonds('', []).added.length === 0);
check('bulk Bengali digits', L.parseBulkBonds('০১২৩৪৫৬', []).added[0] === '0123456');

// ---- series ----
check('empty series ok', L.isValidSeries(''));
check('null series ok', L.isValidSeries(null));
check('10-char series ok', L.isValidSeries('ABCDEFGHIJ'));
check('11-char series rejected', !L.isValidSeries('ABCDEFGHIJK'));

// ---- prize tiers (verified against the official gazette) ----
check('5 tiers', L.PRIZE_TIERS.length === 5);
check('46 prizes per series', L.PRIZE_TIERS.reduce((s, t) => s + t.count, 0) === 46);
check('total prize money 16,25,000', L.PRIZE_TIERS.reduce((s, t) => s + t.amount * t.count, 0) === 1625000);
check('1st prize 600,000 x1', L.PRIZE_TIERS[0].amount === 600000 && L.PRIZE_TIERS[0].count === 1);
check('2nd prize 325,000 x1', L.PRIZE_TIERS[1].amount === 325000 && L.PRIZE_TIERS[1].count === 1);
check('3rd prize 100,000 x2', L.PRIZE_TIERS[2].amount === 100000 && L.PRIZE_TIERS[2].count === 2);
check('4th prize 50,000 x2', L.PRIZE_TIERS[3].amount === 50000 && L.PRIZE_TIERS[3].count === 2);
check('5th prize 10,000 x40', L.PRIZE_TIERS[4].amount === 10000 && L.PRIZE_TIERS[4].count === 40);

// ---- tax (20% at source) ----
check('tax 600,000 -> 120,000', L.taxFor(600000) === 120000);
check('net 600,000 -> 480,000', L.netFor(600000) === 480000);
check('tax 325,000 -> 65,000', L.taxFor(325000) === 65000);
check('net 325,000 -> 260,000', L.netFor(325000) === 260000);
check('tax 100,000 -> 20,000', L.taxFor(100000) === 20000);
check('net 100,000 -> 80,000', L.netFor(100000) === 80000);
check('tax 50,000 -> 10,000', L.taxFor(50000) === 10000);
check('net 50,000 -> 40,000', L.netFor(50000) === 40000);
check('tax 10,000 -> 2,000', L.taxFor(10000) === 2000);
check('net 10,000 -> 8,000', L.netFor(10000) === 8000);

// ---- Indian grouping + taka format ----
check('group 600000 -> 6,00,000', L.groupIndian(600000) === '6,00,000');
check('group 1665000 -> 16,65,000', L.groupIndian(1665000) === '16,65,000');
check('group 10000 -> 10,000', L.groupIndian(10000) === '10,000');
check('group 100 -> 100', L.groupIndian(100) === '100');
check('group 125000 -> 1,25,000', L.groupIndian(125000) === '1,25,000');
check('formatTaka 600000', L.formatTaka(600000) === '\u09F3600,000'.replace('600,000', '6,00,000'));

// ---- next draw date ----
check('next draw after 2026-11-28 is 2027-01-31', L.nextDrawDate('2026-11-28') === '2027-01-31');
check('next draw on 2027-01-31 is itself', L.nextDrawDate('2027-01-31') === '2027-01-31');
check('next draw after 2027-02-01 is 2027-04-30', L.nextDrawDate('2027-02-01') === '2027-04-30');
check('next draw after 2027-04-30 is itself', L.nextDrawDate('2027-04-30') === '2027-04-30');
check('next draw after 2027-05-01 is 2027-07-31', L.nextDrawDate('2027-05-01') === '2027-07-31');
check('next draw after 2027-10-31 is itself', L.nextDrawDate('2027-10-31') === '2027-10-31');
check('next draw after 2027-11-01 is 2028-01-31', L.nextDrawDate('2027-11-01') === '2028-01-31');
check('31 Jan is a draw date', L.isDrawDate('2027-01-31'));
check('30 Apr is a draw date', L.isDrawDate('2027-04-30'));
check('15 May is not a draw date', !L.isDrawDate('2027-05-15'));

// ---- draw validation ----
function goodDraw() {
  return {
    no: 123, date: '2026-04-30',
    winners: {
      first: ['0001035'],
      second: ['0047748'],
      third: ['0538289', '0675382'],
      fourth: ['0400451', '0567644'],
      fifth: Array.from({ length: 40 }, (_, i) => String(100000 + i * 7).padStart(7, '0')),
    },
  };
}
check('good draw valid', L.validateDraw(goodDraw()).ok);
var d2 = goodDraw(); d2.no = 0;
check('draw no 0 rejected', !L.validateDraw(d2).ok);
var d3 = goodDraw(); d3.no = 10000;
check('draw no 10000 rejected', !L.validateDraw(d3).ok);
var d4 = goodDraw(); d4.date = '2026-02-30';
check('bad draw date rejected', !L.validateDraw(d4).ok);
var d5 = goodDraw(); d5.winners.fifth = d5.winners.fifth.slice(0, 39);
check('5th tier with 39 numbers rejected', L.validateDraw(d5).error === 'wrong-count-fifth');
var d6 = goodDraw(); d6.winners.third = ['0538289'];
check('3rd tier with 1 number rejected', L.validateDraw(d6).error === 'wrong-count-third');
var d7 = goodDraw(); d7.winners.second = ['0001035']; // same as 1st
check('number repeated across tiers rejected', L.validateDraw(d7).error === 'duplicate-number');
var d8 = goodDraw(); d8.winners.fifth[1] = d8.winners.fifth[0];
check('number repeated inside a tier rejected', L.validateDraw(d8).error === 'duplicate-number');
var d9 = goodDraw(); d9.winners.first = ['badnum'];
check('invalid number rejected', L.validateDraw(d9).error === 'bad-number-first');
check('null draw rejected', !L.validateDraw(null).ok);

// ---- tier input parsing ----
var tp = L.parseTierInput('0001035, 0047748\n0538289  bad');
check('tier parse numbers', tp.numbers.length === 3 && tp.numbers[0] === '0001035');
check('tier parse invalid', tp.invalid.length === 1 && tp.invalid[0] === 'bad');
check('tier parse empty', L.parseTierInput('').numbers.length === 0);

// ---- win checking (123rd draw numbers from the official gazette, 30 Apr 2026) ----
var bonds = [
  { number: '0001035', series: 'KK', bought: '2026-01-15' },
  { number: '0047748', series: '', bought: null },
  { number: '0538289', series: '', bought: '2026-04-01' }, // bought <2mo before draw
  { number: '0123456', series: '', bought: null },
];
var wins = L.checkDraw(bonds, goodDraw(), '2026-11-28');
check('3 wins found', wins.length === 3, JSON.stringify(wins));
check('best win first (1st prize)', wins[0].tier === 'first' && wins[0].gross === 600000);
check('1st prize net 480,000', wins[0].net === 480000);
check('1st prize tax 120,000', wins[0].tax === 120000);
check('1st prize claim by 2028-04-30', wins[0].claimBy === '2028-04-30');
check('1st prize not expired', wins[0].expired === false);
check('1st prize eligible (bought Jan, draw Apr)', wins[0].eligible === true);
check('2nd prize found', wins.some((w) => w.tier === 'second' && w.net === 260000));
check('3rd prize flagged not eligible (bought 1 Apr, draw 30 Apr)', (function () {
  var w = wins.find((x) => x.tier === 'third');
  return w && w.eligible === false;
})(), JSON.stringify(wins));
check('non-winning bond produces no win', !wins.some((w) => w.bondNumber === '0123456'));
check('series preserved on win', wins[0].series === 'KK');

// expired win: draw 2024-04-30, checked 2026-11-28 (claim by 2026-04-30, passed)
var oldDraw = goodDraw(); oldDraw.no = 117; oldDraw.date = '2024-04-30';
var oldWins = L.checkDraw(bonds, oldDraw, '2026-11-28');
check('old draw win flagged expired', oldWins.length > 0 && oldWins[0].expired === true);
check('old draw claim by 2026-04-30', oldWins[0].claimBy === '2026-04-30');

// no bonds / no draws
check('no bonds -> no wins', L.checkDraw([], goodDraw(), '2026-11-28').length === 0);

// ---- totals ----
var tot = L.totals(bonds, [goodDraw()], '2026-11-28');
check('totals bond count 4', tot.bondCount === 4);
check('totals face value 400', tot.faceValue === 400);
check('totals draw count 1', tot.drawCount === 1);
check('totals win count 3 (incl. ineligible)', tot.winCount === 3);
check('totals live wins 2 (excl. ineligible)', tot.liveWinCount === 2);
check('totals gross 925,000 (600k+325k)', tot.totalGross === 925000);
check('totals net 740,000 (480k+260k)', tot.totalNet === 740000);
var totEmpty = L.totals([], [], '2026-11-28');
check('empty totals all zero', totEmpty.bondCount === 0 && totEmpty.faceValue === 0 && totEmpty.totalNet === 0);

// checkAllDraws ordering: newest draw first
var dNew = goodDraw(); dNew.no = 124; dNew.date = '2026-07-31';
var all = L.checkAllDraws(bonds, [goodDraw(), dNew], '2026-11-28');
check('checkAllDraws newest first', all[0].drawNo === 124 && all[all.length - 1].drawNo === 123);

// ---- import validation ----
var goodImport = {
  app: 'prize-bond-bd', version: 1, lang: 'en',
  bonds: [{ id: 'b1', number: '0123456', series: 'KK', bought: '2026-01-01' }],
  draws: [goodDraw()],
};
check('good import valid', L.validateImport(goodImport).ok);
var bad1 = JSON.parse(JSON.stringify(goodImport)); bad1.app = 'other';
check('wrong app rejected', !L.validateImport(bad1).ok);
var bad2 = JSON.parse(JSON.stringify(goodImport)); bad2.bonds[0].number = '0000000';
check('bad bond in import rejected', !L.validateImport(bad2).ok);
var bad3 = JSON.parse(JSON.stringify(goodImport));
bad3.bonds.push({ id: 'b2', number: '0123456', series: '', bought: null });
check('duplicate bond in import rejected', !L.validateImport(bad3).ok);
var bad4 = JSON.parse(JSON.stringify(goodImport));
bad4.draws.push(goodDraw());
check('duplicate draw no in import rejected', !L.validateImport(bad4).ok);
var bad5 = JSON.parse(JSON.stringify(goodImport)); bad5.draws[0].winners.fifth = [];
check('bad draw in import rejected', !L.validateImport(bad5).ok);
check('null import rejected', !L.validateImport(null).ok);

// ---- i18n ----
check('BN digits', I.toBnDigits('0123456789') === '০১২৩৪৫৬৭৮৯');
check('locNum EN', I.locNum(42, 'en') === '42');
check('locNum BN', I.locNum(42, 'bn') === '৪২');
check('shortDate EN', I.shortDate('2026-11-28', 'en') === '28 Nov');
check('shortDate BN', I.shortDate('2026-11-28', 'bn') === '২৮ নভে');
check('tierName EN 1st', I.tierName('first', 'en') === '1st prize');
check('tierName BN 1st', I.tierName('first', 'bn') === '১ম পুরস্কার');
check('t() EN title', I.t('app.title', 'en') === 'Prize Bond Checker BD');
check('t() BN title', I.t('app.title', 'bn') === 'প্রাইজবন্ড চেকার বিডি');
check('t() interpolation', I.t('draws.tier', 'en', { tier: '1st prize', count: 1 }) === '1st prize — 1 number(s)');

console.log(`\nunit: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
