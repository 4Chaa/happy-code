// Checks ab-kit against a small page in a hidden Chrome (no app, no login). Run it after changing ab-kit.js or updating agent-browser:
//   AB_EXE=<agent-browser.exe> QA_DIR=<scratch dir> node self-check.js
// Prints one line per check and exits 1 when any fails.
process.env.AB_SESSION = 'kit-self-check';
process.env.HUMAN_PACE = '0';
const http = require('http');
const { spawn } = require('child_process');

const PAGE = `<!doctype html><meta charset="utf-8"><style>
 body{margin:0;height:3000px;font:16px sans-serif} header{position:fixed;top:0;left:0;right:0;height:80px;background:#ccc;z-index:5}
 #near{margin-top:120px} #far{position:absolute;top:2500px} div.loading{position:fixed;inset:0;background:#0003;z-index:9}
 #stuck{position:absolute;top:300px;left:300px} #lid{position:absolute;top:280px;left:280px;width:200px;height:80px;background:#f99;z-index:6}
 .modal{position:absolute;top:400px;left:20px;padding:20px;border:1px solid}
</style><header>header</header>
<button id="near">ไม่อนุมัติ</button> <button id="ok">อนุมัติ</button><button id="far">far</button>
<button id="stuck">stuck</button><div id="lid"></div>
<div class="modal"><select-input formcontrolname="reason"><ng-select><div class="ng-select-container">pick <span class="ng-value-label"></span><span class="ng-arrow-wrapper"> v </span></div></ng-select></select-input></div>
<script>
 window.log = [];
 for (const b of document.querySelectorAll('button')) b.onclick = e => log.push(b.id + (e.isTrusted ? '' : ' fake'));
 const cover = ms => { const d = document.createElement('div'); d.className = 'loading'; document.body.append(d); setTimeout(() => d.remove(), ms); };
 const panel = () => document.querySelector('.ng-dropdown-panel');
 document.querySelector('.ng-select-container').onclick = e => {
   if (panel()) { if (e.target.className === 'ng-arrow-wrapper') panel().remove(); return; }
   const p = document.createElement('div'); p.className = 'ng-dropdown-panel';
   p.innerHTML = '<div class="ng-option">reason one</div><div class="ng-option">reason two</div>';
   p.onclick = x => { document.querySelector('.ng-value-label').textContent = x.target.textContent; p.remove(); };
   document.querySelector('.modal').append(p);
 };
 addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelector('.modal').remove(); });
</script>`;

const server = http.createServer((req, res) => {
  if (req.url.startsWith('/api/slow')) return void setTimeout(() => res.end('{}'), 1500);
  res.setHeader('content-type', 'text/html; charset=utf-8');
  res.end(PAGE);
});

// The kit calls the CLI synchronously, so the page must be served by another process: this file with "serve".
if (process.argv[2] === 'serve') {
  server.listen(0, '127.0.0.1', () => console.log(server.address().port));
} else {
  const child = spawn(process.execPath, [__filename, 'serve']);
  child.stdout.once('data', async d => {
    const K = require('./ab-kit');
    let failed = 0;
    const check = (name, ok, detail = '') => { if (!ok) failed++; console.log(ok ? 'ok  ' : 'FAIL', name, detail); };
    const log = () => K.evaluate(() => window.log.splice(0).join(','));
    const timed = async f => { const s = Date.now(); const error = await Promise.resolve().then(f).then(() => '', e => e.message); return { ms: Date.now() - s, error }; };
    try {
      K.ab(['open', `http://127.0.0.1:${String(d).trim()}/`]);
      let r = await timed(() => K.click('#near'));
      check('click is a real mouse press', await log() === 'near', r.error);
      check('click takes under 1 s at pace 0', r.ms < 1000, r.ms + ' ms');
      r = await timed(() => K.click('#far'));
      check('click scrolls to a target off screen', await log() === 'far', r.error);
      await K.click('#near');
      check('click scrolls back from under the header', await log() === 'near');
      K.evaluate(() => cover(1200));
      r = await timed(() => K.click('#ok'));
      check('click waits for the loading cover', await log() === 'ok' && r.ms >= 1000, r.ms + ' ms');
      await K.click(K.byText('button', 'อนุมัติ', { exact: true }));
      check('byText exact does not take ไม่อนุมัติ', await log() === 'ok');
      check('byText without exact takes the first that contains it', K.evaluate(s => document.querySelector(s).id, K.byText('button', 'อนุมัติ')) === 'near');
      K.evaluate(() => { fetch('/api/slow'); });
      r = await timed(() => K.idle());
      check('idle waits for an unanswered api request', r.ms >= 1200 && r.ms < 6000, r.ms + ' ms');
      r = await timed(() => K.idle());
      check('idle is quick on a quiet page', r.ms < 800, r.ms + ' ms');
      const options = await K.options('reason');
      check('options reads the list', options.join() === 'reason one,reason two', options.join());
      check('options closes the dropdown but not the popup', !K.exists('.ng-dropdown-panel') && K.exists('.modal'));
      await K.pick('reason', 'reason two');
      check('pick selects', K.selected('reason') === 'reason two');
      r = await timed(() => K.click('#stuck'));
      check('click refuses a covered target and names the cover', /covered by div/.test(r.error) && await log() === '', r.error);
    } catch (e) {
      check('no crash', false, e.stack);
    }
    K.ab(['close'], { ok: true });
    child.kill();
    process.exit(failed ? 1 : 0);
  });
}
