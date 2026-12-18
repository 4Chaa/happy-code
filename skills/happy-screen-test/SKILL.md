---
name: happy-screen-test
description: "เล่น manual UI test plan บน Chrome ที่มองเห็นได้ด้วย agent-browser — ทุกเคสขึ้นกล่องบนจอบอกเรื่อง ขั้นตอน ผลที่ถูกต้อง และข้อมูลต้นทาง (ตาราง CSV / request) ก่อนเล่น แล้วหยุดให้ผู้ทดสอบตรวจข้อความบนจอเองด้วยตาราง ที่ถูกต้อง | ที่ระบบได้ พร้อมปุ่ม ถัดไป / ไม่ถูกต้อง (ส่งหมายเหตุกลับ) / ทำซ้ำ / ย้อน; ตรวจ FE กับ BE ว่าได้ข้อความเดียวกัน และหลาย tab. Use when the user asks to run a test plan on screen, says \"เทสจอ\", \"เล่นจอ\", \"manual test ผ่าน playwright\", \"manual test ผ่าน agent-browser\", \"ให้ดูบนจอด้วย\", \"screen test\", or when happy-code asks to verify UI work on screen."
---

# Happy Screen Test

เล่น test plan บนจอจริงให้ผู้ทดสอบเห็นทุกขั้น หยุดให้ตรวจเฉพาะสิ่งที่คนต้องตัดสินเอง (ข้อความบนจอ)
ส่วนที่เป็นข้อมูลล้วน (DB, จำนวนแถว, status code) script ตรวจเอง. ตอบ user เป็น **ภาษาไทย**.
ตารางสรุปเคส, test plan, ข้อความในกล่องบนจอ (เรื่อง / ขั้นตอน / ผลที่ถูกต้อง) และรายงานผล → กติกา "ภาษาคน + ศัพท์เทคนิคประกอบ"
ใน section Language ของ `../happy-code/SKILL.md` (humanizer embedded mode · "ถ้า X ระบบต้องได้ Y" · ข้อความบนจอจริง
และรหัสข้อความคงตามเดิมทุกตัวอักษร เพราะผู้ทดสอบเทียบกับจอ).
Solo — ไม่ใช้ subagent / workflow แม้ ultracode เปิดอยู่.

**เล่นจอเหมือนคนคลิกเอง:** ทุกขั้นที่ผู้ทดสอบจะทำ ให้ script ทำบนจอด้วยเมาส์และคีย์บอร์ด — เมาส์เลื่อนไปที่ช่อง/ปุ่ม
แล้วคลิก (`K.click`), พิมพ์ทีละตัว (`K.type`), เลือก dropdown ด้วยการคลิก (`K.pick`), จุดแดงบอกตำแหน่งเมาส์.
**ห้ามข้ามฟอร์มด้วย API** (เช่นยิง `POST` สร้าง record แทนการกรอกฟอร์ม) แม้ฟอร์มยาว — กรอกทีละช่องบนจอ.
API ใช้ได้แค่ FE = BE (ยิงค่าผิดเทียบข้อความ) และ query read-only ตรวจผล. negative path ที่จอกันไว้ (ปุ่มซ่อน/ปิด,
resolver ไม่ให้เข้า) → `K.devCall` ตามข้อ 0. ข้อมูลตั้งต้นที่ผู้ทดสอบไม่ได้สร้างเอง
(เช่น record ที่ต้องมีอยู่ก่อน) → เลือกจากของที่มีใน dev ด้วย query; ไม่มี → ถาม user ก่อนสร้างทางอื่น.

ลำดับ: test plan (สร้างถ้าไม่มี + ตารางสรุปเคสให้อนุมัติ) → เช็ค precondition → เปิด browser → เขียนเคส → เล่น → รายงาน.

