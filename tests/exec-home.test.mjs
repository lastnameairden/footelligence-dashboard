import { test } from "node:test";
import assert from "node:assert/strict";
import { adminHomeModel } from "../js/admin-home.js";
import { execHomeHtml, execNotesHtml, issuesOf, thaiLongDate } from "../js/exec-home.js";

const players = [
  { id: "a", ageGroup: "U9" },
  { id: "b", ageGroup: "U9" },
  { id: "c", ageGroup: "U10" }
];
const coaches = [
  { id: "c1", name: "โค้ชเพ", ageGroups: ["U9"] },
  { id: "c2", name: "โค้ชโท", ageGroups: ["U10"] }
];
const base = { today: "2026-12-21", trainsToday: true, players, coaches, sessions: [{ id: "s" }] };

test("thaiLongDate: Thai weekday and Buddhist year", () => {
  assert.match(thaiLongDate("2026-12-21"), /จันทร์.*21.*ธันวาคม.*2569/);
});

test("exec home: attendance percent, sent counts, only unfinished age groups listed", () => {
  const model = adminHomeModel({
    ...base,
    attendance: [
      { sessionId: "s", playerId: "a", status: "3" },
      { sessionId: "s", playerId: "b", status: "L" },
      { sessionId: "s", playerId: "c", status: "A" }
    ],
    plans: [{ ageGroups: ["U9", "U10"] }],
    reports: [{ coachId: "c2", coachName: "โค้ชโท" }]
  });
  assert.equal(model.rows[0].attendedCount, 1);
  assert.deepEqual(issuesOf(model.rows[0]), ["ยังไม่ส่งรายงาน"]);
  assert.deepEqual(issuesOf(model.rows[1]), []);
  const html = execHomeHtml(model);
  assert.ok(html.includes("67%"));
  assert.ok(html.includes("2 จาก 3 คน"));
  assert.ok(html.includes("2/2"));
  assert.ok(html.includes("1/2"));
  assert.ok(html.includes("เรียบร้อยแล้ว: U10"));
  assert.ok(html.includes('data-home-go="dashboard"'));
  // ป้ายสิ่งที่ค้างเป็นชิปสี และตัวเลขเป็นการ์ดแบบเดียวกับ Home ของโค้ช/ทีมหลังบ้าน
  assert.match(html, /coach-chip coach-chip-warn">ยังไม่ส่งรายงาน/);
  assert.ok(html.includes("coach-stat"));
});

test("exec home: hero and notes slot are placed around the tiles, no check-in is a red chip", () => {
  const model = adminHomeModel(base);
  const html = execHomeHtml(model, { heroHtml: "<div>HERO</div>", afterTilesHtml: "<div>NOTES</div>" });
  assert.ok(html.startsWith("<div>HERO</div>"));
  assert.ok(html.indexOf("coach-stats") < html.indexOf("<div>NOTES</div>"));
  assert.ok(html.indexOf("<div>NOTES</div>") < html.indexOf("ต้องติดตามวันนี้"));
  assert.match(html, /coach-chip coach-chip-bad">ยังไม่เช็คชื่อ/);
});

test("exec home: before any check-in shows a dash; a non-training day hides the daily figures", () => {
  const early = execHomeHtml(adminHomeModel(base));
  assert.ok(early.includes("ยังไม่มีการเช็คชื่อ"));
  const off = execHomeHtml(adminHomeModel({ ...base, trainsToday: false, sessions: [] }));
  assert.ok(off.includes("วันนี้ไม่มีการซ้อม"));
  assert.ok(!off.includes("ต้องติดตามวันนี้"));
  assert.ok(off.includes('data-home-go="injury"'));
});

test("exec notes: one strip for the newest unread message, full list only when opened", () => {
  const notes = [{ id: "1", read: false, refLabel: "2/2569", message: "<x>" }, { id: "2", read: true }];
  const closed = execNotesHtml(notes, { cardsHtml: "<i>CARDS</i>" });
  assert.ok(closed.includes("ข้อความใหม่ 1 รายการ"));
  assert.ok(closed.includes("2/2569 · &lt;x&gt;"));
  assert.ok(closed.includes("ดูข้อความทั้งหมด (2)"));
  assert.ok(!closed.includes("CARDS"));
  const open = execNotesHtml(notes, { expanded: true, cardsHtml: "<i>CARDS</i>" });
  assert.ok(open.includes("CARDS") && open.includes("ซ่อนข้อความ"));
  assert.ok(execNotesHtml([{ id: "2", read: true }]).includes("ไม่มีข้อความใหม่"));
  assert.ok(execNotesHtml([]).includes("ยังไม่มีข้อความ"));
});
