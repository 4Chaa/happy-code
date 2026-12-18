# happy-screen-test — reference

## Scripts

| Script | ทำอะไร | Env |
|---|---|---|
| `ab.js` | `ab(args, { input, ok })` = agent-browser หนึ่งคำสั่ง (`--session qa --json`, คืน `data`, พังแล้ว throw ข้อความของ CLI เว้น `ok: true` คืน `null`), `evaluate(fn \| string, arg)` ผ่าน `eval --stdin`, `page` ตัวกลาง (`evaluate`, `waitForTimeout`) ให้ `qa.js` / `runner.js` / `recorder.js`; ตั้ง `AGENT_BROWSER_DEFAULT_TIMEOUT=120000` | `AB_EXE`, `AB_SESSION`=qa |
| `cursor.js` | จุดแดงตามเมาส์ (init script ทุกหน้า) | — |
| `qa.js` | กล่องบนจอ (หัว = รหัสเคส + เรื่อง + สรุป "ไม่ผ่าน 1 จาก 3 ข้อ", ปุ่ม ย่อ / ย้ายมุม เป็นไอคอนเล็ก; ลากหัวกล่องย้ายได้อิสระ จำตำแหน่งจนกดปุ่มย้ายมุม; ปุ่มตัดสินใจล่างขวา): `setTopics`, `intro` (ขั้นตอน \| ที่ถูกต้อง คู่กัน แล้วข้อมูลต้นทาง), `doing` (แค่ badge "กำลังเล่น · รหัสเคส" มุมขวาล่าง คลิกทะลุ ไม่บังจอ), `waitFor(page, tc, steps, done, { minutes, every })` (กล่องสีม่วง "รอคุณทำ" ไม่มีปุ่ม สำหรับขั้นที่ผู้ทดสอบทำนอกจอ เช่นรัน SQL บน dev; เช็ค `done` ทุก 2 วินาทีจนจริงแล้วทำต่อเอง → `true`, หมดเวลา → `false`), `verdict` (ผล \| เรื่องที่ตรวจ \| ที่ถูกต้อง \| ที่ระบบได้, ข้อไม่ผ่านแดงทั้งแถว; `{ once: true }` ซ่อน ทำซ้ำ; มีข้อไม่ผ่าน → พิมพ์ `CHECK RED <tc> :: <ข้อ: want, got>` ก่อนเปิดกล่อง; กด ถัดไป = กดสองครั้ง + `USER OVERRIDE`), `check`, `savedCheck(tc, label)` (ค่าที่ผู้ทดสอบเห็นในเคสก่อน จาก `user-verdicts.jsonl`), `csvSource`, `Jump` | `QA_DIR` (เก็บ `user-verdicts.jsonl`) |
| `runner.js` | `run(page, cases)` — วนเคส, ย้อน / ทำซ้ำ / ข้าม | `START`, `STOP` |
| `recorder.js` | `start(page)`, `read(page)`, `timeline(rec)` — บันทึก toast + progress ต่อ tab | — |
| `ab-kit.js` | Browser: `launch(url)` (headed, profile ใน `QA_DIR`, ขนาดหน้าต่างตายตัว, จุดแดง) → คืน `page`, `login(readyJs)`, `open(url)`, `idle()` (ไม่มี request `QA_API` ค้างและไม่มีตัวหมุน `QA_LOADING` สองครั้งติดกัน ~0.3 วินาที), `waitFn(js, ms)`, `exists`, `closeOverlay(sel)`, `pace()`, `mark(find, arg)` / `byText(sel, text, { exact })` (ติด `data-qa-t` แล้วคืน selector). เมาส์/คีย์บอร์ดแบบคน (selector = CSS string): `click(sel, { force })` (เมาส์จริง: เลื่อนไป หยุดให้เห็น กด · เลื่อนจอเฉพาะเมื่ออยู่นอกจอ · รอตัวหมุนหาย · มีอะไรทับ = throw ชื่อตัวที่ทับ), `type`, `hover`. Angular + ng-select + ngx-datatable + ngx-toastr: `pick(name, text)` (ลองซ้ำ 5 ครั้งเมื่อ list ยังโหลดไม่เสร็จ), `pickAndWait(name, text, 'api/<path>')`, `options`, `selected`, `clearSelect`, `pickTypeahead(name, { host, keyword, text })`, `fieldMessage`, `ngState(host, 'c => ...')`, `invalidControls(host)` (ช่องที่ไม่ผ่านกฎของฟอร์มหลัก + ทุกแถวตาราง), `toasts`, `toastKind`, `holdToast`, `dismissToasts`, `gridRows(rowSel, cellSel)` → `[{ cells, red }]`, `column`, `nextGridPage`, `row(text)` → selector, `ROW_DETAIL`, `checkRow`, `searchRow`. Negative path ที่จอกันไว้ (dev build): `devCall`. API (FE = BE เท่านั้น): `calls(filter)` / `lastCall(filter)` → `{ method, status, url, headers, request, body }` (response body จริง), `saveCall(filter, method)` → call ที่ตอบแล้ว + `ok` (2xx), `clearCalls`, `authHeaders('api/<screen>')`, `api(url, { method, headers, body })`, `errorText`. Tab: `newTab(url, label)`, `toTab(ref)`, `tabs`. DB read-only: `db`. `shot` | `QA_DIR`, `CHROME`, `QA_WINDOW`=1600,960, `HUMAN_PACE` (0.6) / `$QA_DIR/pace`, `QA_API` (`api/`), `QA_LOADING` (`div.loading`), `DB_CMD` |
| `self-check.js` | ตรวจ `ab-kit.js` กับหน้าทดลองใน Chrome ที่ซ่อนหน้าต่าง (คลิก, รอ, dropdown ใน popup) — รันหลังแก้ `ab-kit.js` หรืออัปเดต agent-browser; พิมพ์ `ok` / `FAIL` ทีละข้อ | `AB_EXE`, `QA_DIR`, `AGENT_BROWSER_EXECUTABLE_PATH` (chrome.exe) |
| `example-cases.js` | แม่แบบไฟล์เคส | `SKILL_SCRIPTS`, `APP_URL`, `FILES` |