Script กลางอยู่ที่ `scripts/` ของ skill นี้ (`ab.js`, `ab-kit.js`, `cursor.js`, `qa.js`, `runner.js`, `recorder.js`,
`example-cases.js`). browser คุมด้วย [agent-browser](https://github.com/vercel-labs/agent-browser) — CLI ที่มี daemon
ถือ Chrome ไว้ระหว่างคำสั่ง; `ab.js` เรียก CLI ทีละคำสั่ง (`--session qa --json`) และมี `page` ตัวกลางให้ `qa.js` /
`runner.js` / `recorder.js`. รันด้วย `node` ธรรมดา (Node 14 ก็พอ) ไม่ต้องใช้ playwright. รายละเอียด API และกับดัก:
[REFERENCE.md](REFERENCE.md).

## 0. Manual test plan — REQUIRED ก่อนเล่นจอ
ไม่มี test plan = ไม่เล่นจอ.
1. หา `docs/test-plans/TEST-PLAN-<SCREEN>-*.md` ของงาน.
2. **ไม่มี → สร้างให้** จาก [TEST-PLAN-TEMPLATE.md](TEST-PLAN-TEMPLATE.md): เคสมาจากแถวที่ "ทดสอบด้วย" = เล่นบนจอ
   ในตาราง test case ตามสถานการณ์ของ `.scratch/<feature-slug>/confirm.html` (happy-code step 3) — ใช้คำสถานการณ์ / ผลที่ต้องได้
   ของแถวนั้นเป็นเรื่อง / ผลที่ถูกต้องของเคส (ไม่มีตาราง → ทำก่อนตาม step นั้น)
   แล้วเติมให้ครบ — happy path, เคสที่ ticket แจ้ง, ข้อความ error แต่ละแบบ, ขอบ (ว่าง, ซ้ำ, เกินขนาด, สิทธิ์),
   หลาย tab ถ้ามี job. ข้อมูลทดสอบ (เช่นไฟล์ CSV) เก็บใน `docs/test-plans/<SCREEN>/` + script สร้างไฟล์ถ้าต้องใช้ id
   ที่ไม่ซ้ำ; ค่าใน dev ที่อ้างถึง (ปฏิทิน, ผู้ใช้, รหัส) ดึงจาก query read-only ไม่เดา. ใช้ skill `test` ช่วยได้.
   - **ผลที่ถูกต้องมาจากกฎในโค้ด ไม่ใช่ความเข้าใจเอง** — ก่อนเขียนผลที่คาดของแต่ละเคส ให้ grep method / rule
     ที่ตัดสินผลนั้น (domain method, validator, handler) แล้วอ้าง `file:line` ใน test plan. เช่น "ยืนยันแล้วได้ที่นั่งสอบ"
     ต้องเช็คเงื่อนไขของการออกที่นั่งก่อน (อาจออกหลังจ่ายเงินเท่านั้น).
   - **Precondition รวมสิทธิ์ของข้อมูลที่ใช้** — ทุกค่าในไฟล์/ฟอร์ม (ศูนย์, คณะ, ระดับ, หน่วยงาน) ต้องอยู่ในสิทธิ์ของ
     ผู้ใช้ที่ login; เขียนเป็น checklist และถาม user ว่าผู้ใช้มีสิทธิ์ครบไหมก่อนเล่น.
   - **รวมเคสที่ดูผลจุดเดียวกัน** — เคสที่ผลอยู่บนจอ/ขั้นเดียวกับเคสอื่น (ปุ่มที่ต้องไม่มีบนหน้าที่เคสก่อนเปิดอยู่แล้ว,
     ยิงซ้ำทันทีหลังสร้าง) ให้เล่นในรอบของเคสนั้น คงรหัส TC ไว้ในตาราง verdict. ระบุในตารางสรุปว่าเล่นรวมกับเคสไหน.
   - **negative path ต้องเห็นบนจอ** — เคสที่จอกันไว้แล้ว (ปุ่มซ่อน/ปิด, resolver ไม่ให้เข้า) เขียนในตารางสรุปว่าผู้ทดสอบ
     เห็นอะไร: (ก) จอกันไว้ + script ยิง API ใส่ผลในตาราง หรือ (ข) **แนะนำ** script ฝืนผ่าน `K.devCall` ให้ FE ยิง request
     จริง แล้วผู้ทดสอบเห็น toast ของ BE บนจอ. ผลที่คาดระบุสี toast ด้วย (interceptor แยกสีตาม status เช่น 403 เหลือง,
     400 แดง — อ่านจากโค้ด interceptor). ถาม user ตอนอนุมัติตาราง ไม่ใช่ตอนเล่นไปแล้ว.
   - **record ที่เปิดจากจอค้นหา** — เขียนค่าช่องค้นหาที่ต้องตั้ง (ปี / ภาค / ระบบ / สถานะ) ในคอลัมน์ข้อมูลทดสอบ
     เทียบกับค่า default ของจอ (เช่น "ปี 2570 (default 2569) → D70110025"). default ไม่ตรงกับ record = ค้นไม่เจอ.
   - **จำนวนที่คาดใส่ filter ตั้งต้นของจอ** — query ที่นับแถว grid / ตัวเลือก dropdown ต้องใช้ค่า default ของช่องค้นหา
     (ระบบการศึกษา, ปี/ภาค, สถานะ) เหมือนจอ ไม่งั้นนับ record ที่จอซ่อนอยู่เกินมา.
3. **แสดงเป็นตาราง "สรุปเคส" ใน chat** (คอลัมน์เดียวกับ template):

   | # | เคส | เรื่อง | ข้อมูลทดสอบ | ผลที่ถูกต้อง (ย่อ) | คนตรวจ | script ตรวจ |
   |---|---|---|---|---|---|---|
   | 1 | TC-UI-07 | ปัญหาต่อแถว | `04-problems.csv` 12 แถว | 11 แถวแดง ข้อความตรง | ข้อความใน grid | 12 / 11 |

   ใต้ตาราง: precondition ที่ต้องทำก่อน (DB script, restart, ผู้ใช้/สิทธิ์) และเคสที่ข้อมูล dev ไม่พอ.
4. รอ user อนุมัติ / แก้ตาราง → เขียนลงไฟล์ test plan แล้วค่อยไปข้อ 1.
มี test plan อยู่แล้ว → ยังแสดงตารางสรุปเคสก่อนเล่นเสมอ (ดึงจากไฟล์).

## 1. ก่อนเล่น — เช็คให้ครบ แล้วรายงานเป็นรายการ
1. **Test plan** — อนุมัติแล้วตามข้อ 0.
2. **Server** — ดู port ที่ dev server (SPA + API) listen พร้อม process และเวลาเริ่ม
   (Windows: `Get-NetTCPConnection -State Listen` + `Get-Process`; อย่า grep `netstat` เพราะ dev server มักฟังแค่ `::1`). API ต้องเริ่มหลัง build ล่าสุด และ build ต้องหลัง commit/ไฟล์ที่แก้ล่าสุด.
   ทั้ง SPA และ API ต้องตอบจริง (เปิด `APP_URL` ได้) ไม่ใช่แค่มี port.
   เก่ากว่า / ไม่ได้รัน → ให้ user start/restart เอง (process ของ user — ห้าม kill เอง).
3. **DB** — script ที่งานต้องรัน (`db/*.sql`) ถูกรันแล้วหรือยัง รวมข้อความ / label ที่เคสจะแสดง: query read-only.
   ยัง → ให้ user รัน (เราไม่เขียน DB).
4. **ผู้ใช้ทดสอบ** — บัญชีที่ผู้ทดสอบจะ login: login ได้จริงไหม (provider เช่น AD หรือ local), profile / role และสิทธิ์ข้อมูล
   (คณะ, ศูนย์, หน่วยงาน) ครบตามที่เคสต้องใช้ไหม. query read-only แล้วแสดงตาราง `เคส | ต้องมี | บัญชีมี`. ขาด → ให้ user
   แก้ก่อนเปิด browser. เคสที่ต้องสลับสิทธิ์กลางทาง (มี / ไม่มี profile) → เขียนลำดับการสลับไว้ในตารางสรุป.
5. **ข้อมูลทดสอบ** — id ในไฟล์ยังไม่ถูกใช้ (query). เคสที่เขียน DB จะเพิ่มข้อมูลจริงใน dev → บอก user ก่อน.
   record ที่เคสจะกดบันทึก → เปิดแบบอ่านอย่างเดียวแล้ว `K.invalidControls('<host ของจอ>')` ต้องว่าง; ไม่ว่าง = ข้อมูล dev
   ขัดกฎของฟอร์มอยู่แล้ว (บันทึกไม่ได้ด้วยเหตุที่ไม่ใช่งานนี้) → หาใบที่ผ่านด้วย query แล้วใส่ในตารางสรุปเคสก่อนขออนุมัติ.
6. **Process ค้าง** — ก่อนรันทุกครั้ง (รวมรันใหม่ด้วย `START=n`) หยุด `cases.js` ที่ยังรันอยู่.
   `TaskStop` หยุดแค่ shell ที่ห่อไว้ ลูก node อาจยังคุม Chrome อยู่ แล้วสองสคริปต์แย่งกันคลิก. คำสั่งอยู่ใน REFERENCE.md.
   Chrome อยู่ใน daemon ของ agent-browser (ไม่ใช่ node) — ไม่ต้องปิดระหว่างรันใหม่. ห้ามแตะ node ของ user.
7. **Work dir** — `QA_DIR=<scratchpad>/screen-test` (มี `profile/ shots/`). ไม่ใช่ใน repo.
8. **agent-browser** — ใช้ binary native: Windows ติดตั้งลง `QA_DIR` ด้วย
   `npm install --no-save --prefix "$QA_DIR/tools" @agent-browser/cli-win32-x64-msvc` แล้วตั้ง
   `AB_EXE=$QA_DIR/tools/node_modules/@agent-browser/cli-win32-x64-msvc/bin/agent-browser.exe`
   (ตัว npm `agent-browser` ต้องการ Node ≥ 22 และเป็น `.cmd` ที่ `execFileSync` เรียกไม่ได้; macOS / Linux: `brew install agent-browser`).
   ใช้ Chrome ที่ติดตั้งในเครื่อง (`CHROME`, default `C:/Program Files/Google/Chrome/Application/chrome.exe`) —
   ไม่ต้อง `agent-browser install`. เช็ค `"$AB_EXE" --version` ก่อน.

## 2. เปิด browser — user login เอง
browser เปิดใน `cases.js` เอง ไม่มี process แยก:
1. `K.launch(APP_URL)` — Chrome ที่มองเห็นได้ (นอก sandbox), profile ใน `$QA_DIR/profile` (login อยู่ข้ามรอบ),
   ขนาดหน้าต่างตายตัว (`QA_WINDOW`), เมาส์เลื่อนแบบคน (`--input-mode human`) + จุดแดง (`cursor.js`).
   ก่อน launch ถ้า session `qa` เปิดค้างจากรอบที่ flag ต่างกัน → `"$AB_EXE" --session qa close` (flag เปิดครั้งแรกติดไปกับ session).
2. `K.login(readyJs)` — `readyJs` = JS ที่จริงเฉพาะหลัง login (เช่น `'!!document.querySelector("app-sidebar")'`).
   หาจาก layout จริงของ SPA (component ใน `shell/`) แล้วลองกับหน้าจริงก่อน — ผิดแล้วค้าง `LOGIN NEEDED` ทั้งที่ login แล้ว.
   `LOGIN NEEDED` → บอก user ให้ login ใน Chrome นั้น. **ห้ามกรอกรหัสผ่านเอง.**
3. session หมด / browser ถูกปิดระหว่างทาง → รัน `cases.js` ใหม่ด้วย `START=n` (launch เปิด Chrome ให้เอง).

## 3. เขียนเคส — หนึ่ง function ต่อหนึ่งเคสใน test plan
คัดลอก `example-cases.js` ไป `$QA_DIR/cases.js`. ทุกเคส:
1. `Q.setTopics({ 'TC-UI-07': '<ชื่อเรื่องจาก test plan>' })` — กล่องต้องบอก **เรื่อง** ไม่ใช่แค่รหัส.
2. `Q.intro(page, tc, steps, expect, source)` — ก่อนเล่นจอ: ขั้นตอน + ผลที่ถูกต้อง + ข้อมูลต้นทาง
   (`Q.csvSource(file)` สำหรับไฟล์; ค่าที่เลือก / request ที่ยิง เป็นตารางเหมือน CSV:
   `{ caption, table: [[หัวคอลัมน์...], [ค่า...]], text: [หมายเหตุ] }` — ไม่ใช่รายการข้อความ).
   ทุกขั้นที่เปิด record ระบุเลข record เสมอ; ใช้คนละใบกับเคสก่อน → บอกตรง ๆ (เช่น "เปิด RQ015/690011 — ใบร่างเดิม
   ไม่ใช่ใบที่เพิ่งสร้าง") ไม่งั้นผู้ทดสอบตีตกเพราะคิดว่าเปิดผิดใบ. ขั้นที่ฝืนผ่าน `K.devCall` เขียนว่า "(script ฝืนผ่าน window.ng)".
3. `Q.doing(...)` แล้วเล่นจอด้วย `K.click` / `K.type` / `K.pick` / `K.pickTypeahead` / `K.checkRow` / `K.searchRow`
   (เมาส์จริง ไม่ใช่คลิกผ่าน DOM ใน `K.evaluate`). selector เป็น CSS string; element ที่ต้องหาด้วยข้อความ → `K.byText(sel, text)`
   หรือ `K.mark(find)` (ติด `data-qa-t` แล้วคืน selector ให้ `K.click`). ความเร็ว: ผู้ทดสอบบอกช้า / เร็ว → เขียนตัวเลขลง `$QA_DIR/pace`
   (0 = ไม่หยุด · 0.3 ค่าเริ่มต้น · 1 สาธิต) มีผลขั้นถัดไปทันที — run เดิมเล่นต่อ ผลที่ผู้ทดสอบกดไปแล้วไม่หาย.
   เมาส์ `QA_INPUT` (`smooth` ค่าเริ่มต้น · `human` ช้าสุด · `instant`) เปลี่ยนได้ตอนเปิด browser เท่านั้น.
   **รอ response ไม่ใช่รอเวลา** — ขั้นที่ยิง request แล้วจอเปลี่ยนตามผล (เลือก dropdown ที่โหลดของต่อ, เปิด record)
   ใช้ `K.pickAndWait(name, text, 'api/<path>')` หรือ `K.waitFn(js)` / `K.calls(filter)` ก่อนอ่านผล. call แรกหลัง restart API ช้าเป็นวินาที;
   รอเวลาตายตัวแล้วอ่าน = เห็นของเก่าแล้วตีว่าระบบผิด. ปุ่มบันทึก → `K.saveCall('api/<screen>', 'PUT')` (`ok` = 2xx ทุกตัว). อ่าน state ของ component ผ่าน `K.ngState(host, 'c => c.x')`
   (รอ element ก่อนด้วย `K.waitFn`). control ที่จอเปิดให้แก้ทีหลัง (radio ของผู้อนุมัติเปิดหลังปุ่ม workflow โหลด)
   → helper เปิด record รอ response นั้นด้วย.
   **ลอง helper ใหม่กับจอจริงก่อนผู้ทดสอบเห็น** — helper ที่เขียนจากการอ่านโค้ด (เปิด record, เลือก radio / typeahead, กางแถว,
   เงื่อนไข `waitFor`) รันแบบ read-only หนึ่งครั้งบน Chrome เดิม (`node -e "const K=require('<scripts>/ab-kit'); ..."`
   ใช้ session `qa` เดียวกัน, หรือ `"$AB_EXE" --session qa snapshot -i`) ก่อนใส่ในเคส.
   หลังเลือกค่า ให้ helper ตรวจว่าช่องมีค่าจริง ไม่ใช่เชื่อว่าคลิกแล้วติด. run ที่พังเพราะ helper = ผู้ทดสอบเสียรอบ + รันใหม่.
   แก้ `cases.js` ด้วย Edit tool — heredoc + python กลืน `\b` / `\s` ใน regex โดย `node --check` ไม่เตือน.
4. `Q.verdict(page, tc, [Q.check(เรื่อง, ที่ถูกต้อง, ที่ระบบได้, ok)], source)`.
   **หยุดเฉพาะจุดที่มีข้อความให้คนดู** (toast, ข้อความใต้ช่อง, ข้อความใน grid, การ์ด progress).
   ข้อมูลล้วนตรวจใน script แล้วใส่ผลลงตารางเดียวกัน. toast ใส่ทั้งข้อความและสี (`K.toastKind`).
   **check อ่านสิ่งที่จอแสดง** — ช่อง dropdown อ่านด้วย `K.selected(name)`, grid ด้วย `K.gridRows` / `K.column`.
   ค่าในฟอร์ม (`getRawValue()`) มีค่าได้ทั้งที่ dropdown ว่าง (list ไม่มีค่านั้น) → check ผ่านทั้งที่จอผิด.
   ใช้ state ของ component เฉพาะข้อมูลที่จอไม่แสดง (id ภายใน, รหัสหลังชื่อ).
   ตารางมีข้อไม่ผ่านแล้วผู้ทดสอบกด ถัดไป → ต้องกดสองครั้ง และ log พิมพ์ `USER OVERRIDE` (ข้อ 4).
- อ่านค่าใน grid ด้วยชื่อหัวคอลัมน์ (`K.column`) ห้ามใช้ตำแหน่ง. grid แบ่งหน้า → `K.nextGridPage`.
- **check ของ layout** อ่านตำแหน่งและขนาดบนจอของช่อง (หาด้วย `formcontrolname` / label) — สัดส่วนกว้าง, ขอบซ้ายตรงกับแถวอื่น,
  ข้อความถูกตัด (`scrollWidth > clientWidth`). user อาจแก้ markup ระหว่างเล่น (WIP): check ที่ผูกกับ class ของ layout พังทั้งที่จอถูก.
  ก่อนเคส layout ดู `git status` / เวลาแก้ไฟล์ของจอ — เปลี่ยนตั้งแต่เขียนเคส → อ่าน markup ใหม่และบอก user ก่อนเล่น.
- **ค่าที่เคสก่อนส่งต่อ** (ข้อความ FE ของ TC ก่อน ใช้ในตาราง FE = BE) → `Q.savedCheck(tc, label)` อ่านจาก verdict ที่ผู้ทดสอบกดแล้ว
  — run ที่เริ่มด้วย `START=n` ไม่มีค่าในหน่วยความจำของเคสก่อนหน้า.
- **dropdown ที่ผูกกัน** — หลังเปิดจอและหลังเลือกช่องต้นทาง → รอ `networkidle` แล้วอ่าน `K.selected` ซ้ำก่อนไปต่อ.
  ค่า default ที่โหลดทีหลัง (ปี/ภาค) ล้างช่องที่เลือกไปแล้วได้ เคสจะไปเล่นกับคนละ record โดยไม่มีใครเห็น.
- **เคสที่ทำซ้ำไม่ได้** — เคสที่ต่อจากสถานะที่ขั้นก่อนเปลี่ยนไปแล้ว (ผู้ทดสอบกดเอง, resume หลัง script พัง) → อ่านสถานะจริง
  ก่อนเล่นแล้วข้ามขั้นที่ทำไปแล้ว; ทำไม่ได้ → `Q.verdict(page, tc, checks, source, { once: true })` ซ่อน ทำซ้ำ.
- **FE = BE (option)** — ทำเมื่อ `state.md` ของ happy-code มี `FE=BE: on` หรือ user ขอ; ไม่รู้ → ถามหนึ่งครั้ง.
  ทุก field ที่ FE validate ให้ยิง API ตรง (`K.api(url, { method, headers: K.authHeaders('api/<screen>'), body })`)
  ด้วยค่าที่ผิดแบบเดียวกัน แปล code ที่ BE ตอบเป็นข้อความด้วย `K.errorText(res, lookup)` แล้วเทียบกับข้อความบนจอในตารางเดียวกัน.
  ค่าที่จอส่งจริงและที่ BE ตอบ (status + response body) อ่านจาก `K.lastCall('api/<screen>')` — เทียบ FE = BE ได้ทันทีโดยไม่ต้องยิงซ้ำ.
  หนึ่ง request ต่อหนึ่ง field. body ลอกจาก request จริงของ FE (`K.lastCall(...).request`) แล้วแก้เฉพาะ field ที่ทดสอบ —
  ห้ามประกอบเอง (type ผิดตัวเดียว เช่น object แทน string ได้ 400 JSON parse error แทนข้อความที่จะทดสอบ).
- **ตรวจ DB** ด้วย `K.db(sql)` (read-only, `DB_CMD` ชี้คำสั่งที่รันไฟล์ SQL แล้วพิมพ์ตาราง tab). ค่าจาก API / ข้อความ
  error ห้ามต่อเข้า SQL ตรง ๆ.
- **หลาย tab:** `K.newTab(url, 'two')` / `K.toTab('t1' | 'two')` (id `t<N>` และ label คงที่ทั้ง session);
  `recorder.js` ในทุก tab (`R.start(page)` หลังสลับมา tab นั้น). เช็ค: tab อื่นเปลี่ยนจอเอง,
  ส่งซ้อนถูกปฏิเสธ, งานของอีก tab จบแล้ว tab นี้ไม่มีอะไรเกิดขึ้น.
- เคสที่เขียน DB ทำซ้ำไม่ได้ด้วยข้อมูลชุดเดิม → ไฟล์ชุดใหม่ (seed ใหม่) หรือ copy ใน `$QA_DIR`.
- **ขั้นที่ผู้ทดสอบทำนอกจอ** (รัน SQL บน dev, แก้ข้อมูลในโปรแกรมอื่น) → `Q.waitFor(page, tc, [สิ่งที่ต้องทำ + SQL เต็ม], () => K.db(...) ตรงเงื่อนไข)`
  กล่องสีม่วงบอกสิ่งที่ต้องทำ แล้ว script ไปต่อเองเมื่อ DB เปลี่ยน. ได้ `false` (หมดเวลา) → verdict ไม่ผ่านแล้วหยุดเคส —
  ห้ามกดปุ่มที่เขียนข้อมูลต่อ (เช่น ประมวลผล) ถ้า DB ยังไม่เป็นตามเงื่อนไข.

## 4. เล่น — background + เฝ้าเหตุการณ์ (ห้ามรอค้าง)
1. รัน `cases.js` แบบ background (`START`/`STOP` เลือกช่วง). รอ user (login, restart, รัน DB script) → waiter
   เบื้องหลังที่เริ่มเคสต่อเองเมื่อเงื่อนไขครบ แล้วบอก user ว่ารออะไรจากเขา.
2. Monitor log: `CHECK RED|USER FAIL|USER OVERRIDE|USER BACK|USER RETRY|USER SKIP|WAITING|WAIT TIMEOUT|RUN DONE|ERROR`.
   `WAITING <tc> :: ...` → บอกผู้ทดสอบใน chat ทันทีว่าต้องทำอะไร (SQL เต็มใน code block).
3. **`CHECK RED <tc>` หรือ `USER FAIL <tc>` → แก้ทันที ไม่รอผู้ทดสอบกด**: หยุด run (ข้อ 1.6) → invoke
   `mattpocock-skills:diagnosing-bugs` (loop = คำสั่ง agent-browser / `ab-kit` เล่นขั้นของเคสนั้นบน session `qa` เดิม
   จับ request/response ด้วย `K.calls`,
   ต้องเห็นแดงก่อน) → แยกว่า script ผิด (ข้อ 4) หรือระบบผิด → ระบบผิด: test แดงที่ seam ที่ใกล้สุด → แก้ → เขียว → เล่นเคสนั้นซ้ำ
   (`START=n`). บอกผู้ทดสอบใน chat หนึ่งบรรทัดว่ากำลังแก้อะไร. `USER FAIL` ที่เป็นความเห็น / ขอเปลี่ยน → ทำตาม แล้วรันเคสนั้นซ้ำ.
   `USER OVERRIDE <tc>` (กดผ่านทั้งที่มีข้อไม่ผ่าน) → ถามใน chat ทันที: check ใน script ผิด (แก้ check) หรือยอมรับ bug ไว้ก่อน.
   ห้ามนับเป็นผ่านเงียบ ๆ.
4. Script ผิดเอง (selector, ตำแหน่งคอลัมน์, timeout) → บอกตรง ๆ ว่าเป็น script ไม่ใช่ระบบ แก้แล้ว **หยุด run เดิม
   (`TaskStop` + หยุด node ค้างตามข้อ 1.6) แล้วรันใหม่ด้วย `START=n`** — process เดิมโหลด `cases.js` ไว้แล้ว ปุ่ม ทำซ้ำยังเล่นโค้ดเก่า.
   บอกผู้ทดสอบว่ากล่องเก่าบนจอไม่ต้องกด. รวม/ลบเคสแล้วเลขเคสเลื่อน → คำนวณ `START` จากลำดับใหม่.
5. ผลแปลกจาก server → อ่าน log ของ API / `API BODY` ก่อนสรุป.
6. ผู้ทดสอบทำขั้นตอนเองบนจอ ("กดเองแล้ว") → ตรวจผลด้วย `K.db` ทันที, ผลถูก → บันทึกว่าผ่าน (ทำมือ),
   หยุด run เดิมแล้วรันต่อจากเคสถัดไป — อย่าเล่นเคสนั้นซ้ำบนข้อมูลที่เปลี่ยนไปแล้ว.

## 5. รายงาน
- ตารางทุกเคส: ✅ / ❌ / ⚠️ + หมายเหตุสั้น.
- Bug ที่เจอ: อาการ → สาเหตุ (`file:line`) → ทางแก้ที่เสนอ (ให้ user เลือก).
- FE vs BE (เมื่อ option on): ตาราง กรณี | FE | BE | ตรงกัน.
- Precondition ที่ข้อมูล dev ไม่ครบ (เคสที่ทำไม่ได้ / ใช้ไฟล์ดัดแปลง) และข้อมูลที่เขียนลง dev ระหว่างทดสอบ.
- อัปเดต test plan ตามผลที่ตกลงกัน (ข้อความที่เปลี่ยน, ไฟล์ทดสอบใหม่).

## Red flags — never
- เล่นจอโดยไม่มี test plan ที่ user อนุมัติ หรือไม่แสดงตารางสรุปเคสก่อน.
- กรอกรหัสผ่าน / login แทน user.
- ปล่อยให้กล่องไม่มีชื่อเรื่อง ผลที่ถูกต้อง หรือข้อมูลต้นทาง.
- หยุดถามทุกขั้น — หยุดเฉพาะข้อความที่คนต้องตัดสิน.
- โทษระบบก่อนดู log / ก่อนตัดว่า script ผิด.
- รันเคสที่เขียน DB ซ้ำด้วยข้อมูลชุดเดิมแล้วสรุปว่าระบบพัง.
- restart API / รัน DB script / kill process ของ user เอง.
- ข้ามขั้นที่ผู้ทดสอบทำด้วย API หรือคลิกผ่าน DOM แทนเมาส์ (`K.evaluate(el => el.click())`, `K.ab(['fill', ...])`).
  `K.devCall` ใช้ได้เฉพาะ negative path ที่จอกันไว้ และต้องบอกใน intro.
- เขียนผลที่ถูกต้องโดยไม่อ่านกฎในโค้ดก่อน.
- เปิด browser ก่อนตรวจว่าบัญชีทดสอบ login ได้และมีสิทธิ์ครบ (ข้อ 1.4).
- รันใหม่โดยไม่หยุด node ของ run เก่า (ข้อ 1.6).
- นับ `USER OVERRIDE` เป็นผ่านโดยไม่ถาม user.
- เห็น `CHECK RED` แล้วรอผู้ทดสอบกดก่อนค่อยแก้.
- check ที่อ่านค่าในฟอร์ม/state แทนสิ่งที่จอแสดง สำหรับค่าที่ผู้ทดสอบเห็นบนจอ.
- อ่านผลหลังรอเวลาตายตัว แทนการรอ response ของขั้นนั้น.
