// Template: copy to $QA_DIR/cases.js and write one function per test-plan case. Run with plain node (any version):
//   AB_EXE=... SKILL_SCRIPTS=... QA_DIR=... APP_URL=... node $QA_DIR/cases.js        (START=n STOP=m for a range)
const S = process.env.SKILL_SCRIPTS; // this folder
const K = require(S + '/ab-kit');
const Q = require(S + '/qa');
const { run } = require(S + '/runner');

const APP = process.env.APP_URL;

Q.setTopics({
  'TC-UI-01': 'เงื่อนไขค้นหา — cascade',
  'TC-UI-09': 'ไฟล์ที่อ่านไม่ได้',
});

// Every step the tester would do goes through the mouse and keyboard: K.click, K.type, K.pick, K.pickTypeahead,
// K.checkRow, K.searchRow. Never a DOM click through K.evaluate, never an API call to skip a form.
const CASES = [
  // A message the tester must judge: intro (what will happen) -> play -> verdict (expected vs actual).
  async page => {
    const tc = 'TC-UI-09 #1';
    const file = process.env.FILES + '/07-missing-column.csv';
    const src = Q.csvSource(file, 12, 'หัวตารางไม่มี location_code');
    K.open(APP + '/en/enpc03');
    await Q.intro(page, tc, ['เลือกไฟล์ 07', 'กด นำเข้าข้อมูล'], ['toast error "ไม่พบคอลัมน์ location_code ในไฟล์"', 'grid ไม่เปลี่ยน'], src);
    await Q.doing(page, tc);
    K.ab(['upload', 'input[type=file]', file]); // the OS file dialog cannot be driven by the mouse
    K.dismissToasts();
    K.clearCalls();
    await K.click('button:has(i.fa-sync-alt)');
    const t = await K.toasts();
    K.holdToast();
    const api = K.lastCall('api/enpc03'); // what the BE answered: status + body
    await Q.verdict(page, tc, [
      Q.check('toast', 'พบข้อผิดพลาด ไม่พบคอลัมน์ location_code ในไฟล์', t.join(' | ') || '(ไม่มี toast)', t.some(x => x.includes('location_code'))),
      Q.check('สี toast', 'error', K.toastKind() || '(ไม่มี)', K.toastKind() === 'error'),
      Q.check('API status', 400, api ? api.status : '(ไม่มี request)', !!api && api.status === 400),
      Q.check('grid', '0 แถว', `${K.gridRows().length} แถว`, K.gridRows().length === 0),
    ], src);
  },
];

(async () => {
  const page = K.launch(APP);
  K.login('!!document.querySelector("app-sidebar")'); // an element only the logged-in screen has
  await run(page, CASES);
  process.exit(0);
})().catch(e => { console.log('ERROR', e.stack); process.exit(1); });