รัน: `node $QA_DIR/cases.js` (Node ใดก็ได้ ≥ 14; ไม่ใช้ playwright). คำสั่ง agent-browser ตรง ๆ ใช้ session เดียวกัน:
`"$AB_EXE" --session qa snapshot -i`, `... screenshot x.png`, `... network requests --filter api/x`, `... close`.
Log ที่ script พิมพ์: `LOGIN NEEDED|LOGGED IN`, `CASE n`, `INTRO`, `REPLAY`,
`CHECK RED`, `WAITING USER`, `USER NEXT|OVERRIDE|FAIL|RETRY|BACK|SKIP|START`, `WAITING <tc> :: <สิ่งที่ผู้ทดสอบต้องทำ>`,
`WAIT OK|TIMEOUT`, `RUN DONE`, `ERROR`.

## กับดักที่เจอจริง

| อาการ | สาเหตุ | ทางแก้ |
|---|---|---|
| `spawn UNKNOWN` / Permission denied ตอนเปิด browser | sandbox บล็อก chrome.exe | รัน `cases.js` นอก sandbox (เฉพาะคำสั่งนี้) |
| `npm i -g agent-browser` ไม่ได้ / `execFileSync` เรียกไม่ขึ้น | ตัว npm ต้องการ Node ≥ 22 และเป็น `.cmd` | ติดตั้ง binary native (`@agent-browser/cli-win32-x64-msvc`) ลง `QA_DIR/tools` แล้วตั้ง `AB_EXE` (SKILL ข้อ 1.8) |
| `open` timeout 25000ms ครั้งแรก | ng serve ตอบหน้าแรกช้า (~45 วินาที) | `ab.js` ตั้ง `AGENT_BROWSER_DEFAULT_TIMEOUT=120000` |
| คลิกไม่ได้ "covered by ... nav#sidebar" | profile จำหน้าต่างแคบไว้ → sidebar ของ SPA กลายเป็น overlay ทับฟอร์ม (agent-browser ไม่คลิกทะลุ — ดี) | `launch` ส่ง `--window-size` (`QA_WINDOW`); อย่าใช้ `set viewport` ระหว่าง login redirect (daemon ไม่ตอบ) |
| รัน `cases.js` ใหม่แล้ว flag ไม่เปลี่ยน (หน้าต่าง, profile) | flag ตอนเปิดติดไปกับ session ที่เปิดอยู่ | `"$AB_EXE" --session qa close` ก่อน launch |
| `network requests --filter /api/` ไม่เจออะไร | filter ที่ขึ้นต้นด้วย `/` ไม่ตรง (0.45.1) | `K.calls('api/x')` (ตัด `/` หน้าให้แล้ว) |
| `find text "เริ่ม"` หาปุ่มไม่เจอ | ข้อความอยู่ข้าง SVG | `find role button --name "เริ่ม"` หรือ `K.byText` |
| `tab label` ไม่มี / tab ใหม่ไม่ขึ้นหน้า | tab ที่ CLI เปิดอาจอยู่ background | `K.newTab(url, label)` (`tab new --label` แล้ว `tab <label>`) |
| `K.api` / `K.evaluate` พัง "CDP command timed out: Runtime.evaluate" | eval หยุดที่ 30 วินาที (endpoint ช้า / API ค้าง) | ดู API ก่อน (ยิงตรงก็ค้าง = server); endpoint หนักให้เล่นผ่านจอแล้วรอด้วย `K.calls` |
| `fetch` "Failed to parse URL" ใน `K.api` | tab ไม่ได้อยู่บน origin ของแอป (about:blank หลัง SPA restart) | `K.open(APP_URL)` ก่อนยิง |
| `window.ng.getComponent is not a function` | Angular ≤ 8 (ViewEngine) มีแค่ `ng.probe(el).componentInstance` | `K.ngState` / `K.devCall` เลือกให้เอง |
| ไม่เจอ toast | ngx-toastr ใช้ `.ngx-toastr` ไม่ใช่ `.toast` | `K.toasts` |
| toast หายก่อนคนอ่าน | หายเองใน 6–10 วินาที | `K.holdToast` + ใส่ข้อความ toast ลงตาราง verdict |
| ค่าใน grid ผิดคอลัมน์ | อ่านด้วยตำแหน่ง แต่มีคอลัมน์ต่อท้าย | `K.column('หัวคอลัมน์')` |
| ตรวจไม่ครบทุกแถว | grid แบ่งหน้า 10 แถว | `K.nextGridPage` |
| datepicker อ่านค่าผิด | มี input 2 ช่อง | เลือก `datepicker input` ช่องแรก |
| API ตอบ 401 ตอนยิงตรง | token เก่า (SPA ต่ออายุเอง) | `K.authHeaders('api/<screen>')` อ่าน header ล่าสุดทุกครั้ง |
| API ตอบ 404 / ไม่มีสิทธิ์ ทั้งที่จอเปิดได้ | header มาจาก request ที่ไม่ใช่ API ของจอ (ไม่มี `company`/`division`/`program`) | `K.authHeaders('api/<screen>')` |
| รอ response ของ import / save ไฟล์ใหญ่แล้ว timeout | ใช้เป็นนาที | `pickAndWait(..., timeout)` / วน `K.calls` 5 นาทีสำหรับ endpoint หนัก |
| หาช่องค้นหาไม่เจอใน tab ที่เปิดกลาง job | การ์ด progress ซ่อนฟอร์ม (ถูกต้องตาม design) | รอ `.progress-bar` หรือฟอร์ม อย่างใดอย่างหนึ่ง (`K.waitFn`) |
| ไฟล์ดาวน์โหลด | ปุ่มดาวน์โหลดเปิด dialog / ชื่อชั่วคราว | `"$AB_EXE" --session qa download <sel> <path>` (`K.ab(['download', sel, path])`) |
| หน้าโหลดไม่ขึ้นชั่วคราว | ng serve กำลัง rebuild | retry; ดู release date บนจอ |
| เคส error path บนจอไม่ทำงาน | interceptor toast แล้วกลืน error (`of()`) | เคสที่ต้องจบสถานะเมื่อ error → ทดสอบ error path บนจอเสมอ |
| หลัง login หน้าไม่ใช่จอที่ต้องการ | redirect ไป dashboard | `K.login` แล้ว `K.open(<จอ>)` |
| ค้าง `LOGIN NEEDED` ทั้งที่ login แล้ว | `readyJs` ไม่จริงในจอนี้ (เช่น `app-sidebar` ซ่อน) | หา element จาก layout จริงก่อน; ลอง `K.evaluate(readyJs)` กับหน้าจริง |
| เช็ค server แล้วไม่เจอ port | dev server ฟังแค่ `::1`, grep `netstat` พลาด | `Get-NetTCPConnection -State Listen` (ได้ pid, เวลาเริ่ม) |
| ข้อความ error ของ API ทำ query พัง | เอาข้อความ exception ไปต่อเป็น SQL | `errorText(res, lookup)` lookup เฉพาะ code รูป `EN00023` |
| ค้นหาแล้วไม่เจอ record ที่เพิ่งสร้าง | filter เริ่มต้นของจอค้นหา (เช่น ระบบการศึกษา) ไม่ตรงกับ record | `K.searchRow(key, { input, submit, fallbackSelect })` |
| ผลค้นตอนเปิดจอไม่ใช่ default | จอจำเงื่อนไขค้นหาครั้งก่อน (saver) | ตั้งช่องค้นหาเองทุกครั้ง; ห้ามเดาจากผลตอนเปิด |
| เลือกใน typeahead ไม่เจอด้วยรหัส | ตัวเลือกแสดงชื่อ ไม่ใช่รหัส | `K.pickTypeahead(name, { text })` เลือกด้วยชื่อหรือตัวแรก แล้วใส่ชื่อที่เลือกในตาราง verdict |
| typeahead ขึ้น "ไม่พบข้อมูล" / Loading ค้าง | ช่องที่ typeahead ส่งเป็นเงื่อนไข (ปี / ภาค / ระดับ) ยังว่าง หรือ API ค้าง | เลือกช่องต้นทางก่อน; ดู URL ใน `K.calls('<endpoint>')` ว่าส่งอะไร |
| ติ๊ก checkbox ใน grid ไม่ได้ | custom-control: input ซ่อนใต้ label ว่าง | `K.checkRow(text)` — เมาส์ไปที่กล่องแม่ของ input |
| แก้ `cases.js` แล้วกด ทำซ้ำ ยังพังแบบเดิม | process เดิมโหลดโค้ดเก่าไว้ | `TaskStop` แล้วรันใหม่ด้วย `START=n` |
| query ตรวจ DB ได้ `Reading as 'System.Object' is not supported ... regclass` | reader อ่าน type ระบบไม่ได้ | cast เป็น `::text` |
| ผลที่คาดไม่ตรงกับระบบ แต่ระบบถูก | เขียนผลที่คาดจากความเข้าใจ ไม่ได้อ่านกฎ | อ่าน method ที่ตัดสินผล (เช่น `NeedsExamSeat`) แล้วอ้าง `file:line` ใน test plan |
| แถว import แดง "ไม่มีสิทธิ์ศูนย์…" ปุ่มบันทึกถูกปิด | ผู้ใช้ไม่มีสิทธิ์ข้อมูลที่ไฟล์ใช้ | precondition สิทธิ์ข้อมูลใน test plan; ถาม user ก่อนเล่น |
| บัญชีทดสอบ login ไม่ได้ / เมนูหรือปุ่มไม่ขึ้น | บัญชีใช้ provider อื่น (AD) หรือไม่มี profile / สิทธิ์คณะที่เคสต้องใช้ | preflight ผู้ใช้ทดสอบ (SKILL ข้อ 1.4) ก่อนเปิด browser |
| เปิด Chrome ทดสอบแล้วหน้าว่าง / ต่อไม่ได้ | SPA ไม่ได้รัน (มีแค่ API) | preflight เปิด `APP_URL` ให้ได้ก่อน; ให้ user start เอง |
| Chrome ถูกคลิกสองชุด / เคสเก่าเล่นซ้อนเคสใหม่ | `TaskStop` หยุด shell แต่ลูก node (`cases.js`) ยังรัน | หยุด node ค้างก่อนรันทุกครั้ง (Pattern ด้านล่าง) |
| check ผ่าน แต่ dropdown บนจอว่าง | check อ่านค่าในฟอร์ม; list ไม่มีค่านั้นจอจึงแสดงว่าง | อ่าน `K.selected(name)` (ข้อความที่จอแสดง) |
| อ่านผลแล้วได้ของเก่า ทั้งที่ระบบถูก | รอเวลาตายตัว; call แรกหลัง restart API ช้าเป็นวินาที | `K.pickAndWait` / `K.waitFn` / `K.calls` ของ request ขั้นนั้น |
| อ่าน state ของ component แล้วได้ `null` | อ่านก่อนจอ (เช่น detail หลังคลิกเลขใบ) ขึ้น | `K.waitFn('!!document.querySelector("app-<screen>-detail")')` ก่อน `K.ngState` |
| ค้นหา record ไม่เจอ ทั้งที่มีใน DB | ช่องค้นหาตั้ง default คนละปี / ภาคกับ record | ตั้งค่าช่องค้นหาก่อนค้น; เขียนค่าไว้ในข้อมูลทดสอบของ test plan |
| เลือกนักศึกษาแล้วค่าหาย / ได้คนละคน | ค่า default (ปี/ภาค) โหลดทีหลังแล้วล้างช่องที่ผูกกัน | `K.idle()` หลังเปิดจอและหลังเลือกช่องต้นทาง แล้วอ่าน `K.selected` ซ้ำ |
| ไม่มีกลุ่มเรียน / ตัวเลือกที่คาด | ยังไม่ได้ตั้งปี/ภาคที่ข้อมูลทดสอบอยู่ (จอใช้ default ปีอื่น) | ตั้งปี/ภาคก่อนแล้ว `K.idle()`; เขียนปี/ภาคไว้ในขั้นตอนของ intro |
| จำนวนแถวที่คาดเกินจากที่จอแสดง | query ไม่ใส่ filter ตั้งต้นของจอ (เช่น ระบบการศึกษา) | ใส่ค่า default ของช่องค้นหาใน query นับ |
| ยิง API ตรงได้ 400 JSON parse error | body ประกอบเองผิด type (object แทน string) | ลอก body จาก `K.lastCall(...).request` แล้วแก้เฉพาะ field ที่ทดสอบ |
| กด ทำซ้ำ แล้วเคสพัง | เคสต่อจากสถานะที่ขั้นก่อนเปลี่ยนไปแล้ว (ทำซ้ำไม่ได้) | อ่านสถานะก่อนเล่น หรือ `verdict(..., { once: true })` |
| ผู้ทดสอบตีตกเพราะ "เปิดผิดใบ" ทั้งที่ตั้งใจ | intro ไม่บอกว่าขั้นนั้นใช้ record คนละใบ | ใส่เลข record และเหตุผลใน intro / verdict |
| ผู้ทดสอบอยากเห็น error บนจอ แต่เคสยิง API เงียบ ๆ | negative path ที่จอกันไว้ ไม่มีปุ่มให้กด | `K.devCall` ให้ FE ยิง request จริง → toast ขึ้นบนจอ; ใส่สีด้วย `K.toastKind` |
| toast สีไม่ตรงที่คาด | interceptor แยกสีตาม status (เช่น 403 = warning เหลือง, 400 = error แดง) | อ่าน interceptor ก่อนเขียนผลที่คาด; ตรวจด้วย `K.toastKind` |
| ผู้ทดสอบบอกว่าช้า แล้วหยุด run เพื่อเปลี่ยน `HUMAN_PACE` → ผลที่กดไปแล้วหาย | ความเร็วอ่านตอนเริ่ม process | เขียนเลขลง `$QA_DIR/pace` (อ่านใหม่ทุกขั้น) |
| ตั้ง pace 0 แล้วยังช้า เปิด record หนึ่งใบเกือบครึ่งนาที | คำสั่งของ agent-browser เอง: `click` + `scrollintoview` ตอนเปิดด้วย `--input-mode smooth` 3.3 วินาทีต่อคลิก, `wait --load networkidle` 1.2 วินาทีต่อครั้ง | `K.click` / `K.idle` เลี่ยงให้แล้ว — อย่าเรียก `K.ab(['click', …])` หรือ `networkidle` ตรง ๆ; ช้าอีก → จับเวลาทีละคำสั่ง |
| popup หายไปเองหลังเลือก dropdown ข้างใน | กด Escape เพื่อปิด dropdown แล้ว popup ปิดตาม | `K.options` / `K.pick` ปิดด้วยลูกศรของ dropdown; อย่าส่ง Escape ตอน popup เปิดอยู่ |
| กด "อนุมัติ" แต่ไปโดน "ไม่อนุมัติ" | หาปุ่มด้วยข้อความบางส่วน | `K.byText(sel, 'อนุมัติ', { exact: true })` |
| typeahead ไม่มีนักศึกษา / record ที่เตรียมไว้ ทั้งที่มีใน DB | จอกรองด้วยสถานะ (เช่น พ้นสภาพ) ที่ query หา record ไม่ได้ใส่ | อ่าน SQL ของ typeahead นั้นแล้วใส่เงื่อนไขเดียวกันตอนหา record (SKILL ข้อ 0) |
| user รัน script แล้ว verify ขึ้น true แต่สิทธิ์ไม่ครบ | โปรแกรม DB รันไม่ครบทุกคำสั่ง และ verify เช็กแค่บางแถว | query ทุกแถวที่ script เขียน · แก้ verify ให้คืนหนึ่งคอลัมน์ต่อหนึ่งสิ่งที่เขียน |
| waiter บอกว่าเคสพัง ทั้งที่ยังเล่นอยู่ | `grep` เจอ `ERROR` ของ run ก่อนใน log เดียวกัน | จำเลขบรรทัดตอนเริ่มรอ แล้วอ่านตั้งแต่บรรทัดนั้น (`tail -n +$L`) |
| คลิกไม่ได้ "covered by div.overlay" ตอนจอแคบกว่า breakpoint ของ sidebar | sidebar เปิดเป็น overlay ทับฟอร์ม | `K.closeOverlay()` หลัง `K.open` (คลิกพื้นที่มืดแบบคน) |
| หาแถวที่กางออก (row detail) ไม่เจอ ทั้งที่กางแล้ว | ngx-datatable ใช้ `div.datatable-row-detail` ไม่ใช่ element ชื่อนั้น | `K.ROW_DETAIL` |
| check "PUT 200" แดง ทั้งที่บันทึกสำเร็จ | API ตอบ 204 No Content | `K.saveCall(filter, 'PUT')` → `.ok` = 2xx |
| กดบันทึกแล้วได้แต่ toast "กรุณาตรวจสอบข้อมูล …" หลาย tab | record ใน dev ขัดกฎฟอร์มอยู่ก่อน (ไม่ใช่งานที่ทดสอบ) | preflight `K.invalidControls(host)` ข้อ 1.5 แล้วเลือกใบอื่น |
| check layout พัง `Cannot read properties of null` กลางรอบ | user แก้ markup ของจอ (WIP) หลังเขียนเคส | check อ่านตำแหน่ง / ขนาดของช่อง ไม่ผูก class · ดูเวลาแก้ไฟล์ก่อนเคส layout |
| ตาราง FE = BE ขึ้น "(ยังไม่ได้เล่น TC ก่อน)" หลังรันด้วย `START=n` | ค่าส่งต่อเก็บในหน่วยความจำของ process เก่า | `Q.savedCheck(tc, label)` |
| `.ps1` ที่มีภาษาไทย parse error / ตัวเพี้ยน | Windows PowerShell 5.1 อ่าน UTF-8 ไม่มี BOM เป็น ANSI | เซฟ `.ps1` เป็น UTF-8 with BOM |
| `DB_CMD` ที่เป็น Python พิมพ์ไทยพัง | `python -I` ไม่อ่าน `PYTHONIOENCODING` | `python -I -X utf8 <script>` |
| คลิก radio / ช่องในแถวแล้วค่าไม่เปลี่ยน (check แดง "ค่าบนจอ") | control ยัง disabled: จอเปิดให้แก้หลัง response ที่มาทีหลัง detail (เช่น `event-permissions` ช้ากว่า ~1.5 วินาที) | helper เปิด record รอทั้ง detail และ response ที่เปิด control (`K.calls`) ก่อนคืนค่า; `K.idle()` ไม่พอเพราะ request นั้นเริ่มหลัง idle |
| แถวที่ควรกางกลับหุบ แล้วหาช่องในแถวไม่เจอ | หา element ไม่เจอ (ยังไม่ render / selector ผิด) แล้วกด toggle ทั้งที่แถวกางอยู่แล้ว | รอ element ก่อน (`K.waitFn` ~3 วินาที) ค่อย toggle; toggle แล้วรออีกครั้ง |
| typeahead "เลือก" แล้วช่องยังว่าง | พิมพ์แบบคน → ตัวเลือกขึ้นจากรายการเดิมก่อน แล้วคำค้นถูกส่งไป server (debounce) · คลิกก่อนผลค้นกลับ = รายการใหม่มาแทน · ตัวเลือก disabled "ไม่พบข้อมูล" | `K.pickTypeahead` รอ idle หลังพิมพ์, ข้ามตัวเลือก disabled, throw ถ้าช่องยังว่าง |
| กล่อง `waitFor` ม่วงค้างทั้งที่ผู้ทดสอบทำแล้ว | เงื่อนไขอ่านผิด element | ลอง `done()` กับหน้าจริงครั้งเดียวก่อนรัน; จริงอยู่แล้ว → ข้ามกล่อง (`(await done()) \|\| await Q.waitFor(...)`) |
| regex ใน `cases.js` ไม่ตรงทั้งที่ข้อความบนจอถูก | แก้ไฟล์ผ่าน heredoc + python: `\b` / `\s` กลายเป็น backspace / escape หาย — `node --check` ไม่จับ | แก้ `cases.js` ด้วย Edit tool; สงสัย → `grep -P '\x08'` |
| เคสแรกหลัง waiter พังที่จอค้นหา (ตัวหมุนไม่หาย) | waiter เห็น API process ใหม่แล้วเริ่ม แต่ user restart ซ้ำ / API ยังอุ่นเครื่อง | waiter ต้องเห็น endpoint ใหม่ตอบ (401 / 400 ไม่ใช่ 404 / 000) แล้วรออีก ~30 วินาที; `StartTime` เป็น null ระหว่าง restart — กันไว้ |
| ผลที่คาดของโมดูลอื่นผิด (เช่น "วิชาเข้าใบลงทะเบียนเดิม") | ระบบปลายทางสร้าง record แบบของตัวเอง (ลงทะเบียนเพิ่ม = ใบใหม่ `20A1`) | query ข้อมูลจริงที่โมดูลพี่น้องเคยสร้าง (`created_program`, ประเภท) ก่อนเขียนผลที่คาด |

