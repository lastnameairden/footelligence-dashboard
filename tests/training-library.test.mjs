import test from "node:test";
import assert from "node:assert/strict";
import { LIBRARY_BRACKETS, LIBRARY_WEEKS, bracketsForAges, defaultDayFocus, fileInfoHtml, guessFromFileName, libraryHtml, matchMainPart, planPrefill, planRoundHint, planRoundHtml, roundFor, roundNote, roundTitle, validateEntry, weekFormHtml } from "../js/training-library.js";
import { MAIN_PART_BY_BRACKET, PLAN_PHASE_OPTIONS, PLAN_PHYSICAL_OPTIONS } from "../js/training-plan-topics.js";

const starts = { 1: "2027-05-17", 2: "2027-08-09" };
const entry = { bracket: "U9-12", week: 1, topic: "Passing", pdfUrl: "https://x.test/plan.pdf?alt=media&token=abc", images: [{ url: "https://x.test/a.png?alt=media&token=1", page: 4 }] };

test("4 ช่วงอายุ รอบละ 12 สัปดาห์", () => {
  assert.deepEqual(LIBRARY_BRACKETS, ["U6-8", "U9-12", "U13-14", "U15-18"]);
  assert.equal(LIBRARY_WEEKS, 12);
});

test("ช่วงอายุที่โค้ชเห็นตามรุ่นที่ดูแล — ไม่ระบุรุ่น = ทุกช่วง", () => {
  assert.deepEqual(bracketsForAges(["U13", "U12"]), ["U9-12", "U13-14"]);
  assert.deepEqual(bracketsForAges(["U7"]), ["U6-8"]);
  assert.deepEqual(bracketsForAges([]), LIBRARY_BRACKETS);
});

test("เดาข้อมูลจากชื่อไฟล์จริงของแผนกลาง", () => {
  assert.deepEqual(guessFromFileName("U9-12 5 days Week 1 (Passing).pdf"), { bracket: "U9-12", week: 1, topic: "Passing" });
  assert.deepEqual(guessFromFileName("U6-8 5 days Week 1 (First touch).pdf"), { bracket: "U6-8", week: 1, topic: "First touch & Control" });
  assert.deepEqual(guessFromFileName("U13-14 5 days Week 1 (Structure).pdf"), { bracket: "U13-14", week: 1, topic: "Structure & Switching play" });
  assert.deepEqual(guessFromFileName("U15-18 5 days Week 1 Structure & Switching.pdf"), { bracket: "U15-18", week: 1, topic: "Structure & Switching play" });
  // ชื่อไฟล์ในโฟลเดอร์แผนกลางไม่บอกช่วงอายุ — ให้แอดมินเลือก
  assert.deepEqual(guessFromFileName("Week 3 (Support).pdf"), { bracket: null, week: 3, topic: "Support" });
  assert.deepEqual(guessFromFileName("notes.pdf"), { bracket: null, week: null, topic: "" });
});

test("จับคู่หัวข้อของแผนกลางกับตัวเลือก Main part", () => {
  assert.equal(matchMainPart("DRF", MAIN_PART_BY_BRACKET["U9-12"]), "Directional first touch");
  assert.equal(matchMainPart("Driving", MAIN_PART_BY_BRACKET["U9-12"]), "Dribbling & Driving");
  assert.equal(matchMainPart("Driving", MAIN_PART_BY_BRACKET["U6-8"]), "Driving");
  assert.equal(matchMainPart("passing", MAIN_PART_BY_BRACKET["U9-12"]), "Passing");
  assert.equal(matchMainPart("Press & Cover", MAIN_PART_BY_BRACKET["U9-12"]), "");
  assert.equal(matchMainPart("", MAIN_PART_BY_BRACKET["U9-12"]), "");
});

test("ตรวจก่อนเผยแพร่", () => {
  const phase = PLAN_PHASE_OPTIONS[0];
  assert.deepEqual(validateEntry({ bracket: "U9-12", week: 12, topic: "Passing", phase, size: 1000 }), []);
  assert.deepEqual(validateEntry({ bracket: "U9-12", week: 12, topic: "Passing", phase }), [], "ไฟล์ไม่บังคับ");
  assert.equal(validateEntry({ bracket: "", week: 13, topic: " ", phase: "x", size: 11 * 1024 * 1024 }).length, 5);
});

test("รอบ: ยังไม่ตั้งวันเริ่มไม่เดา · รอบ 1 ใช้ภาพได้ รอบ 2 เขียนเอง · เกิน 12 สัปดาห์เป็นช่วงพัก", () => {
  assert.equal(roundFor("2027-05-17", {}), null);
  assert.equal(roundTitle(roundFor("2027-05-31", starts)), "รอบที่ 1 · สัปดาห์ 3 จาก 12");
  assert.match(roundNote(roundFor("2027-05-31", starts)), /logbook/);
  assert.match(roundNote(roundFor("2027-08-10", starts)), /เขียนแผนของคุณเอง/);
  assert.equal(roundFor("2027-08-09", { 1: "2027-05-17" }).state, "gap");
  assert.equal(roundTitle(roundFor("2027-05-01", starts)), "รอบที่ 1 เริ่ม 17/05/2027");
});

