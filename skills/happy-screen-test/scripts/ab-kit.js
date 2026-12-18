// The screen kit on agent-browser (replaces the Playwright kit.js). Same helpers and the same rule: every step goes through the mouse and
// keyboard like a tester (cursor.js draws a red dot where the pointer is, and it rests on the target before each press);
// the API helpers are for FE = BE checks and read-only lookups only.
// Selectors are CSS strings. Where kit.js filtered a Playwright locator by text, `mark()` finds the element in the
// page, tags it with data-qa-t and returns a selector for it, so the click still goes through the mouse.
// Env: QA_DIR (profile/, shots/, pace), CHROME (installed chrome.exe), QA_WINDOW ("1600,960"), HUMAN_PACE (0.6), DB_CMD,
// QA_API ("api/": the requests idle() waits for), QA_LOADING ("div.loading": the app's loading cover).
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const { ab, evaluate, page, sleep } = require('./ab');

const QA_DIR = process.env.QA_DIR || path.join(__dirname, 'qa');
const TOAST = '.toast-container .ngx-toastr';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const CURSOR = path.join(__dirname, 'cursor.js');
// Pause between steps: 0 = none (too fast to follow), 0.6 = about 0.7 s per click, 1 = slow demo. `$QA_DIR/pace` (one number)
// overrides HUMAN_PACE and is re-read at every step, so the tester's "too slow" is one file write, not a restart that
// drops the verdicts already given.
const API = process.env.QA_API || 'api/';
const LOADING = process.env.QA_LOADING || 'div.loading';
const PACE_FILE = path.join(QA_DIR, 'pace');
function pace() {
  try { const v = Number(fs.readFileSync(PACE_FILE, 'utf8').trim()); if (!Number.isNaN(v)) return v; } catch (e) { /* no file */ }
  return Number(process.env.HUMAN_PACE || 0.6);
}

// ---------- browser ----------
// Visible Chrome with its own profile (the login stays between runs). A fixed window size: the profile remembers the
// last one, and a narrow window turns the SPA sidebar into an overlay that covers the form (`set viewport` while the
// login redirect runs dropped the daemon's answer). The daemon keeps it open between commands,
// so there is no browser.js process to babysit.
function launch(url) {
  ab(['--headed', '--executable-path', CHROME, '--profile', path.join(QA_DIR, 'profile'),
    '--ignore-https-errors', '--init-script', CURSOR, '--args', `--window-size=${process.env.QA_WINDOW || '1600,960'}\n--window-position=0,0`, 'open', url]);
  evaluate(fs.readFileSync(CURSOR, 'utf8')); // the page already open missed the init script
  return page;
}

// Waits until the tester has logged in (readyJs is true). The tester types the password, never the script.
// Short waits in a loop: the daemon runs one command at a time per session, so one 20-minute `wait` would block every
// other command (a screenshot, `get url`) until it ends.
function login(readyJs, minutes = 20) {
  const ready = () => !!ab(['wait', '--fn', readyJs, '--timeout', '3000'], { ok: true });
  if (ready()) return console.log('LOGGED IN');
  console.log('LOGIN NEEDED', ab(['get', 'url']).url);
  for (const end = Date.now() + minutes * 60000; Date.now() < end;) {
    if (ready()) return console.log('LOGGED IN');
  }
  throw new Error('LOGIN TIMEOUT');
}

// The screen is quiet: no unanswered API request and no loading cover, twice in a row. Not `wait --load networkidle`:
// that costs 1.2 s every time, and a case calls it 10-20 times.
const pause = ms => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
const covered = () => evaluate(s => [...document.querySelectorAll(s)].some(e => e.getClientRects().length > 0), LOADING);
function idle(ms = 15000) {
  let quiet = 0;
  for (const end = Date.now() + ms; quiet < 2 && Date.now() < end; pause(120)) {
    quiet = covered() || calls(API, { bodies: false }).some(c => !c.status) ? 0 : quiet + 1;
  }
}

function open(url) {
  ab(['open', url]);
  idle();
}

const settle = (ms = 600) => sleep(ms * pace());

// Waits until a JS expression is truthy. True when it held, false after timeout.
const waitFn = (js, timeout = 10000) => !!ab(['wait', '--fn', js, '--timeout', String(timeout)], { ok: true });
const exists = selector => evaluate(s => !!document.querySelector(s), selector);

