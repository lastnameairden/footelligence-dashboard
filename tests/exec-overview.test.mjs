import { test } from "node:test";
import assert from "node:assert/strict";
import { curriculumProgress, execDashboardHtml, execDashboardModel, execTrendSixHtml, fitnessProgress, injuredOn, statusByCount, statusByPercent, summarySentences } from "../js/exec-dashboard.js";
import { EXEC_THRESHOLDS } from "../js/exec-config.js";

// หน้าภาพรวมผู้บริหาร (งาน 2): การ์ดสถานะ 6 ใบ · กราฟ 6 เดือน · ประโยคสรุป
const today = "2026-10-22";
const players = [
  { id: "p1", ageGroup: "U15" },
  { id: "p2", ageGroup: "U15" },
  { id: "p3", ageGroup: "U16" },
  { id: "p4", ageGroup: "U16" }
];
const rec = (playerId, date, status) => ({ playerId, date, status });
const nextDay = (d) => new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10);
const plan = (date, late) => ({ date, coachName: "ก", ageGroups: ["U15"], updatedAt: { toDate: () => new Date(late ? `${nextDay(date)}T00:00:00+07:00` : `${date}T08:00:00+07:00`) } });
const stamp = (iso) => ({ toDate: () => new Date(iso) });

test("status colours: percent thresholds (85/70) and injured counts (2/5) include the boundaries", () => {
  const t = EXEC_THRESHOLDS;
  assert.deepEqual([100, 85, 84, 70, 69, 0].map((v) => statusByPercent(v, t.attendance)), ["ok", "ok", "warn", "warn", "bad", "bad"]);
  assert.deepEqual([90, 89, 75, 74].map((v) => statusByPercent(v, t.onTime)), ["ok", "warn", "warn", "bad"]);
  assert.deepEqual([0, 2, 3, 5, 6].map((v) => statusByCount(v, t.injured)), ["ok", "ok", "warn", "warn", "bad"]);
  assert.equal(statusByPercent(null, t.attendance), null);
  assert.equal(statusByCount(undefined, t.injured), null);
});

test("curriculum progress: week from the phase start date, never guessed without one", () => {
  assert.equal(curriculumProgress("2027-01-10", {}), null);
  const starts = { 1: "2027-01-04", 2: "2027-04-05" };
  assert.deepEqual(curriculumProgress("2027-01-01", starts), { state: "before", phase: 1, name: "Acquire", start: "2027-01-04" });
  assert.equal(curriculumProgress("2027-01-04", starts).week, 1);
  assert.equal(curriculumProgress("2027-01-10", starts).week, 1);
  assert.equal(curriculumProgress("2027-01-11", starts).week, 2);
  const w12 = curriculumProgress("2027-03-28", starts);
  assert.deepEqual([w12.phase, w12.week, w12.state], [1, 12, "running"]);
  // สัปดาห์ที่ 13 ของรอบ 12 สัปดาห์ = ช่วงพักก่อนรอบถัดไป
  assert.equal(curriculumProgress("2027-03-29", starts).state, "gap");
  const p2 = curriculumProgress("2027-04-05", starts);
  assert.deepEqual([p2.phase, p2.name, p2.week], [2, "Develop", 1]);
  const gap = curriculumProgress("2027-04-05", { 1: "2027-01-04" });
  assert.deepEqual([gap.state, gap.week, gap.weeks], ["gap", 12, 12]);
});

test("injuredOn: counts reports open at the end of a day, healed ones drop out", () => {
  const inj = [
    { date: "2026-09-10", status: "หายแล้ว", actualReturnDate: "2026-10-05" },
    { date: "2026-10-01", status: "กำลังพักฟื้น" },
    { date: "2026-08-01", status: "หายแล้ว", updatedAt: stamp("2026-08-20T03:00:00+07:00") }
  ];
  assert.equal(injuredOn(inj, "2026-07-31"), 0);
  assert.equal(injuredOn(inj, "2026-08-15"), 1);
  assert.equal(injuredOn(inj, "2026-09-30"), 1);
  assert.equal(injuredOn(inj, "2026-10-05"), 1, "first one healed that day, the second is open");
  assert.equal(injuredOn(inj, "2026-10-31"), 1);
  assert.equal(injuredOn([{ date: "2026-10-01" }], "2026-09-30"), 0, "not reported yet");
});

test("model: 6-month trend, on-time with reports, injured delta and statuses", () => {
  const attendance = [
    rec("p1", "2026-05-04", "A"), rec("p2", "2026-05-04", "ลา"),
    rec("p1", "2026-09-10", "A"), rec("p2", "2026-09-10", "A"),
    rec("p1", "2026-10-01", "A"), rec("p2", "2026-10-01", "ลา"), rec("p3", "2026-10-01", "A"), rec("p4", "2026-10-01", "A")
  ];
  const plans = [plan("2026-10-05", false), plan("2026-10-06", true), plan("2026-09-05", true)];
  const lateReport = { date: "2026-10-07", updatedAt: stamp("2026-10-08T01:00:00+07:00") };
  const okReport = { date: "2026-10-08", updatedAt: stamp("2026-10-08T20:00:00+07:00") };
  const prevReport = { date: "2026-09-08", updatedAt: stamp("2026-09-08T20:00:00+07:00") };
  const injuries = [
    { date: "2026-09-12", status: "กำลังพักฟื้น", severity: "เล็กน้อย" },
    { date: "2026-10-02", status: "กำลังพักฟื้น", severity: "รุนแรง" }
  ];
  const m = execDashboardModel({ today, players, attendance, plans, reports: [lateReport, okReport, prevReport], injuries });
  assert.deepEqual(m.trend6.map((p) => p.label), ["พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค."]);
  assert.deepEqual(m.trend6.map((p) => p.pct), [50, null, null, null, 100, 75]);
  assert.deepEqual(m.trend6.map((p) => p.injured), [0, 0, 0, 0, 1, 2]);
  assert.deepEqual([m.kpis.onTime.total, m.kpis.onTime.late, m.kpis.onTime.pct], [4, 2, 50]);
  assert.equal(m.kpis.onTime.delta, 0, "September: 1 late plan + 1 on-time report = 50% too");
  assert.deepEqual([m.kpis.injured.active, m.kpis.injured.delta], [2, 1]);
  assert.deepEqual(m.status, { attendance: "warn", injured: "ok", onTime: "bad", fitness: null });
  assert.equal(m.kpis.curriculum, null);
});