test("หัวข้อของรอบสำหรับฟอร์มส่งแผน", () => {
  const hint = planRoundHint({ date: "2027-05-18", ageGroups: ["U12"], starts, entries: [entry] });
  assert.deepEqual([hint.round.week, hint.bracket, hint.topic], [1, "U9-12", "Passing"]);
  assert.match(planRoundHtml(hint), /data-library-open="U9-12" data-week="1"/);
  // สัปดาห์เดิมของรอบถัดไปวนหัวข้อเดิม
  assert.equal(planRoundHint({ date: "2027-08-10", ageGroups: ["U12"], starts, entries: [entry] }).topic, "Passing");
  assert.equal(planRoundHint({ date: "2027-05-18", ageGroups: [], starts, entries: [entry] }), null);
  assert.equal(planRoundHint({ date: "2027-05-01", ageGroups: ["U12"], starts, entries: [entry] }), null);
  const none = planRoundHint({ date: "2027-05-18", ageGroups: ["U16"], starts, entries: [entry] });
  assert.equal(none.entry, null);
  assert.ok(!planRoundHtml(none).includes("data-library-open"));
  assert.equal(planRoundHtml(null), "");
});

test("หน้าคลัง: 12 สัปดาห์ เปิดสัปดาห์แล้วเห็นภาพ คัดลอก/บันทึก และลิงก์อ่านเนื้อหาตรงหน้า", () => {
  const html = libraryHtml({ entries: [entry], brackets: ["U9-12"], bracket: "U9-12", openWeek: 1, round: roundFor("2027-05-18", starts) });
  assert.equal((html.match(/<li /g) || []).length, 12);
  assert.ok(html.includes("data-library-copy=") && html.includes("data-library-save="));
  assert.ok(html.includes("plan.pdf?alt=media&amp;token=abc#page=4"), "ลิงก์ต้อง escape ครั้งเดียว");
  assert.ok(!html.includes("&amp;amp;"));
  assert.ok(html.includes("data-library-submit"));
  assert.ok(!html.includes("data-library-delete"));
  assert.ok(!html.includes("data-library-bracket"), "ช่วงอายุเดียวไม่ต้องมีปุ่มเลือก");
});

test("หน้าคลัง: แอดมินลบได้ ผู้ดูอย่างเดียวไม่มีปุ่มส่งแผน และข้อความจากผู้ใช้ถูก escape", () => {
  const bad = { ...entry, topic: '<img src=x onerror="1">', images: [{ url: "javascript:alert(1)", page: 1 }] };
  const html = libraryHtml({ entries: [bad], brackets: ["U9-12", "U13-14"], bracket: "U9-12", openWeek: 1, round: null, canSubmit: false, canEdit: true });
  assert.ok(!html.includes("<img src=x") && !html.includes("javascript:"));
  assert.ok(html.includes('data-library-delete="U9-12_w1"'));
  assert.ok(!html.includes("data-library-submit"));
  assert.equal((html.match(/data-library-bracket=/g) || []).length, 2);
  assert.equal((html.match(/data-week-edit=/g) || []).length, 12, "แอดมินใส่/แก้ได้จากแถวของทุกสัปดาห์");
});

test("จุดเน้นรายวันตั้งต้นอยู่ในตัวเลือกของฟอร์มส่งแผน · U6-8 เว้นว่าง", () => {
  for (const b of LIBRARY_BRACKETS.slice(1)) for (const list of Object.values(defaultDayFocus(b))) assert.ok(list.length && list.every((v) => PLAN_PHYSICAL_OPTIONS.includes(v)));
  assert.deepEqual(Object.values(defaultDayFocus("U6-8")).flat(), []);
});

test("ค่าที่แผนกลางเติมให้ฟอร์ม: Phase + Physical ของ Day ที่เลือก (ค่าที่ไม่อยู่ในตัวเลือกถูกตัด)", () => {
  const full = { ...entry, phase: PLAN_PHASE_OPTIONS[0], days: { 2: ["Duration (speed endurance)", "ไม่มีจริง"] } };
  assert.deepEqual(planPrefill(full, 2), { phase: PLAN_PHASE_OPTIONS[0], physical: ["Duration (speed endurance)"] });
  assert.deepEqual(planPrefill(full, null).physical, []);
  assert.deepEqual(planPrefill(null, 1), { phase: null, physical: [] });
  const hint = planRoundHint({ date: "2027-05-18", ageGroups: ["U12"], starts, entries: [full] });
  assert.equal((planRoundHtml(hint).match(/data-library-day=/g) || []).length, 5);
  assert.match(planRoundHtml(hint, 2), /Physical: Duration \(speed endurance\)/);
});

test("ฟอร์มใส่แผนทีละสัปดาห์: หัวข้อ/Phase/Day ใช้รายการเดียวกับฟอร์มโค้ช และเตือนไฟล์ผิดช่อง", () => {
  const draft = { bracket: "U9-12", week: 2, topic: "", phase: PLAN_PHASE_OPTIONS[0], days: defaultDayFocus("U9-12"), entry: null, file: null, images: [] };
  const html = weekFormHtml(draft);
  for (const topic of MAIN_PART_BY_BRACKET["U9-12"]) assert.ok(html.includes(`>${topic.replace(/&/g, "&amp;")}</option>`), topic);
  assert.equal((html.match(/data-day-add=/g) || []).length, 5);
  assert.ok(html.includes("ยังไม่มีไฟล์"));
  const wrong = fileInfoHtml({ ...draft, file: {}, fileName: "U9-12 5 days Week 1 (Passing).pdf" });
  assert.match(wrong, /ตรวจว่าใส่ถูกช่อง/);
  assert.ok(!fileInfoHtml({ ...draft, week: 1, file: {}, fileName: "U9-12 Week 1.pdf" }).includes("is-error"));
  assert.ok(fileInfoHtml({ ...draft, entry }).includes("ใช้ไฟล์เดิม"));
});
