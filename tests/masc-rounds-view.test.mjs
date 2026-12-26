import { test } from "node:test";
import assert from "node:assert/strict";
import { thaiDateRange, groupRoundsByPeriod, defaultMascPeriod, mascTally, periodTilesHtml, progressHtml, historyHtml } from "../js/masc-rounds-view.js";

const rounds = [
  { id: "a", label: "ช่วงที่ 1", startDate: "2026-08-25", endDate: "2026-08-31" },
  { id: "b", label: "ช่วงที่ 2", startDate: "2026-11-23", endDate: "2026-12-01" },
  { id: "c", label: "ช่วงที่ 2", startDate: "2026-12-03", endDate: "2026-12-07" },
  { id: "d", label: "ช่วงที่ 1", startDate: "2026-10-19", endDate: "2026-10-20", isCorrectionRound: true }
];

test("รอบ MASC: วันที่เป็นแบบไทยและรวมช่วงวันในเดือนเดียวกัน", () => {
  assert.equal(thaiDateRange("2026-12-03", "2026-12-07"), "3–7 ธ.ค. 2569");
  assert.equal(thaiDateRange("2026-11-23", "2026-12-01"), "23 พ.ย. – 1 ธ.ค. 2569");
  assert.equal(thaiDateRange("2026-12-28", "2027-01-03"), "28 ธ.ค. 2569 – 3 ม.ค. 2570");
  assert.equal(thaiDateRange("2026-12-03", "2026-12-03"), "3 ธ.ค. 2569");
  assert.equal(thaiDateRange(undefined, "x"), "- – x");
});

test("รอบ MASC: รวมตามช่วง ช่วงล่าสุดอยู่ก่อน และเลือกช่วงที่กำลังดำเนินการก่อน", () => {
  const ended = groupRoundsByPeriod(rounds, "2026-12-26");
  assert.deepEqual(ended.map((g) => [g.label, g.state, g.rounds.map((r) => r.id)]), [["ช่วงที่ 2", "ended", ["c", "b"]], ["ช่วงที่ 1", "ended", ["d", "a"]]]);
  assert.equal(defaultMascPeriod(ended), "ช่วงที่ 2");
  const reopened = groupRoundsByPeriod([...rounds, { id: "e", label: "ช่วงที่ 1", startDate: "2026-12-20", endDate: "2026-12-31" }, { id: "f", label: "ช่วงที่ 2", startDate: "2027-01-05", endDate: "2027-01-09" }], "2026-12-26");
  assert.equal(defaultMascPeriod(reopened), "ช่วงที่ 1");
  assert.deepEqual(reopened.map((g) => [g.state, g.shown.id]), [["upcoming", "f"], ["active", "e"]]);
  assert.equal(defaultMascPeriod([]), null);
});

test("รอบ MASC: ความคืบหน้านับเฉพาะประเมินครบ แสดงชื่อที่ค้างก่อน และปุ่มรอบแก้ไขมีเมื่อช่วงสิ้นสุด", () => {
  const players = [{ id: "p1", ageGroup: "U13", nickname: "ก้อง" }, { id: "p2", ageGroup: "U13", nickname: "<ต้น>" }, { id: "p3", ageGroup: "U15", nickname: "บอส" }];
  const status = new Map([["p1", "partial"], ["p3", "complete"]]);
  assert.deepEqual(mascTally(players, status), { done: 1, total: 3 });
  const byTeam = new Map([["THAWEE SC", players]]);
  const html = progressHtml({ byTeam, team: "THAWEE SC", statusByPlayerId: status, logo: () => "", fixLabel: "ช่วงที่ 2" });
  assert.match(html, /ก้อง \(ทำค้าง\)/);
  assert.match(html, /&lt;ต้น&gt;/);
  assert.match(html, /max="2" value="0"/);
  assert.match(html, /สร้างรอบแก้ไข 2\/2569/);
  assert.equal(html.match(/<details class="masc-age" open>/g).length, 1);
  assert.doesNotMatch(progressHtml({ byTeam, team: "THAWEE SC", statusByPlayerId: status, logo: () => "", fixLabel: "" }), /สร้างรอบแก้ไข/);
});

test("รอบ MASC: การ์ดช่วงบอกจำนวนค้าง และประวัติมีปุ่มลบของแต่ละรอบ", () => {
  const groups = groupRoundsByPeriod(rounds, "2026-12-26");
  const tiles = periodTilesHtml(groups, "ช่วงที่ 2", new Map([["ช่วงที่ 2", { done: 1, total: 3 }], ["ช่วงที่ 1", { done: 3, total: 3 }]]));
  assert.match(tiles, /ค้าง 2 คน/);
  assert.match(tiles, /ครบทุกคน/);
  const history = historyHtml(groups[1], "2026-12-26");
  assert.deepEqual([...history.matchAll(/data-id="(\w)"/g)].map((m) => m[1]), ["d", "a"]);
  assert.match(history, /รอบแก้ไข/);
});