## Pattern ที่ใช้บ่อย
- **เล่นจอแบบคน:** `await K.type('textbox[formcontrolname="enInfo"] input', code)` →
  `await K.click('button:has(i.fa-search)')` → `await K.click(K.row(code) + ' a')`.
  ฟอร์มยาว (ที่อยู่, การศึกษา, ผู้ปกครอง) กรอกทีละช่องบนจอ — เขียน helper ต่อ section ใน `cases.js` เช่น `fillAddress(a)`
  แล้วใช้ซ้ำทุกเคส. ห้ามยิง API สร้างแทน.
- **เปิด record (เล่นต่อบนจอเดิมได้):** จอเปิดใบนั้นอยู่แล้วและสถานะตรงกับ DB → ไม่ต้องทำอะไร; `fresh` = อ่านค่าที่บันทึกจริงด้วยการ refresh
  ไม่ใช่ค้นหาใหม่:
  ```js
  const shownNo = () => K.ngState(DETAIL, 'c => c.master && c.master.docNo');
  async function openRecord(no, { fresh = false } = {}) {
    if (shownNo() === no) {
      if (!fresh && statusOnScreen() === statusInDb(no)) return;
      K.clearCalls(); K.ab(['reload']); await detailReady();
      if (shownNo() === no) return;
    }
    await openList(); await K.click(await K.searchRow(no, { input, submit }) + ' a'); await detailReady();
  }
  ```