test("fitness progress: latest started round, complete players only, in-progress rounds get no colour", () => {
  const roster = [{ id: "a", ageGroup: "U15" }, { id: "b", ageGroup: "U15" }, { id: "c", ageGroup: "U15" }, { id: "d", ageGroup: "U8" }];
  const rounds = [
    { id: "r1", roundType: "baseline", openDate: "2026-05-17", closeDate: "2026-05-30", makeupUntil: "2026-06-13", testCodes: ["height"] },
    { id: "r2", roundType: "reeval", openDate: "2026-11-08", closeDate: "2026-11-21", makeupUntil: "2026-12-05", testCodes: ["height", "weight"] },
    { id: "r3", roundType: "final", openDate: "2027-02-01", closeDate: "2027-02-14", makeupUntil: "2027-02-28", testCodes: ["height"] }
  ];
  const result = (playerId, tests, notTested) => ({ roundId: "r2", playerId, tests, notTested });
  const full = { height: { trials: [170] }, weight: { trials: [60] } };
  const results = [result("a", full), result("b", { height: { trials: [170] } }), result("c", {}, true), { ...result("a", full), roundId: "r1" }];
  const closed = fitnessProgress({ today: "2026-12-18", rounds, results, players: roster });
  assert.deepEqual([closed.roundId, closed.done, closed.total, closed.pct, closed.state, closed.inProgress], ["r2", 1, 3, 33, "closed", false], "U8 has no tests; round r3 has not opened");
  assert.equal(fitnessProgress({ today: "2026-11-10", rounds, results, players: roster }).inProgress, true);
  assert.equal(fitnessProgress({ today: "2026-01-01", rounds, results, players: roster }), null);
  assert.equal(execDashboardModel({ today: "2026-11-10", players: roster, rounds, fitnessResults: results }).status.fitness, null);
  assert.equal(execDashboardModel({ today: "2026-12-18", players: roster, rounds, fitnessResults: results }).status.fitness, "bad");
});

test("summary: three plain sentences built from the numbers", () => {
  const kpis = {
    attendance: { pct: 88, delta: 3 },
    onTime: { pct: 82 },
    injured: { active: 4, severe: 1 },
    match: { win: 3, draw: 1, lose: 2, total: 6 }
  };
  const lines = summarySentences({ kpis, groups: [{ ageGroup: "U15", pct: 70 }, { ageGroup: "U16", pct: 90 }, { ageGroup: "U17", pct: null }], threshold: 85 });
  assert.equal(lines.length, 3);
  assert.equal(lines[0], "เดือนนี้มาซ้อม 88% เพิ่มขึ้น 3 จุดจากเดือนก่อน");
  assert.equal(lines[1], "ส่งแผนและรายงานตรงเวลา 82% และมีผู้เล่นบาดเจ็บ 4 คน (รุนแรง 1 คน)");
  assert.equal(lines[2], "ควรติดตามรุ่น U15 ที่มาซ้อม 70% · ผลแข่งเดือนนี้ ชนะ 3 เสมอ 1 แพ้ 2");
  const empty = summarySentences({ kpis: { attendance: { pct: null, delta: null }, onTime: { pct: null }, injured: { active: 0, severe: 0 }, match: { total: 0 } }, groups: [], threshold: 85 });
  assert.deepEqual(empty, ["ยังไม่มีข้อมูลเช็คชื่อของเดือนนี้", "ยังไม่มีแผนหรือรายงานของเดือนนี้ และไม่มีผู้เล่นบาดเจ็บ", "ไม่มีรุ่นที่มาซ้อมต่ำกว่าเกณฑ์"]);
});

test("html: six cards, six-month chart and summary visible, details folded, nothing NaN", () => {
  const m = execDashboardModel({ today, players, attendance: [rec("p1", "2026-10-01", "A")], phaseStarts: { 1: "2026-09-28" } });
  const html = execDashboardHtml(m, { team: "THAWEE SC", monthLabel: "ตุลาคม 2569", trendLoading: true });
  assert.equal((html.match(/class="exec-card"/g) || []).length, 6);
  assert.ok(html.includes('id="exec-trend6"') && html.includes('id="exec-pdf-btn"'));
  assert.ok(html.includes("Phase 1</span>") && html.includes("สัปดาห์ 4/12 · Acquire"));
  assert.equal((html.match(/<li>/g) || []).length, 3);
  assert.ok(/<details class="exec-more no-print">/.test(html));
  assert.equal(/NaN|undefined|null/.test(html), false);
  assert.ok(execTrendSixHtml([{ label: "<b>x</b>", pct: null, injured: 0 }]).includes("ยังไม่มีข้อมูลเพียงพอ"));
  assert.equal(execTrendSixHtml([{ label: "<b>x</b>", pct: 50, injured: 1 }]).includes("<b>x</b>"), false);
});
