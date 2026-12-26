import { test } from "node:test";
import assert from "node:assert/strict";
import { seasonOfRound, defaultFitnessRound, seasonTiles, roundProgress, progressTally, fitnessTilesHtml, roundHeadHtml, fitnessProgressHtml } from "../js/fitness-rounds-view.js";
import { datesFromOpen, testsForRound } from "../js/fitness-calc.js";

const round = (id, roundType, open, extra = {}) => ({ id, roundType, season: "2026/27", mode: "selective", status: "open", testCodes: ["height", "weight"], ...datesFromOpen(open), ...extra });
const rounds = [round("aug", "monitoring", "2026-08-09"), round("nov", "reeval", "2026-11-08")];

test("รอบสมรรถภาพ: ปีการศึกษาเริ่ม พ.ค. และเลือกรอบที่กรอกได้ก่อน ไม่งั้นรอบล่าสุดที่ถึงวันแล้ว", () => {
  assert.equal(seasonOfRound({ openDate: "2027-02-01" }), "2026/27");
  assert.equal(seasonOfRound({ openDate: "2027-05-17" }), "2027/28");
  assert.equal(defaultFitnessRound(rounds, "2026-12-26").id, "nov");
  assert.equal(defaultFitnessRound(rounds, "2026-08-10").id, "aug");
  assert.equal(defaultFitnessRound([...rounds, round("feb", "final", "2027-02-01")], "2026-12-26").id, "nov");
  assert.equal(defaultFitnessRound([], "2026-12-26"), null);
});

test("รอบสมรรถภาพ: การ์ดครบทุกชนิดรอบ รอบที่พ้นแล้วกดเปิดย้อนไม่ได้", () => {
  const tiles = seasonTiles(rounds, "2026/27", "2026-12-26");
  assert.deepEqual(tiles.map((t) => [t.type.key, t.round?.id ?? null, t.past ?? null]), [["baseline", null, true], ["monitoring", "aug", null], ["reeval", "nov", null], ["final", null, false]]);
  const html = fitnessTilesHtml(tiles, "nov", new Map([["nov", { done: 1, total: 3, pending: 2 }], ["aug", { done: 3, total: 3, pending: 0 }]]), "2026-12-26");
  assert.match(html, /data-type="baseline" disabled/);
  assert.match(html, /data-type="final">/);
  assert.match(html, /ค้าง 2 คน/);
  assert.match(html, /ครบแล้ว/);
});

test("รอบสมรรถภาพ: นับครบ/ค้าง/ไม่ได้ทดสอบ และปุ่มปิด-เปิดรอบตามเงื่อนไขเดิม", () => {
  const nov = rounds[1];
  const players = ["a", "b", "c", "d"].map((id) => ({ id, team: "THAWEE SC", ageGroup: "U13", nickname: id === "b" ? "<บี>" : id }));
  assert.equal(testsForRound(nov, "U13").length, 2);
  const results = [
    { playerId: "a", tests: { height: { trials: [150] }, weight: { trials: [40] } } },
    { playerId: "b", tests: { height: { trials: [150] } } },
    { playerId: "c", notTested: "บาดเจ็บ" }
  ];
  const rows = roundProgress(nov, players, results);
  assert.deepEqual(progressTally(rows), { done: 1, total: 4, pending: 2 });
  const html = fitnessProgressHtml({ byTeam: new Map([["THAWEE SC", rows]]), team: "THAWEE SC", logo: () => "" });
  assert.match(html, /&lt;บี&gt; 1\/2/);
  assert.match(html, /c · บาดเจ็บ/);
  assert.match(html, /max="4" value="1"/);
  assert.doesNotMatch(roundHeadHtml(nov, "2026-12-26"), /data-fitness-action/);
  assert.match(roundHeadHtml(nov, "2026-11-10"), /data-fitness-action="close"/);
  assert.match(roundHeadHtml({ ...nov, status: "closed" }, "2026-11-10"), /data-fitness-action="reopen"/);
});