- **สลับผู้ใช้กลางรอบ:** ผู้ทดสอบ logout / login เอง script รอจนชื่อผู้ใช้บนจอตรง แล้วเล่นต่อ; login ถูกคนอยู่แล้ว = ไม่ขึ้นกล่อง:
  ```js
  const who = () => K.evaluate(s => { const e = document.querySelector(s); return e ? e.innerText.trim().toLowerCase() : ''; }, USER_NAME);
  async function asUser(page, tc, user) {
    const ok = () => { try { return who().includes(user); } catch (e) { return false; } }; // the login page is another site
    if (!ok() && !await Q.waitFor(page, tc, [`กด Logout แล้ว login เป็น ${user}`], ok, { minutes: 60 })) throw new Error('not logged in as ' + user);
  }
  ```
- **เคสที่เปลี่ยนสถานะ record:** เช็กสถานะเริ่มต้นใน DB ก่อนเล่น (`if (stage(no) !== want) throw …`) — รันใหม่ด้วย `START=n` ผิดเลขจะหยุดก่อนกดอะไร.
- **element ที่หาด้วยข้อความ / โครงสร้าง:** `const sel = K.mark(([t]) => [...document.querySelectorAll('li')].find(e => e.innerText.includes(t)), ['ปี 2569'])`
  → `await K.click(sel)`. function ของ `mark` รันในหน้า: ห้ามอ้างตัวแปรของ node (ส่งผ่าน arg).
