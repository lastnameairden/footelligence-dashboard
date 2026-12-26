import { test } from "node:test";
import assert from "node:assert/strict";
import { ageAttendanceHtml, execDashboardModel, execDashboardHtml, execTrendSixHtml, WATCH_ATTENDANCE_PCT } from "../js/exec-dashboard.js";

const today = "2026-10-22";
const players = [
  { id: "p1", ageGroup: "U15" },
  { id: "p2", ageGroup: "U15" },
  { id: "p3", ageGroup: "U16" },
  { id: "p4", ageGroup: "U16" }
];
const rec = (playerId, date, status, score) => ({ playerId, date, status, scores: score === undefined ? undefined : { a: score } });
// เวลาส่งแผน: ตรงเวลา = 08:00 ของวันนั้น, สาย = เที่ยงคืนของวันถัดไป (เลยเส้นตายของวันนั้น)
const nextDay = (d) => new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10);
const plan = (date, coachName, ageGroups, late) => ({ date, coachName, ageGroups, updatedAt: { toDate: () => new Date(late ? `${nextDay(date)}T00:00:00+07:00` : `${date}T08:00:00+07:00`) } });

test("exec dashboard: month attendance %, delta vs previous month, per age group", () => {
  const attendance = [
    rec("p1", "2026-10-01", "A"), rec("p2", "2026-10-01", "A"), rec("p3", "2026-10-01", "A"), rec("p4", "2026-10-01", "ลา"),
    rec("p1", "2026-09-10", "A"), rec("p2", "2026-09-10", "ลา"), rec("p3", "2026-09-10", "ลา"), rec("p4", "2026-09-10", "ลา"),
    rec("zz", "2026-10-01", "A") // ไม่ใช่นักกีฬาของทีมนี้
  ];
  const m = execDashboardModel({ today, players, attendance });
  assert.equal(m.kpis.players, 4);
  assert.equal(m.kpis.groupCount, 2);
  assert.equal(m.kpis.attendance.pct, 75);
  assert.equal(m.kpis.attendance.delta, 50);
  assert.deepEqual(m.groups.map((g) => [g.ageGroup, g.players, g.pct]), [["U15", 2, 100], ["U16", 2, 50]]);
});

test("exec dashboard: no data gives dashes and null, never NaN", () => {
  const m = execDashboardModel({ today, players: [] });
  assert.equal(m.kpis.attendance.pct, null);
  assert.equal(m.kpis.attendance.delta, null);
  assert.equal(m.kpis.plan.onTimePct, null);
  assert.deepEqual(m.groups, []);
  assert.deepEqual(m.watch, []);
  const html = execDashboardHtml(m, { team: "THAWEE SC", monthLabel: "ตุลาคม 2569" });
  assert.equal(/NaN|undefined|null/.test(html), false);
  assert.ok(html.includes("ยังไม่มีนักกีฬาในทีมนี้"));
});

test("exec dashboard: matches W-D-L per month and per age group, review covers six months, newest first", () => {
  const matches = [
    { date: "2026-10-03", ageGroup: "U15", result: "ชนะ", opponent: "A", scoreUs: 2, scoreThem: 0 },
    { date: "2026-10-10", ageGroup: "U15", result: "เสมอ", opponent: "B", scoreUs: 1, scoreThem: 1 },
    { date: "2026-10-17", ageGroup: "U16", result: "แพ้", opponent: "C", scoreUs: 0, scoreThem: 2 },
    { date: "2026-10-20", ageGroup: "U16", result: "ชนะ", opponent: "D", scoreUs: 3, scoreThem: 1 },
    { date: "2026-09-28", ageGroup: "U16", result: "ชนะ", opponent: "old", scoreUs: 1, scoreThem: 0 }
  ];
  const m = execDashboardModel({ today, players, matches });
  assert.deepEqual([m.kpis.match.win, m.kpis.match.draw, m.kpis.match.lose, m.kpis.match.total], [2, 1, 1, 4]);
  assert.deepEqual(m.groups.map((g) => g.match), [{ win: 1, draw: 1, lose: 0 }, { win: 1, draw: 0, lose: 1 }]);
  assert.equal(m.matchReview.recent[0].opponent, "D");
  assert.ok(m.matchReview.total >= m.kpis.match.total);
});

test("exec dashboard: plan on-time %, late coaches and low-attendance groups go to the watch list", () => {
  const attendance = [rec("p1", "2026-10-02", "A"), rec("p2", "2026-10-02", "A"), rec("p3", "2026-10-02", "A"), rec("p4", "2026-10-02", "ลา")];
  const plans = [plan("2026-10-05", "โค้ชเอ", ["U15"], true), plan("2026-10-06", "โค้ชเอ", ["U15"], true), plan("2026-10-07", "โค้ชเอ", ["U15"], false), plan("2026-10-08", "โค้ชบี", ["U16"], true)];
  const injuries = [
    { ageGroup: "U16", severity: "รุนแรง", status: "กำลังพักฟื้น" },
    { ageGroup: "U16", severity: "เล็กน้อย", status: "หายแล้ว" },
    { ageGroup: "U15", severity: "ปานกลาง", status: "กำลังพักฟื้น", actualReturnDate: "2026-10-01" }
  ];
  const m = execDashboardModel({ today, players, attendance, plans, injuries });
  assert.deepEqual([m.kpis.plan.total, m.kpis.plan.late, m.kpis.plan.onTimePct], [4, 3, 25]);
  assert.deepEqual([m.kpis.injured.active, m.kpis.injured.severe], [1, 1]);
  assert.equal(m.groups[1].injured, 1);
  const texts = m.watch.map((w) => w.text);
  assert.ok(texts.some((t) => t.includes("บาดเจ็บรุนแรง 1")));
  assert.ok(texts.some((t) => t.startsWith("U16") && t.includes("50%") && t.includes(`${WATCH_ATTENDANCE_PCT}%`)));
  assert.ok(texts.some((t) => t.startsWith("โค้ชเอ") && t.includes("สาย 2 ครั้งจาก 3")));
  assert.equal(texts.some((t) => t.startsWith("โค้ชบี")), false, "one late plan is below the threshold");
  assert.equal(m.watch[0].tone, "bad", "severe injuries come first");
});

