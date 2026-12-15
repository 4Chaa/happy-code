// agent-browser driver for happy-screen-test. Replaces Playwright: every call is one agent-browser CLI command
// against a daemon that keeps the browser open. `page` is a small shim with the two methods qa.js / runner.js use
// (evaluate, waitForTimeout), so those files run unchanged.
// Env: AB_EXE (the native agent-browser binary; default `agent-browser` on PATH), AB_SESSION (default "qa").
// On Windows point AB_EXE at the .exe: the npm wrapper is a .cmd that execFileSync cannot start, and it needs Node >= 22.
const { execFileSync } = require('child_process');

const EXE = process.env.AB_EXE || 'agent-browser';
const SESSION = process.env.AB_SESSION || 'qa';
// ng serve can take ~45 s to answer the first page: the CLI default (25 s) is too short for open / wait.
process.env.AGENT_BROWSER_DEFAULT_TIMEOUT = process.env.AGENT_BROWSER_DEFAULT_TIMEOUT || '120000';

// One CLI call. Returns data (JSON mode); throws with the CLI's error text.
function ab(args, { input, ok = false } = {}) {
  let out;
  try {
    out = execFileSync(EXE, ['--session', SESSION, ...args, '--json'], { input, encoding: 'utf8', maxBuffer: 64 << 20 });
  } catch (e) {
    out = e.stdout || '';
    if (!out) throw new Error(`agent-browser ${args[0]}: ${e.stderr || e.message}`);
  }
  const res = JSON.parse(out.trim().split(/\r?\n/).pop());
  if (!res.success && !ok) throw new Error(`agent-browser ${args.join(' ').slice(0, 80)}: ${res.error}`);
  return res.success ? res.data : null;
}

// Runs JS in the active tab. fn: a function (called with arg, Playwright-style) or a script string.
function evaluate(fn, arg) {
  const src = typeof fn === 'function' ? `(${fn})(${JSON.stringify(arg === undefined ? null : arg)})` : String(fn);
  return ab(['eval', '--stdin'], { input: src }).result;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

// The shim qa.js / runner.js / recorder.js see. Sync CLI calls wrapped as promises.
const page = {
  evaluate: async (fn, arg) => evaluate(fn, arg),
  waitForTimeout: sleep,
};

module.exports = { ab, evaluate, page, sleep, SESSION };
