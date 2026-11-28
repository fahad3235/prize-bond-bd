// Headless-Chrome smoke test for Prize Bond Checker BD.
// Drives the Playwright-cached headless_shell over CDP with Node's built-in
// WebSocket (no npm deps). Run from the project root:
//   node tests/smoke.mjs [1280|390]
// Uses ?asof=2026-11-28 so "today" is deterministic. Exits 0 only if all pass.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = path.join(process.env.HOME, '.cache/ms-playwright/chromium_headless_shell-1187/chrome-linux/headless_shell');
const PORT = 9239;
const WIDTH = parseInt(process.argv[2] || '1280', 10);
const HEIGHT = WIDTH <= 480 ? 844 : 800;
const URL = 'file://' + path.join(ROOT, 'index.html') + '?asof=2026-11-28';

let pass = 0, fail = 0;
function check(name, cond, extra) {
  if (cond) { pass++; console.log('  PASS ' + name); }
  else { fail++; console.log('  FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitFor(fn, timeout = 15000, label = 'condition') {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    try { if (await fn()) return true; } catch { /* retry */ }
    await sleep(150);
  }
  throw new Error('timeout waiting for ' + label);
}

const chrome = spawn(CHROME, [
  '--headless=new', '--no-sandbox', '--disable-gpu',
  '--remote-debugging-port=' + PORT,
  '--window-size=' + WIDTH + ',' + HEIGHT,
  'about:blank',
], { stdio: 'ignore' });

let ws;
let dialogText = 'DELETE';
try {
  let targets = null;
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      targets = await res.json();
      break;
    } catch { await sleep(250); }
  }
  if (!targets) throw new Error('DevTools endpoint never came up');

  const pageTarget = targets.find((t) => t.type === 'page');
  ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pending = new Map();
  const consoleErrors = [];
  const failedReqs = [];
  const send = (method, params = {}) => new Promise((resolve) => {
    const mid = ++id;
    pending.set(mid, resolve);
    ws.send(JSON.stringify({ id: mid, method, params }));
  });
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') {
      consoleErrors.push(msg.params.exceptionDetails.text + ' ' + (msg.params.exceptionDetails.exception?.description || ''));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push(msg.params.args.map((a) => a.value || a.description || '').join(' '));
    }
    if (msg.method === 'Network.loadingFailed') {
      failedReqs.push(msg.params.errorText);
    }
    if (msg.method === 'Page.javascriptDialogOpening') {
      send('Page.handleJavaScriptDialog', { accept: true, promptText: dialogText });
    }
  };
  const evalJs = async (expr) => {
    const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error('page JS error: ' + JSON.stringify(r.result.exceptionDetails));
    return r.result?.result?.value;
  };
  const setVal = async (elId, value) => {
    await evalJs(`document.getElementById("${elId}").value = ${JSON.stringify(value)}`);
    await evalJs(`document.getElementById("${elId}").dispatchEvent(new Event("input", { bubbles: true }))`);
  };
  const clickTab = async (tab) => {
    await evalJs(`document.querySelector('[data-tab="${tab}"]').click()`);
    await sleep(300);
  };
  const getStore = () => evalJs('JSON.parse(localStorage.getItem("prizeBondBD.v1") || "{}")');

  await send('Runtime.enable');
  await send('Page.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: WIDTH, height: HEIGHT, deviceScaleFactor: 1, mobile: WIDTH <= 480 });
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'page load');
  await sleep(500);
  await evalJs('localStorage.clear()');
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'reload');
  await sleep(500);

  console.log(`smoke @ ${WIDTH}x${HEIGHT}: ${URL}`);
  check('page title', (await evalJs('document.title')).includes('Prize Bond Checker BD'));
  check('app heading rendered', (await evalJs('document.querySelector("h1").textContent')).includes('Prize Bond Checker'));
  check('tagline EN', (await evalJs('document.querySelector(".tagline").textContent')).includes('prize bond'));
  check('4 tabs', (await evalJs('document.querySelectorAll(".tab-btn").length')) === 4);
  check('5 dashboard stats', (await evalJs('document.querySelectorAll(".stat").length')) === 5);
  check('bonds stat 0', (await evalJs('document.getElementById("stat-bonds").textContent')) === '0');
  check('face value ৳0', (await evalJs('document.getElementById("stat-face").textContent')) === '৳0');
  check('next draw 31 Jan 2027', (await evalJs('document.getElementById("nd-date").textContent')) === '31 Jan 2027');
  check('next draw countdown 64 days', (await evalJs('document.getElementById("nd-in").textContent')).includes('64'));
  check('wins empty state', (await evalJs('document.getElementById("wins-list").textContent')).includes('No wins found yet'));
  check('prize table 6 rows', (await evalJs('document.querySelectorAll("#prize-body tr").length')) === 6);
  check('prize table 1st ৳6,00,000', (await evalJs('document.getElementById("prize-body").textContent')).includes('৳6,00,000'));
  check('prize table total ৳16,25,000', (await evalJs('document.getElementById("prize-body").textContent')).includes('৳16,25,000'));
  check('no console errors on load', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('no failed requests on load', failedReqs.length === 0, failedReqs.join(' | '));

  // ---- Bonds: validation + add ----
  await clickTab('bonds');
  check('bonds empty state', (await evalJs('document.getElementById("bond-list").textContent')).includes('No bonds added yet'));
  await setVal('bond-number', 'abc');
  await evalJs('document.querySelector("#bond-form button[type=submit]").click()');
  await sleep(300);
  check('letters show error', (await evalJs('document.getElementById("bond-error").textContent')).length > 0);
  check('no bond stored after failed add', ((await getStore()).bonds || []).length === 0);
  await setVal('bond-number', '0000000');
  await evalJs('document.querySelector("#bond-form button[type=submit]").click()');
  await sleep(300);
  check('0000000 shows error', (await evalJs('document.getElementById("bond-error").textContent')).length > 0);
  await setVal('bond-number', '0001035');
  await setVal('bond-series', 'KK');
  await setVal('bond-bought', '2026-01-15');
  await evalJs('document.querySelector("#bond-form button[type=submit]").click()');
  await sleep(400);
  check('bond card appears', (await evalJs('document.getElementById("bond-list").textContent')).includes('0001035'));
  check('series shown', (await evalJs('document.getElementById("bond-list").textContent')).includes('KK'));
  check('bond stored normalised', (await getStore()).bonds.length === 1 && (await getStore()).bonds[0].number === '0001035');
  await setVal('bond-number', '0001035');
  await evalJs('document.querySelector("#bond-form button[type=submit]").click()');
  await sleep(300);
  check('duplicate bond shows error', (await evalJs('document.getElementById("bond-error").textContent')).includes('already'));
  check('still 1 bond after duplicate', (await getStore()).bonds.length === 1);

  // ---- Bonds: bulk add (2 new, 1 duplicate, 1 invalid) ----
  await setVal('bulk-text', '0234567, 0345678 bad 0001035');
  await evalJs('document.getElementById("bulk-btn").click()');
  await sleep(400);
  check('bulk added 3 bonds total', (await getStore()).bonds.length === 3);
  check('bulk message reports added 2', (await evalJs('document.getElementById("bulk-msg").textContent')).includes('Added 2'));
  check('bulk message reports duplicate', (await evalJs('document.getElementById("bulk-msg").textContent')).includes('duplicate'));
  check('bulk message reports invalid', (await evalJs('document.getElementById("bulk-msg").textContent')).includes('invalid'));

  // ---- Bonds: search ----
  await setVal('bond-search', '0234');
  await sleep(300);
  check('search narrows to 1 row', (await evalJs('document.querySelectorAll("#bond-list .bond-row").length')) === 1);
  await setVal('bond-search', 'zzz');
  await sleep(300);
  check('search zzz shows empty', (await evalJs('document.getElementById("bond-list").textContent')).includes('No bonds added yet'));
  await setVal('bond-search', '');

  // ---- Dashboard totals after bonds ----
  await clickTab('dashboard');
  check('dashboard bonds 3', (await evalJs('document.getElementById("stat-bonds").textContent')) === '3');
  check('dashboard face value ৳300', (await evalJs('document.getElementById("stat-face").textContent')) === '৳300');

  // ---- Draws: validation ----
  await clickTab('draws');
  check('draws empty state', (await evalJs('document.getElementById("draw-list").textContent')).includes('No draws saved yet'));
  await setVal('draw-no', '123');
  await setVal('draw-date', '2026-04-30');
  await setVal('tier-first', '0001035');
  await evalJs('document.querySelector("#draw-form button[type=submit]").click()');
  await sleep(300);
  check('incomplete tiers show error', (await evalJs('document.getElementById("draw-error").textContent')).length > 0);
  check('no draw stored after failed add', ((await getStore()).draws || []).length === 0);

  // ---- Draws: save the real 123rd draw (30 Apr 2026, gazette numbers) ----
  const fifth = Array.from({ length: 40 }, (_, i) => String(100000 + i * 7).padStart(7, '0')).join(', ');
  await setVal('tier-first', '0001035');
  await setVal('tier-second', '0047748');
  await setVal('tier-third', '0538289, 0675382');
  await setVal('tier-fourth', '0400451, 0567644');
  await setVal('tier-fifth', fifth);
  await evalJs('document.querySelector("#draw-form button[type=submit]").click()');
  await sleep(400);
  check('draw stored', (await getStore()).draws.length === 1 && (await getStore()).draws[0].no === 123);
  check('draw row shows 1 win badge', (await evalJs('document.getElementById("draw-list").textContent')).includes('1 win'));
  check('win row shows 1st prize', (await evalJs('document.getElementById("draw-list").textContent')).includes('1st prize'));
  check('win row shows gross ৳6,00,000', (await evalJs('document.getElementById("draw-list").textContent')).includes('৳6,00,000'));
  check('win row shows tax ৳1,20,000', (await evalJs('document.getElementById("draw-list").textContent')).includes('৳1,20,000'));
  check('win row shows net ৳4,80,000', (await evalJs('document.getElementById("draw-list").textContent')).includes('৳4,80,000'));
  check('win row shows claim by 30 Apr 2028', (await evalJs('document.getElementById("draw-list").textContent')).includes('30 Apr 2028'));

  // duplicate draw number rejected
  await setVal('draw-no', '123');
  await setVal('draw-date', '2026-07-31');
  await setVal('tier-first', '0001035');
  await setVal('tier-second', '0047748');
  await setVal('tier-third', '0538289, 0675382');
  await setVal('tier-fourth', '0400451, 0567644');
  await setVal('tier-fifth', fifth);
  await evalJs('document.querySelector("#draw-form button[type=submit]").click()');
  await sleep(300);
  check('duplicate draw no shows error', (await evalJs('document.getElementById("draw-error").textContent')).includes('already'));
  check('still 1 draw after duplicate', (await getStore()).draws.length === 1);

  // ---- Dashboard after win ----
  await clickTab('dashboard');
  check('dashboard wins 1', (await evalJs('document.getElementById("stat-wins").textContent')) === '1');
  check('dashboard net ৳4,80,000', (await evalJs('document.getElementById("stat-net").textContent')) === '৳4,80,000');
  check('dashboard wins list shows 1st prize', (await evalJs('document.getElementById("wins-list").textContent')).includes('1st prize'));

  // ---- Delete draw (confirm auto-accepted) ----
  await clickTab('draws');
  await evalJs('document.querySelector("[data-del-bond]").click()'); // deletes a bond, not a draw — skip; use draw delete below
  await sleep(300);
  check('bond deleted via its button, 2 remain', (await getStore()).bonds.length === 2);
  await evalJs('document.querySelector("#draw-list .btn-danger, #draw-list .btn-ghost").click()');
  await sleep(400);
  check('draw deleted, 0 remain', (await getStore()).draws.length === 0);
  await clickTab('dashboard');
  check('dashboard wins 0 after delete', (await evalJs('document.getElementById("stat-wins").textContent')) === '0');

  // ---- Export / import ----
  await clickTab('data');
  await evalJs('document.getElementById("export-btn").click()');
  await sleep(300);
  check('export toast shown', (await evalJs('document.getElementById("toast").textContent')).includes('exported'));
  await evalJs(`(() => {
    const f = new File([JSON.stringify({ app: 'wrong' })], 'bad.json', { type: 'application/json' });
    const dt = new DataTransfer(); dt.items.add(f);
    const input = document.getElementById('import-file');
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(500);
  check('bad import rejected, bonds kept', (await getStore()).bonds.length === 2);
  await evalJs(`(() => {
    const payload = { app: 'prize-bond-bd', version: 1, lang: 'en',
      bonds: [{ id: 'b-imp', number: '0001035', series: 'KK', bought: '2026-01-15' }],
      draws: [{ id: 'd-imp', no: 123, date: '2026-04-30', winners: {
        first: ['0001035'], second: ['0047748'], third: ['0538289', '0675382'],
        fourth: ['0400451', '0567644'],
        fifth: ${JSON.stringify(Array.from({ length: 40 }, (_, i) => String(100000 + i * 7).padStart(7, '0')))} } }] };
    const f = new File([JSON.stringify(payload)], 'good.json', { type: 'application/json' });
    const dt = new DataTransfer(); dt.items.add(f);
    const input = document.getElementById('import-file');
    input.files = dt.files;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  })()`);
  await sleep(500);
  check('good import replaces bonds', (await getStore()).bonds.length === 1 && (await getStore()).bonds[0].number === '0001035');
  check('good import replaces draws', (await getStore()).draws.length === 1 && (await getStore()).draws[0].no === 123);

  // ---- Reload persistence ----
  await send('Page.navigate', { url: URL });
  await waitFor(async () => (await evalJs('document.readyState')) === 'complete', 15000, 'reload 2');
  await sleep(500);
  check('imported bond survives reload', (await getStore()).bonds[0].number === '0001035');
  await clickTab('dashboard');
  check('imported win survives reload (net ৳4,80,000)', (await evalJs('document.getElementById("stat-net").textContent')) === '৳4,80,000');

  // ---- Language toggle ----
  await evalJs('document.getElementById("lang-btn").click()');
  await sleep(400);
  check('BN tagline after toggle', (await evalJs('document.querySelector(".tagline").textContent')).includes('প্রাইজবন্ড'));
  check('BN tab label', (await evalJs('document.querySelector(\'[data-tab="bonds"]\').textContent')) === 'আমার বন্ড');
  check('BN bonds stat uses Bengali digits', (await evalJs('document.getElementById("stat-bonds").textContent')) === '১');
  check('BN net uses Bengali digits', (await evalJs('document.getElementById("stat-net").textContent')).includes('৪,৮০,০০০'));
  check('language persisted', (await getStore()).lang === 'bn');
  await evalJs('document.getElementById("lang-btn").click()');
  await sleep(400);
  check('back to EN tagline', (await evalJs('document.querySelector(".tagline").textContent')).includes('prize bond'));

  // ---- Erase (window.prompt via CDP dialog handler) ----
  await clickTab('data');
  dialogText = 'nope';
  await evalJs('document.getElementById("erase-btn").click()');
  await sleep(400);
  check('wrong erase word keeps data', (await getStore()).bonds.length === 1);
  dialogText = 'DELETE';
  await evalJs('document.getElementById("erase-btn").click()');
  await sleep(400);
  check('DELETE erases bonds', (await getStore()).bonds.length === 0);
  check('DELETE erases draws', (await getStore()).draws.length === 0);

  // ---- Layout / errors ----
  const overflow = await evalJs('document.documentElement.scrollWidth - document.documentElement.clientWidth');
  check('no horizontal overflow', overflow === 0, 'overflow=' + overflow);
  check('no console errors during whole run', consoleErrors.length === 0, consoleErrors.join(' | '));
  check('no failed requests during whole run', failedReqs.length === 0, failedReqs.join(' | '));

  const shot = await send('Page.captureScreenshot', { format: 'png' });
  fs.writeFileSync(path.join(ROOT, 'tests', `smoke-${WIDTH}.png`), Buffer.from(shot.result.data, 'base64'));
  console.log(`screenshot saved: tests/smoke-${WIDTH}.png`);
} catch (e) {
  console.log('  FAIL smoke harness error :: ' + (e && e.message ? e.message : e));
  fail++;
} finally {
  try { if (ws) ws.close(); } catch { /* ignore */ }
  chrome.kill();
}

console.log(`\nsmoke @ ${WIDTH}: ${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