// Finds the element `find(arg)` returns in the page, tags it and returns its selector (null when not found).
// `find` runs in the page: plain DOM code, no closures over Node variables.
function mark(find, arg) {
  const id = 'q' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const found = evaluate(`(() => { const el = (${find})(${JSON.stringify(arg === undefined ? null : arg)});
    if (!el) return false; el.setAttribute('data-qa-t', ${JSON.stringify(id)}); return true; })()`);
  return found ? `[data-qa-t="${id}"]` : null;
}

// The first element matching `selector` whose text contains `text`. `exact` for a button whose name is part of another's
// ("อนุมัติ" is inside "ไม่อนุมัติ").
const byText = (selector, text, { exact = false } = {}) => mark(([s, t, x]) =>
  [...document.querySelectorAll(s)].find(e => { const own = e.innerText.replace(/\s+/g, ' ').trim(); return x ? own === t : own.includes(t); }), [selector, text, exact]);

// ---------- the mouse and keyboard, like a person ----------
// Real mouse events at the element's centre: move, rest so the tester sees the dot on the target, press. Not the CLI's own
// `scrollintoview` + `click`: in an Angular app with `--input-mode smooth` they took 3.3 s per click, this takes 0.3 s plus
// the pace.
// Scrolls only when the target is off screen or under a sticky header, waits while something covers it (a loading cover),
// and throws with the name of the cover instead of clicking on it.
// `force`: an input hidden under a styled label (custom-control checkbox / radio) — the mouse goes to its parent box.
async function click(selector, { force = false } = {}) {
  const spot = () => evaluate(([s, f]) => {
    const own = document.querySelector(s);
    if (!own) return null;
    const e = f ? own.parentElement : own;
    const look = () => {
      const r = e.getBoundingClientRect(), x = Math.round(r.left + r.width / 2), y = Math.round(r.top + r.height / 2);
      const hit = document.elementFromPoint(x, y);
      return { x, y, shown: r.width > 0 && r.height > 0, ok: !!hit && (e.contains(hit) || hit.contains(e)),
        cover: hit ? hit.tagName.toLowerCase() + '.' + [...hit.classList].join('.') : 'nothing (off screen)' };
    };
    let p = look();
    if (p.shown && !p.ok) { e.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' }); p = look(); }
    return p;
  }, [selector, force]);
  const ready = async ms => {
    let p = spot();
    for (const end = Date.now() + ms; !(p && p.shown && p.ok) && Date.now() < end; p = spot()) await sleep(150);
    if (!p || !p.shown) throw new Error(`click: ${selector} not on screen`);
    if (!p.ok) throw new Error(`click: ${selector} is covered by ${p.cover}`);
    return p;
  };
  const move = p => ab(['mouse', 'move', String(p.x), String(p.y)]);
  let p = await ready(15000);
  move(p);
  await settle(400);
  const now = await ready(5000); // the target may have moved (a list that loaded above it, an opening drawer)
  if (now.x !== p.x || now.y !== p.y) move(now);
  ab(['mouse', 'down']);
  ab(['mouse', 'up']);
  await settle(300);
}

// Clicks into the field, clears it like a person (select all + delete) and types key by key.
async function type(selector, text) {
  await click(selector);
  ab(['press', 'Control+a']);
  ab(['press', 'Delete']);
  ab(['keyboard', 'type', String(text)]);
  await settle(200);
}

const hover = selector => ab(['hover', selector], { ok: true });

// Below its desktop breakpoint an SPA sidebar opens as an overlay over the form: click the dimmed area, as a person would.
async function closeOverlay(selector = '.page-content .overlay') {
  if (exists(selector)) await click(selector);
}

// ---------- ng-select by formControlName (<select-input formControlName>) ----------
const ng = name => `select-input[formcontrolname="${name}"] ng-select`;

const selected = name => evaluate(s => {
  const v = document.querySelector(s + ' .ng-value-label');
  return v ? v.innerText.trim() : null;
}, ng(name));

// Closes an open dropdown with its arrow. Not Escape: inside a popup it closes the popup too.
async function closePanel(name) {
  if (exists('.ng-dropdown-panel')) await click(ng(name) + ' .ng-arrow-wrapper');
}

async function options(name) {
  await click(ng(name) + ' .ng-select-container');
  waitFn('document.querySelector(".ng-dropdown-panel")', 5000);
  const texts = evaluate(() => [...document.querySelectorAll('.ng-dropdown-panel .ng-option')].map(o => o.innerText.trim()));
  await closePanel(name);
  return texts;
}

// Picks the option containing `text`, then lets the cascade request it starts finish. A list that loads after the
// screen opens shows an empty panel on an early click: close it, wait, and try again (5 tries).
async function pick(name, text) {
  for (let i = 0; i < 5; i++) {
    await click(ng(name) + ' .ng-select-container');
    const js = `[...document.querySelectorAll('.ng-dropdown-panel .ng-option')].some(o => o.innerText.includes(${JSON.stringify(text)}))`;
    if (waitFn(js, 5000)) {
      await click(byText('.ng-dropdown-panel .ng-option', text));
      await settle(900);
      return;
    }
    await closePanel(name);
    idle();
    await settle(1000);
  }
  throw new Error(`pick: no option "${text}" in ${name}`);
}

// Picks like `pick`, then waits for a new response whose URL contains `urlPart` (the request the pick starts).
async function pickAndWait(name, text, urlPart, timeout = 30000) {
  const before = calls(urlPart, { bodies: false }).length;
  await pick(name, text);
  const end = Date.now() + timeout;
  while (calls(urlPart, { bodies: false }).filter(c => c.status).length <= before) {
    if (Date.now() > end) throw new Error(`pickAndWait: no response from ${urlPart}`);
    await sleep(300);
  }
  await settle(500);
}

async function clearSelect(name) {
  const clear = ng(name) + ' .ng-clear-wrapper';
  if (exists(clear)) await click(clear);
  await settle();
}

// A server-search ng-select wrapped in another component (e.g. <typeahead formControlName>). Types `keyword` when
// given, picks the enabled option containing `text` (or the first once the search answered) and returns its label.
// An empty field afterwards throws instead of letting the case go on without it.
async function pickTypeahead(name, { host = 'typeahead', keyword, text } = {}) {
  const sel = `${host}[formcontrolname="${name}"] ng-select`;
  await click(sel + ' .ng-select-container');
  if (keyword) {
    ab(['keyboard', 'type', keyword]);
    await sleep(600); // the debounced server search fires after the local filter
    idle();
  }
  const enabled = '.ng-dropdown-panel .ng-option:not(.ng-option-disabled)';
  const want = text || keyword || '';
  const has = t => `[...document.querySelectorAll(${JSON.stringify(enabled)})].some(o => o.innerText.includes(${JSON.stringify(t)}))`;
  let target = null;
  if (waitFn(has(want), text ? 15000 : 8000)) target = byText(enabled, want);
  else if (!text) {
    idle();
    if (waitFn(`!!document.querySelector(${JSON.stringify(enabled)})`, 15000)) target = mark(s => document.querySelector(s), enabled);
  }
  if (!target) throw new Error(`pickTypeahead ${name}: no option "${want}"`);
  const label = evaluate(s => document.querySelector(s).innerText.split(/\r?\n/)[0].trim(), target);
  await click(target);
  await settle(1200);
  if (!exists(sel + ' .ng-value')) throw new Error(`pickTypeahead ${name}: "${label}" clicked but the field is still empty`);
  return label;
}

// The message an invalid field shows under itself (FE validation).
const fieldMessage = host => evaluate(h =>
  [...document.querySelectorAll(h + ' .invalid')].map(e => e.innerText).join(' ').replace(/\s+/g, ' ').trim(), host);

// ---------- Angular (dev build only) ----------
// Reads component state the screen does not show: ngState('app-x-detail', 'c => c.lineId').
// Ivy has ng.getComponent; Angular <= 8 (ViewEngine, this SPA) only ng.probe(el).componentInstance.
const NG_COMPONENT = `el => window.ng.getComponent ? window.ng.getComponent(el) : window.ng.probe(el).componentInstance`;
const ngState = (host, fnSrc) => evaluate(`(() => { const el = document.querySelector(${JSON.stringify(host)});
  if (!el || !window.ng) return null; return (${fnSrc})((${NG_COMPONENT})(el)); })()`);

// Calls a method of the component on `host` (a hidden Approve, a disabled Add): the real request, interceptor and
// toast still run. Say it in the intro ("script ฝืนผ่าน window.ng"). Returns 'ok' or why it could not call.
const devCall = (host, method, ...args) => evaluate(`(([h, m, a]) => {
  if (!window.ng) return 'ไม่มี window.ng (ไม่ใช่ dev build)';
  const el = document.querySelector(h);
  if (!el) return 'ไม่มี ' + h;
  (${NG_COMPONENT})(el)[m](...a);
  return 'ok';
})(${JSON.stringify([host, method, args])})`);

// Every invalid control of the screen component's forms (the main form and each table row's `form`), read through
// window.ng. Run it on a record before a case saves it: data that already breaks the form blocks the save, and the case
// fails for a reason that has nothing to do with the change under test. Null when `host` is not on screen.
const invalidControls = host => evaluate(`(() => {
  const el = document.querySelector(${JSON.stringify(host)});
  if (!el) return null; // the screen is not open: null, not an empty "all valid" list
  const c = (${NG_COMPONENT})(el);
  const bad = f => Object.keys(f.controls || {}).filter(k => f.controls[k].invalid);
  const out = [];
  for (const [key, v] of Object.entries(c)) {
    if (v && v.controls && v.invalid) out.push(key + ': ' + bad(v).join(', '));
    if (Array.isArray(v)) v.forEach((r, i) => { if (r && r.form && r.form.invalid) out.push(key + '[' + i + ']: ' + bad(r.form).join(', ')); });
  }
  return out;
})()`);

// ---------- toasts (they fade in ~6-10 s: hover the first one to hold it) ----------
async function toasts(timeout = 8000) {
  ab(['wait', TOAST, '--timeout', String(timeout)], { ok: true });
  await settle(400);
  return evaluate(sel => [...document.querySelectorAll(sel)].map(t => t.innerText.replace(/\s+/g, ' ').trim()), TOAST);
}

const toastKind = () => evaluate(sel => {
  const t = document.querySelector(sel);
  return t ? ((t.className.match(/toast-(error|warning|success|info)/) || [])[1] || '') : '';
}, TOAST);

const holdToast = () => exists(TOAST) && hover(TOAST);

function dismissToasts() {
  evaluate(sel => document.querySelectorAll(sel).forEach(t => t.click()), TOAST);
}

// ---------- ngx-datatable: rows on the current page only ----------
// Plain tables: gridRows('tbody tr', 'td').
const gridRows = (rowSel = 'datatable-body-row', cellSel = 'datatable-body-cell') => evaluate(([r, c]) =>
  [...document.querySelectorAll(r)].map(row => ({
    cells: [...row.querySelectorAll(c)].map(x => x.innerText.replace(/\s+/g, ' ').trim()),
    red: !!row.querySelector('.text-danger'),
  })), [rowSel, cellSel]);

// Column index by header text — never by position (other columns come and go).
const column = (header, headSel = 'datatable-header-cell') => evaluate(([h, s]) =>
  [...document.querySelectorAll(s)].map(x => x.innerText.replace(/\s+/g, ' ').trim()).findIndex(x => x.includes(h)), [header, headSel]);

async function nextGridPage() {
  const next = 'datatable-pager li:not(.disabled) a[aria-label="go to next page"]';
  if (!exists(next)) return false;
  await click(next);
  await settle(500);
  return true;
}

// The grid row holding `text` (e.g. a document number), as a selector; null when not on this page.
const row = text => byText('datatable-body-row', text);
// The expanded part of a row is a div with this class (not an element named datatable-row-detail).
const ROW_DETAIL = '.datatable-row-detail';

async function checkRow(text) {
  const r = row(text);
  if (!r) throw new Error(`checkRow: no row "${text}"`);
  await click(r + ' input[type=checkbox]', { force: true });
}

// Searches a list screen for `text` and returns the row selector. When the default filter hides the row, it tries
// each option of `fallbackSelect`. `input` / `submit` are selectors of the keyword box and the search button.
async function searchRow(text, { input, submit, fallbackSelect } = {}) {
  await type(input, text);
  await click(submit);
  idle();
  await settle(1500);
  let found = row(text);
  if (!found && fallbackSelect) {
    for (const o of await options(fallbackSelect)) {
      await pick(fallbackSelect, o);
      await click(submit);
      idle();
      await settle(1500);
      found = row(text);
      if (found) break;
    }
  }
  return found;
}

// ---------- the API behind the screen (FE = BE checks) ----------
// The screen's own calls, oldest first: method, status, url, request headers and body, response body (JSON parsed).
// filter: a substring without a leading "/" ("api/save"): in 0.45.1 a filter that starts with "/" matches nothing.
function calls(filter, { bodies = true } = {}) {
  return ab(['network', 'requests', '--filter', filter.replace(/^\/+/, '')]).requests.map(r => {
    if (!bodies) return { id: r.requestId, method: r.method, status: r.status, url: r.url, headers: r.headers };
    const d = ab(['network', 'request', r.requestId]);
    let body = d.responseBody;
    try { body = JSON.parse(body); } catch (e) { /* not JSON: keep the text */ }
    return { id: r.requestId, method: r.method, status: r.status, url: r.url, headers: d.headers, request: d.postData, body };
  });
}
const lastCall = filter => calls(filter).pop() || null;

// Waits (30 s) for the answered `method` call of the save button and returns it with `ok`: any 2xx is a success
// (a save often answers 204 No Content, not 200).
async function saveCall(filter, method = 'PUT', timeout = 30000) {
  for (const end = Date.now() + timeout; Date.now() < end; await sleep(500)) {
    const hit = calls(filter, { bodies: false }).filter(c => c.method === method && c.status).pop();
    if (hit) {
      const full = calls(filter).find(c => c.id === hit.id) || hit;
      return Object.assign(full, { ok: full.status >= 200 && full.status < 300 });
    }
  }
  return null;
}
const clearCalls = () => ab(['network', 'requests', '--clear']);

// The headers of the screen's latest own API call that carries Authorization (pass the screen's API path:
// menus, i18n or another module may not carry the company / division / program headers the API needs).
function authHeaders(apiPath = 'api/') {
  const hit = calls(apiPath, { bodies: false }).reverse().find(c => c.headers && Object.keys(c.headers).some(k => /^authorization$/i.test(k)));
  if (!hit) return null;
  const h = Object.assign({}, hit.headers);
  Object.keys(h).filter(k => /^(content-type|content-length)$/i.test(k)).forEach(k => delete h[k]);
  return h;
}

// Calls the API directly (FE bypassed) from the page, with the screen's own headers. Status >= 400 logs API BODY.
async function api(url, { method = 'GET', headers, body } = {}) {
  const res = await evaluate(async ([u, m, h, b]) => {
    const r = await fetch(u, { method: m, headers: Object.assign({}, h, b ? { 'content-type': 'application/json' } : {}), body: b ? JSON.stringify(b) : undefined });
    return { status: r.status, text: await r.text() };
  }, [url, method, headers || authHeaders() || {}, body]);
  let parsed = res.text;
  try { parsed = JSON.parse(res.text); } catch (e) { /* not JSON */ }
  if (res.status >= 400) console.log('API BODY', res.status, res.text.slice(0, 1500));
  return { status: res.status, body: parsed };
}

// The error codes of an API answer, each with its message text from `lookup(code)` (e.g. su_message via db()).
function errorText(res, lookup = () => '') {
  const errs = (res.body && (res.body.errors || res.body.Errors)) || [];
  const list = Array.isArray(errs) ? errs : [].concat(...Object.values(errs));
  return list.map(e => {
    const raw = String((e && (e.code || e.message)) || e);
    const m = raw.match(/(?:message\.)?([A-Z]{2,4}\d{5})/);
    return m ? `${m[1]} ${lookup(m[1]) || ''} ${((e && e.parameters) || []).join(' ')}`.trim() : raw;
  }).join(' | ') || JSON.stringify(res.body).slice(0, 200);
}

// ---------- tabs ----------
function newTab(url, label) {
  ab(['tab', 'new', ...(label ? ['--label', label] : []), url]);
  if (label) ab(['tab', label]); // a CLI-opened tab is not always the active one
  evaluate(fs.readFileSync(CURSOR, 'utf8'));
}
const toTab = ref => ab(['tab', ref]);
const tabs = () => ab(['tab', 'list']);

const shot = name => ab(['screenshot', '--full', path.join(QA_DIR, 'shots', name + '.png')]);

// ---------- read-only database checks (DB_CMD runs one SQL file and prints a tab-separated table, header first) ----------
function db(sql) {
  const file = path.join(QA_DIR, 'q.sql');
  fs.writeFileSync(file, sql);
  const [exe, ...args] = process.env.DB_CMD.match(/"[^"]+"|\S+/g).map(a => a.replace(/^"|"$/g, '').replace('{file}', file));
  const lines = execFileSync(exe, args, { encoding: 'utf8' }).split(/\r?\n/).filter(l => l && !l.startsWith('###'));
  if (lines[0] && lines[0].startsWith('ERR')) throw new Error(lines[0]);
  const head = (lines.shift() || '').split('\t');
  return lines.map(l => Object.fromEntries(l.split('\t').map((v, i) => [head[i], v])));
}

module.exports = {
  launch, login, open, idle, settle, pace, waitFn, exists, mark, byText, click, type, hover, closeOverlay,
  ng, selected, options, pick, pickAndWait, clearSelect, pickTypeahead, fieldMessage, ngState, devCall, invalidControls,
  toasts, toastKind, holdToast, dismissToasts, gridRows, column, nextGridPage, row, ROW_DETAIL, checkRow, searchRow,
  calls, lastCall, saveCall, clearCalls, authHeaders, api, errorText, newTab, toTab, tabs, shot, db, page, ab, evaluate,
};
