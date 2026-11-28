// Prize Bond Checker BD — EN / বাংলা strings. UMD export for Node tests.
'use strict';
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PBI18n = factory();
})(typeof self !== 'undefined' ? self : this, function () {

  var BN_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  function toBnDigits(s) {
    return String(s).replace(/[0-9]/g, function (d) { return BN_DIGITS[+d]; });
  }
  function locNum(s, lang) {
    return lang === 'bn' ? toBnDigits(s) : String(s);
  }

  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_BN = ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রিল', 'মে', 'জুন', 'জুলাই', 'আগস্ট', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'];
  function monthShort(m, lang) { // m: 1..12
    return lang === 'bn' ? MONTHS_BN[m - 1] : MONTHS_EN[m - 1];
  }
  // "2026-11-28" -> "28 Nov" / "২৮ নভে"
  function shortDate(iso, lang) {
    var d = +iso.slice(8, 10), m = +iso.slice(5, 7);
    return locNum(d, lang) + ' ' + monthShort(m, lang);
  }

  var TIER_NAMES = {
    en: { first: '1st prize', second: '2nd prize', third: '3rd prize', fourth: '4th prize', fifth: '5th prize' },
    bn: { first: '১ম পুরস্কার', second: '২য় পুরস্কার', third: '৩য় পুরস্কার', fourth: '৪র্থ পুরস্কার', fifth: '৫ম পুরস্কার' },
  };
  function tierName(key, lang) { return TIER_NAMES[lang][key]; }

  var STRINGS = {
    en: {
      'app.title': 'Prize Bond Checker BD',
      'app.tagline': 'Keep your ৳100 prize bonds, enter official draw results, and see in seconds whether you won — fully offline.',
      'tab.dashboard': 'Dashboard',
      'tab.bonds': 'My Bonds',
      'tab.draws': 'Draws',
      'tab.data': 'Data',
      'lang.btn': 'বাংলা',
      'stat.bonds': 'Bonds held',
      'stat.face': 'Face value',
      'stat.draws': 'Draws saved',
      'stat.wins': 'Wins found',
      'stat.net': 'Net winnings',
      'nextdraw.title': 'Next draw',
      'nextdraw.today': 'Draw day is today!',
      'nextdraw.in': 'in {n} days',
      'nextdraw.dates': 'Draws are held every year on 31 Jan, 30 Apr, 31 Jul and 31 Oct.',
      'wins.title': 'Your wins',
      'wins.empty': 'No wins found yet. Add your bonds and a draw to check.',
      'wins.claimby': 'Claim by',
      'wins.expired': 'Claim window passed',
      'wins.noteligible': 'Bought too recently for this draw',
      'wins.gross': 'Prize',
      'wins.tax': 'Tax (20%)',
      'wins.net': 'You receive',
      'prizetable.title': 'Prize structure — ৳100 bond, 46 prizes per series',
      'prizetable.col.prize': 'Prize',
      'prizetable.col.amount': 'Amount',
      'prizetable.col.count': 'Winners',
      'prizetable.col.net': 'You receive',
      'prizetable.note': 'One number wins in every series. 20% tax is deducted at source. A prize unclaimed for 2 years lapses to the government.',
      'howto.title': 'How to check',
      'howto.1': '1. Add your bond numbers under My Bonds (7 digits, e.g. 0123456).',
      'howto.2': '2. After a draw, copy the winning numbers from the official gazette / Bangladesh Bank and save the draw.',
      'howto.3': '3. Your wins appear here with the prize, the 20% tax and the amount you receive.',
      'bonds.title': 'My Bonds',
      'bonds.empty': 'No bonds added yet. Add one below, or paste a list.',
      'bonds.add': 'Add bond',
      'bonds.number': 'Bond number (7 digits)',
      'bonds.series': 'Series (optional)',
      'bonds.bought': 'Bought on (optional)',
      'bonds.bulk': 'Bulk add — paste numbers separated by commas, spaces or new lines',
      'bonds.bulk.ph': '0123456, 0234567 0345678',
      'bonds.bulkbtn': 'Add pasted bonds',
      'bonds.search': 'Search bonds…',
      'bonds.bulk.ok': 'Added {n} bond(s).',
      'bonds.bulk.dup': '{n} duplicate(s) skipped.',
      'bonds.bulk.bad': '{n} invalid number(s) skipped.',
      'bonds.bulk.none': 'Nothing to add — check the numbers and try again.',
      'bonds.delete': 'Delete',
      'bonds.series.none': 'No series',
      'bonds.bought.none': 'Bought date not recorded',
      'err.bond': 'Enter a 7-digit bond number (0000001–1000000).',
      'err.bond.dup': 'That bond number is already in your list.',
      'err.series': 'Series must be 10 characters or fewer.',
      'err.bought.future': 'Bought date cannot be in the future.',
      'draws.title': 'Saved Draws',
      'draws.empty': 'No draws saved yet. Enter the winning numbers from the official result.',
      'draws.add': 'Save draw',
      'draws.no': 'Draw number',
      'draws.date': 'Draw date',
      'draws.tier': '{tier} — {count} number(s)',
      'draws.tier.hint': 'Paste the winning number(s), separated by commas or spaces.',
      'draws.check': 'Check my bonds',
      'draws.wins': '{n} win(s)',
      'draws.nowins': 'No wins in this draw',
      'draws.delete': 'Delete draw',
      'draws.result.title': 'Draw {no} — {date}',
      'err.drawno': 'Draw number must be 1–9999.',
      'err.drawno.dup': 'A draw with this number is already saved.',
      'err.drawdate': 'Enter a valid draw date.',
      'err.drawdate.future': 'Draw date cannot be in the future.',
      'err.tier.count': '{tier} needs exactly {count} number(s) — you entered {got}.',
      'err.tier.bad': '{tier} has an invalid number: {bad}.',
      'err.tier.dup': 'Number {num} appears more than once in this draw.',
      'data.title': 'Your data',
      'data.note': 'Everything is stored only in this browser (localStorage). No account, no server, no network requests.',
      'data.export': 'Export JSON',
      'data.import': 'Import JSON',
      'data.exported': 'Data exported.',
      'data.imported': 'Data imported — {b} bond(s), {d} draw(s).',
      'data.badimport': 'That file is not a valid Prize Bond Checker export.',
      'data.erase': 'Erase all data',
      'data.erase.prompt': 'Type DELETE to erase every bond and draw.',
      'data.erased': 'All data erased.',
      'data.erase.kept': 'Erase cancelled — your data is untouched.',
      'footer.disclaimer': 'Unofficial personal tool. Always verify winning numbers against the official gazette / Bangladesh Bank before claiming. Prize amounts, the 20% tax and the 2-year claim window follow the official prize-bond rules; the app ships with no draw results — every result is entered by you.',
      'common.cancel': 'Cancel',
      'common.close': 'Close',
      'common.confirm.delete': 'Delete this item?',
      'common.search': 'Search',
      'common.all': 'All',
    },
    bn: {
      'app.title': 'প্রাইজবন্ড চেকার বিডি',
      'app.tagline': 'আপনার ১০০ টাকার প্রাইজবন্ড রাখুন, সরকারি ড্রয়ের ফলাফল লিখুন, আর কয়েক সেকেন্ডে দেখুন জিতেছেন কি না — সম্পূর্ণ অফলাইন।',
      'tab.dashboard': 'ড্যাশবোর্ড',
      'tab.bonds': 'আমার বন্ড',
      'tab.draws': 'ড্র',
      'tab.data': 'ডেটা',
      'lang.btn': 'English',
      'stat.bonds': 'বন্ড আছে',
      'stat.face': 'মুখ্য মূল্য',
      'stat.draws': 'ড্র সংরক্ষিত',
      'stat.wins': 'জয় পাওয়া গেছে',
      'stat.net': 'মোট প্রাপ্য',
      'nextdraw.title': 'পরের ড্র',
      'nextdraw.today': 'আজই ড্রয়ের দিন!',
      'nextdraw.in': '{n} দিন বাকি',
      'nextdraw.dates': 'প্রতি বছর ড্র হয় ৩১ জানুয়ারি, ৩০ এপ্রিল, ৩১ জুলাই ও ৩১ অক্টোবর।',
      'wins.title': 'আপনার জয়',
      'wins.empty': 'এখনো কোনো জয় পাওয়া যায়নি। বন্ড যোগ করুন আর একটি ড্র লিখে যাচাই করুন।',
      'wins.claimby': 'দাবির শেষ তারিখ',
      'wins.expired': 'দাবির সময় শেষ',
      'wins.noteligible': 'এই ড্রয়ের জন্য বন্ডটি খুব নতুন',
      'wins.gross': 'পুরস্কার',
      'wins.tax': 'কর (২০%)',
      'wins.net': 'আপনি পাবেন',
      'prizetable.title': 'পুরস্কারের কাঠামো — ১০০ টাকার বন্ড, প্রতি সিরিজে ৪৬টি পুরস্কার',
      'prizetable.col.prize': 'পুরস্কার',
      'prizetable.col.amount': 'টাকার অঙ্ক',
      'prizetable.col.count': 'বিজয়ী',
      'prizetable.col.net': 'আপনি পাবেন',
      'prizetable.note': 'একটি নম্বর সব সিরিজে জেতে। উৎসে ২০% কর কাটা হয়। ২ বছরের মধ্যে দাবি না করলে পুরস্কার বাতিল হয়।',
      'howto.title': 'যেভাবে যাচাই করবেন',
      'howto.1': '১. "আমার বন্ড"-এ আপনার বন্ড নম্বর যোগ করুন (৭ অঙ্ক, যেমন ০১২৩৪৫৬)।',
      'howto.2': '২. ড্রয়ের পর সরকারি গেজেট / বাংলাদেশ ব্যাংক থেকে বিজয়ী নম্বরগুলো কপি করে ড্র সংরক্ষণ করুন।',
      'howto.3': '৩. আপনার জয় এখানে দেখাবে — পুরস্কার, ২০% কর ও প্রাপ্য টাকাসহ।',
      'bonds.title': 'আমার বন্ড',
      'bonds.empty': 'এখনো কোনো বন্ড যোগ করা হয়নি। নিচে একটি যোগ করুন, বা তালিকা পেস্ট করুন।',
      'bonds.add': 'বন্ড যোগ করুন',
      'bonds.number': 'বন্ড নম্বর (৭ অঙ্ক)',
      'bonds.series': 'সিরিজ (ঐচ্ছিক)',
      'bonds.bought': 'কেনার তারিখ (ঐচ্ছিক)',
      'bonds.bulk': 'একসাথে যোগ করুন — নম্বরগুলো কমা, স্পেস বা নতুন লাইনে পেস্ট করুন',
      'bonds.bulk.ph': '০১২৩৪৫৬, ০২৩৪৫৬৭ ০৩৪৫৬৭৮',
      'bonds.bulkbtn': 'পেস্ট করা বন্ড যোগ করুন',
      'bonds.search': 'বন্ড খুঁজুন…',
      'bonds.bulk.ok': '{n}টি বন্ড যোগ হয়েছে।',
      'bonds.bulk.dup': '{n}টি ডুপ্লিকেট বাদ দেওয়া হয়েছে।',
      'bonds.bulk.bad': '{n}টি ভুল নম্বর বাদ দেওয়া হয়েছে।',
      'bonds.bulk.none': 'কিছুই যোগ হয়নি — নম্বরগুলো যাচাই করে আবার চেষ্টা করুন।',
      'bonds.delete': 'মুছুন',
      'bonds.series.none': 'সিরিজ নেই',
      'bonds.bought.none': 'কেনার তারিখ লেখা নেই',
      'err.bond': '৭ অঙ্কের বন্ড নম্বর লিখুন (০০০০০০১–১০০০০০০)।',
      'err.bond.dup': 'এই বন্ড নম্বরটি ইতিমধ্যে তালিকায় আছে।',
      'err.series': 'সিরিজ সর্বোচ্চ ১০ অক্ষরের হতে হবে।',
      'err.bought.future': 'কেনার তারিখ ভবিষ্যতের হতে পারবে না।',
      'draws.title': 'সংরক্ষিত ড্র',
      'draws.empty': 'এখনো কোনো ড্র সংরক্ষণ করা হয়নি। সরকারি ফলাফল থেকে বিজয়ী নম্বর লিখুন।',
      'draws.add': 'ড্র সংরক্ষণ করুন',
      'draws.no': 'ড্র নম্বর',
      'draws.date': 'ড্রয়ের তারিখ',
      'draws.tier': '{tier} — {count}টি নম্বর',
      'draws.tier.hint': 'বিজয়ী নম্বরগুলো কমা বা স্পেস দিয়ে পেস্ট করুন।',
      'draws.check': 'আমার বন্ড যাচাই করুন',
      'draws.wins': '{n}টি জয়',
      'draws.nowins': 'এই ড্রয়ে কোনো জয় নেই',
      'draws.delete': 'ড্র মুছুন',
      'draws.result.title': 'ড্র {no} — {date}',
      'err.drawno': 'ড্র নম্বর ১–৯৯৯৯ হতে হবে।',
      'err.drawno.dup': 'এই নম্বরের ড্র ইতিমধ্যে সংরক্ষিত আছে।',
      'err.drawdate': 'সঠিক ড্রয়ের তারিখ লিখুন।',
      'err.drawdate.future': 'ড্রয়ের তারিখ ভবিষ্যতের হতে পারবে না।',
      'err.tier.count': '{tier}-এ ঠিক {count}টি নম্বর দরকার — আপনি দিয়েছেন {got}টি।',
      'err.tier.bad': '{tier}-এ ভুল নম্বর আছে: {bad}।',
      'err.tier.dup': '{num} নম্বরটি এই ড্রয়ে একাধিকবার আছে।',
      'data.title': 'আপনার ডেটা',
      'data.note': 'সবকিছু শুধু এই ব্রাউজারে (localStorage) সংরক্ষিত থাকে। কোনো অ্যাকাউন্ট নেই, সার্ভার নেই, নেটওয়ার্ক অনুরোধ নেই।',
      'data.export': 'JSON এক্সপোর্ট',
      'data.import': 'JSON ইমপোর্ট',
      'data.exported': 'ডেটা এক্সপোর্ট হয়েছে।',
      'data.imported': 'ডেটা ইমপোর্ট হয়েছে — {b}টি বন্ড, {d}টি ড্র।',
      'data.badimport': 'এই ফাইলটি সঠিক প্রাইজবন্ড চেকার এক্সপোর্ট নয়।',
      'data.erase': 'সব ডেটা মুছুন',
      'data.erase.prompt': 'সব বন্ড ও ড্র মুছতে DELETE লিখুন।',
      'data.erased': 'সব ডেটা মোছা হয়েছে।',
      'data.erase.kept': 'মোছা বাতিল — আপনার ডেটা অক্ষত আছে।',
      'footer.disclaimer': 'অনানুষ্ঠানিক ব্যক্তিগত টুল। দাবি করার আগে বিজয়ী নম্বর অবশ্যই সরকারি গেজেট / বাংলাদেশ ব্যাংক থেকে যাচাই করুন। পুরস্কারের অঙ্ক, ২০% কর ও ২ বছরের দাবির সময়সীমা সরকারি প্রাইজবন্ড নিয়ম অনুযায়ী; অ্যাপে কোনো ড্রয়ের ফলাফল দেওয়া নেই — প্রতিটি ফলাফল আপনিই লিখবেন।',
      'common.cancel': 'বাতিল',
      'common.close': 'বন্ধ করুন',
      'common.confirm.delete': 'এই আইটেমটি মুছবেন?',
      'common.search': 'খুঁজুন',
      'common.all': 'সব',
    },
  };

  function t(key, lang, vars) {
    var s = (STRINGS[lang] && STRINGS[lang][key]) || STRINGS.en[key] || key;
    if (vars) {
      Object.keys(vars).forEach(function (k) {
        s = s.split('{' + k + '}').join(String(vars[k]));
      });
    }
    return s;
  }

  return {
    toBnDigits: toBnDigits,
    locNum: locNum,
    monthShort: monthShort,
    shortDate: shortDate,
    tierName: tierName,
    t: t,
  };
});