- **record ที่ต้องมีอยู่ก่อน:** เลือกจาก dev ด้วย `K.db` (สถานะที่ใช้ได้, ยังไม่ถูกเคสอื่นแตะ) แล้วบันทึก id ใน test plan.
  เคสที่ต้องสร้าง record ใหม่ → สร้างผ่านฟอร์มบนจอในเคสนั้นเลย (เป็นส่วนหนึ่งของการทดสอบ).
- **FE = BE ต่อ field:** FE → `K.fieldMessage('select-input[formcontrolname="x"]')` + toast; BE → `K.lastCall('api/<screen>')`
  (status + body ที่ตอบจอจริง) หรือ `K.api(...)` ส่งค่าผิดแบบเดียวกัน แล้วแปล `errors[].code` + `parameters` ด้วยตารางข้อความ
  ของระบบ (เช่น `su_message`, `su_program_label`) — read-only.
- **job เบื้องหลัง + หลาย tab:** Tab A กดบันทึก → เช็ค A ได้ 202 เร็ว, Tab B เปลี่ยนเป็น progress เอง, B ส่งซ้อนได้ error,
  A จบแล้ว B ไม่มี toast และ grid ยังอยู่. ใช้ไฟล์เล็ก (~30 แถว) ลดข้อมูลที่เขียนลง dev.
  ```js
  K.newTab(APP + '/x', 'two'); await R.start(page);   // recorder ในแต่ละ tab หลังสลับมา
  K.toTab('t1'); await R.start(page);
  ... ; const a = await R.read(page); K.toTab('two'); const b = await R.read(page);
  ```
