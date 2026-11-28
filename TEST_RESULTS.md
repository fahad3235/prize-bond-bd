# TEST RESULTS — prize-bond-bd (factory run #472, 2026-11-28)

## Unit tests (Node, no deps)

Command: `node tests/test.js`
Result: **123 passed, 0 failed**

Coverage:
- Dates: validation incl. leap years, addDays/addYears/addMonths with
  Feb-29 and month-end clamping, daysBetween.
- Bond numbers: 0000001–1000000 accepted, 0000000 / 1000001 / letters /
  8 digits rejected, short numbers zero-padded, Bengali digits accepted.
- Bulk parse: 2 added / 2 duplicates / 2 invalid on a mixed input.
- Prize tiers: 5 tiers, 46 prizes, total ৳16,25,000 (matches the official
  "Tk 1.6 million" figure); per-tier amounts/counts match the gazette.
- Tax: 20% at source — 600,000→120,000/480,000; 325,000→65,000/260,000;
  100,000→20,000/80,000; 50,000→10,000/40,000; 10,000→2,000/8,000.
- Indian grouping: 600000→6,00,000; 1625000→16,25,000; 125000→1,25,000.
- Next draw: 2026-11-28→2027-01-31; on a draw date returns that date;
  2027-02-01→2027-04-30; 2027-11-01→2028-01-31.
- Draw validation: good draw (real 123rd-draw numbers, 30 Apr 2026) valid;
  bad draw no / bad date / wrong tier counts / repeated numbers across and
  inside tiers / invalid numbers all rejected with the right error key.
- Win checking: 3 wins from 4 bonds; 1st prize first (৳600,000, net
  ৳480,000, claim by 2028-04-30, eligible); 3rd-prize bond bought
  2026-04-01 flagged not eligible for the 2026-04-30 draw; a 2024-04-30
  draw win flagged expired (claim by 2026-04-30).
- Totals: 4 bonds → face value ৳400; 2 live wins → gross ৳925,000,
  net ৳740,000 (ineligible win excluded).
- Import validation: good import valid; wrong app / bad bond / duplicate
  bond / duplicate draw no / bad draw all rejected.
- i18n: Bengali digits, short dates (28 Nov / ২৮ নভে), tier names, string
  interpolation.

One test-expectation fix during the run: I first wrote the prize total as
৳16,65,000; the correct sum is ৳16,25,000 (600k+325k+200k+100k+400k) —
the test was wrong, the app was right.

## Headless-Chrome smoke tests (raw CDP, headless_shell, file://, ?asof=2026-11-28)

Command: `node tests/smoke.mjs 1280` and `node tests/smoke.mjs 390`
Result: **68 passed, 0 failed at 1280px; 68 passed, 0 failed at 390px**
0 console errors, 0 failed requests, no horizontal overflow at either width.

Hand-verified in the UI:
- Empty states render on all tabs; prize table shows ৳6,00,000 1st prize
  and ৳16,25,000 total; next draw 31 Jan 2027, 64 days out.
- Bond 0001035 (series KK, bought 2026-01-15) added; `abc` and `0000000`
  rejected; duplicate rejected; bulk paste added 2, skipped 1 duplicate
  and 1 invalid; search narrows to 1 row, `zzz` to empty.
- Saving the real 123rd draw (30 Apr 2026 gazette numbers) shows the
  1st-prize win: gross ৳6,00,000, tax ৳1,20,000, net ৳4,80,000,
  claim by 30 Apr 2028. Dashboard: 1 win, net ৳4,80,000.
- Duplicate draw number rejected. Bond + draw delete work (confirm).
- Export toast; bad import rejected with data kept; good import replaces
  bonds/draws; imported win survives reload (net ৳4,80,000).
- বাংলা toggle: tagline, tab labels and stats switch to Bengali digits
  (১ bond, ৪,৮০,০০০ net); language persists; back to English works.
- Wrong erase word keeps data; `DELETE` erases bonds and draws.
- Screenshots read by eye at both widths: tests/smoke-1280.png,
  tests/smoke-390.png (final state is the Data tab after erase, by design).

## Facts verified before the build (web search, 2026-11-28)

- Prize structure: official gazette on dpp.gov.bd (123rd draw, 30 Apr 2026:
  1st 0001035 ৳6,00,000; 2nd 0047748 ৳3,25,000; 3rd 0538289/0675382
  ৳1,00,000 each; 4th 0400451/0567644 ৳50,000 each; 5th 40 × ৳10,000),
  Financial Express, Daily Star, Bangladesh Bank FAQ — all agree.
- Draw dates 31 Jan / 30 Apr / 31 Jul / 31 Oct; 46 prizes per series;
  numbers 0000001–1000000; 20% tax at source (Income Tax Act 2023 s.118);
  2-year claim window; 2-month eligibility rule.
- The app ships with NO draw results; the 123rd-draw numbers above appear
  only in the tests as user-entered data, never in the shipped app.
