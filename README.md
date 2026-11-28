# Prize Bond Checker BD

Keep your ৳100 Bangladesh prize bonds, enter the official draw results, and
see in seconds whether you won — fully offline, in English and বাংলা.

## The problem

Bangladesh's ৳100 prize bond is drawn four times a year (31 January, 30
April, 31 July, 31 October) with 46 prizes per series, but checking a stack
of bonds against a newspaper list of 46 numbers is slow and error-prone.
This app stores your bond numbers once and checks every draw you enter
against them, with the prize, the 20% tax deducted at source, and the amount
you actually receive — plus the 2-year claim deadline for each win.

## Features

- **My Bonds** — add a single bond (7-digit number, optional series, optional
  bought date) or paste a whole list at once; search, delete, duplicate and
  invalid-number guards. Bengali digits (০১২৩৪৫৬) are accepted and normalised.
- **Draws** — save a draw (draw number, date, all 46 winning numbers across
  the 5 prize tiers) with exact-count validation per tier and duplicate
  detection within and across tiers. Each draw shows your wins immediately.
- **Win checking** — a win is a number match (the same number wins in every
  series). Each win shows the prize, 20% tax, net amount, and claim-by date
  (draw date + 2 years). Wins from bonds bought less than 2 months before
  the draw are flagged as not eligible instead of being silently hidden, and
  wins past their claim window are flagged expired.
- **Dashboard** — bonds held, total face value (৳100 each), draws saved,
  live wins, total net winnings, next-draw countdown, full prize table.
- **Data** — JSON export / strict import, typed-`DELETE` erase-all.
- **Bilingual** — full English / বাংলা toggle with Bengali digits, persisted.
- **Offline** — everything lives in `localStorage`; zero network requests.

## Prize structure (verified)

From the official gazette (dpp.gov.bd), the Financial Express, the Daily Star
and Bangladesh Bank's prize-bond FAQ, checked 2026-11-28:

| Prize | Amount | Winners per series | You receive (after 20% tax) |
|---|---|---|---|
| 1st | ৳6,00,000 | 1 | ৳4,80,000 |
| 2nd | ৳3,25,000 | 1 | ৳2,60,000 |
| 3rd | ৳1,00,000 | 2 | ৳80,000 |
| 4th | ৳50,000 | 2 | ৳40,000 |
| 5th | ৳10,000 | 40 | ৳8,000 |
| **Total** | **৳16,25,000** | **46** | |

Draws: 31 Jan, 30 Apr, 31 Jul, 31 Oct. Bond numbers run 0000001–1000000.
A bond bought less than 2 months before a draw is not eligible for that draw.
A prize unclaimed within 2 years lapses to the government.

## Stack

Vanilla HTML / CSS / JavaScript — no build step, no dependencies, no server.
Open `index.html` in any browser (or serve the folder statically).

## Install & run

```bash
git clone https://github.com/fahad3235/prize-bond-bd.git
cd prize-bond-bd
# just open index.html, or:
python3 -m http.server 8000
# then visit http://localhost:8000
```

No prerequisites beyond a modern browser. No environment variables, no keys.

## Testing

```bash
node tests/test.js          # 123 Node unit tests (logic + i18n)
node tests/smoke.mjs 1280   # headless-Chrome smoke test, desktop
node tests/smoke.mjs 390    # headless-Chrome smoke test, mobile
```

Unit tests cover bond-number parsing (incl. Bengali digits), bulk import
classification, tier counts (46 prizes, ৳16,25,000 total), 20% tax math,
claim deadlines, the 2-month eligibility rule, next-draw dates and strict
import validation. Smoke tests drive the real UI in headless Chrome: add /
duplicate / bulk-add / search bonds, save the real 123rd draw (30 Apr 2026)
and verify the 1st-prize win maths (৳6,00,000 − ৳1,20,000 = ৳4,80,000,
claim by 30 Apr 2028), delete, export/import, reload persistence, the
বাংলা toggle and typed-DELETE erase — 68/68 at 1280px and 68/68 at 390px,
0 console errors, 0 failed requests, no horizontal overflow.

## Deployment

Static site — GitHub Pages (main branch, root) or any static host.

## Limitations

- **The app ships with no draw results.** Every draw is entered by you from
  the official result; the app never fetches results, so it cannot warn you
  about a draw you have not entered.
- **Verify before claiming.** Always check winning numbers against the
  official gazette / Bangladesh Bank before claiming a prize.
- The 2-month eligibility rule uses the bought date you record; bonds
  without a recorded bought date are treated as eligible.
- This is an unofficial personal tool, not affiliated with Bangladesh Bank or
  the National Savings Directorate.

## Status

Complete MVP — built, tested and verified 2026-11-28 (factory run #472).