test("exec dashboard: 30-day trend only covers the window and html escapes names", () => {
  const attendance = [rec("p1", "2026-09-01", "A", 4), rec("p1", "2026-09-30", "A", 2), rec("p2", "2026-10-22", "A", 4), rec("p2", "2026-10-21", "ลา", 2)];
  const m = execDashboardModel({ today, players, attendance });
  assert.deepEqual(m.trend.map((p) => p.date), ["2026-09-30", "2026-10-21", "2026-10-22"]);
  assert.equal(m.trend[0].day, 7);
  assert.equal(m.trend.at(-1).day, 29);
  const html = execDashboardHtml({ ...m, watch: [{ tone: "warn", tag: "โค้ช", text: "<img src=x onerror=alert(1)>" }] }, { team: "T<h1>", monthLabel: "x" });
  assert.equal(html.includes("<img src=x"), false);
  assert.equal(html.includes("T<h1>"), false);
  assert.ok(html.includes("<svg"));
});

test("exec dashboard: age rows lowest first with change from last month, and late-plan bars", () => {
  const attendance = [rec("p1", "2026-09-02", "A"), rec("p4", "2026-09-02", "A"), rec("p1", "2026-10-02", "A"), rec("p4", "2026-10-02", "ลา")];
  const plans = [plan("2026-10-05", "โค้ชเอ", ["U15"], true), plan("2026-10-06", "โค้ชเอ", ["U15"], true), plan("2026-10-07", "โค้ชเอ", ["U15"], false), plan("2026-10-07", "โค้ชเอ", ["U15"], false), plan("2026-10-08", "โค้ชบี", ["U16"], true), plan("2026-10-09", "โค้ชบี", ["U16"], true)];
  const m = execDashboardModel({ today, players, attendance, plans });
  assert.deepEqual([m.groups[1].pct, m.groups[1].prevPct], [0, 100]);
  const html = execDashboardHtml(m, { team: "T", monthLabel: "x" });
  assert.ok(html.includes("exec-age-bad"), "0% is below the warning level");
  assert.ok(html.includes("exec-age-ok"), "passing groups are shown too");
  assert.ok(html.includes("U16 ต่ำสุด 0% และลดลงมากที่สุด"));
  assert.ok(html.indexOf('exec-age-name">U16') < html.indexOf('exec-age-name">U15'), "lowest first");
  assert.ok(html.includes("▼ 100"));
  assert.ok(html.indexOf("สาย 2/2") < html.indexOf("สาย 2/4"), "highest late share first");
  assert.equal(html.includes("watch-alert"), false, "no severe injury, no alert band");
});

test("กราฟ 6 เดือน: หัวข้อบอกระยะห่างจากเป้า และบาดเจ็บแยกตามความรุนแรง", () => {
  const month = (label, pct, severity) => ({ label, pct, injured: Object.values(severity).reduce((a, b) => a + b, 0), severity: { severe: 0, moderate: 0, minor: 0, unknown: 0, ...severity } });
  const trend6 = [month("ก.ย.", 90, { minor: 4 }), month("ต.ค.", 83, { minor: 3, severe: 1, moderate: 3 }), month("พ.ย.", 76, { minor: 2, moderate: 2, severe: 1 })];
  const html = execTrendSixHtml(trend6);
  assert.match(html, /พ\.ย\. 76% ต่ำกว่าเป้า 9 จุด/);
  assert.match(html, /ลดจาก ต\.ค\. 7 จุด · ถึงเป้า 1 จาก 3 เดือน/);
  assert.match(html, /ตอนนี้ 5 คน รุนแรง 1/);
  assert.match(html, /ลดจากสิ้น ต\.ค\. 2 คน/);
  assert.equal(html.includes("ไม่ระบุ"), false, "no unknown severity, no legend entry for it");
  assert.doesNotMatch(execTrendSixHtml(trend6, { loading: true }), /ถึงเป้า 1 จาก|เฉลี่ย/);
});

test("กราฟ 6 เดือน: ความรุนแรงนับจากรายงานบาดเจ็บจริง", () => {
  const injuries = [
    { date: "2026-10-01", severity: "รุนแรง", status: "กำลังพักฟื้น" },
    { date: "2026-10-02", severity: "เล็กน้อย", status: "กำลังพักฟื้น" },
    { date: "2026-10-03", status: "กำลังพักฟื้น" }
  ];
  const m = execDashboardModel({ today, players, injuries });
  assert.deepEqual(m.trend6.at(-1).severity, { severe: 1, moderate: 0, minor: 1, unknown: 1 });
});

test("การเข้าซ้อมรายรุ่น: แสดง 5 รุ่นต่ำสุด ที่เหลือพับไว้ และชื่อรุ่นถูก escape", () => {
  const groups = [95, 62, 70, 88, 91, 99, 80].map((pct, i) => ({ ageGroup: i === 1 ? "<U9>" : "U" + (10 + i), pct, prevPct: null }));
  const html = ageAttendanceHtml(groups);
  assert.match(html, /ดูอีก 2 รุ่น/);
  assert.equal(html.includes("<U9>"), false);
  assert.match(html, /&lt;U9&gt; ต่ำสุด 62%</);
  assert.equal(ageAttendanceHtml([]), "");
});