- **ข้อมูลต้นทางที่ไม่ใช่ไฟล์:** เป็นตารางเหมือน CSV (แถวแรก = หัวคอลัมน์), เหตุผล / หมายเหตุใส่ `text` ใต้ตาราง:
  `{ caption: 'request (ข้าม FE)', table: [['method', 'url', 'year'], ['POST', '/api/x', '(ไม่ส่ง)']], text: ['BE ตอบ: message.STD00023'] }`.
- **ฝืน negative path ที่จอกันไว้ (dev build):** ปุ่ม อนุมัติ ไม่ขึ้นสำหรับคนไม่มีสิทธิ์ → เรียก method ของ component ตรง
  ให้ FE ยิง request จริงแล้ว interceptor ขึ้น toast:
  ```js
  K.dismissToasts();
  const fired = K.devCall('app-workflow-action', 'onClick', { eventCode: 'Approve' }); // 'ok' หรือเหตุผล
  const t = await K.toasts();
  Q.check('toast', 'เหลือง "ไม่มีสิทธิ์…"', `${K.toastKind()} ${t.join(' | ')}`, fired === 'ok' && K.toastKind() === 'warning');
  ```
  หน้า add ที่ resolver ต้องกัน: `K.devCall('app-<screen>', 'add')` แล้วตรวจ toast + URL ยังอยู่จอค้นหา (`K.ab(['get', 'url'])`).
  argument ส่งแบบเดียวกับที่ template ส่ง (ดู `(click)=` ใน html) — ไม่ใช่ object ที่ประกอบเอง.
- **หยุด node ค้างก่อนรัน (Windows):** เฉพาะ script ของ skill (Chrome อยู่ใน daemon ของ agent-browser ไม่ต้องปิด):
  ```powershell
  Get-CimInstance Win32_Process -Filter "Name='node.exe'" |
    Where-Object { $_.CommandLine -match 'cases\.js' } |
    ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  ```
