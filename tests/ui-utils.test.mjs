import { test } from "node:test";
import assert from "node:assert/strict";
import {
  escapeHtml,
  safeHttpUrl,
  monthDateRange,
  teamDateRangeQuery,
  monthQuery,
  coachPositionLabel,
  coachPositionAllowsMultipleAgeGroups,
  computeAvgScore,
  isPlayerFullyEvaluated,
  isPlayerOwnedByCoach,
  getCoachPlayerIds,
  ageGroupNumber,
  ageGroupSortKey,
  calcAge,
  isTrainingPlanLate,
  submissionDeadlineFor,
  isCoachSubmissionOnTime,
  isReportLate,
  todayBangkok,
  thisMonthBangkok,
  bangkokHour,
  monthsAgoBangkok,
  daysAgoBangkok,
  trainingPlanHasAttachment,
  computeDailyAvgScores,
  buildAvgScoreSparklineSvg,
  computeMissingPlanDaysByTeam,
  trainingDatesForMonth,
  coachDayStats,
  isSameCoachName,
  isRecordOfCoach
} from "../js/ui-utils.js";

const ts = (date) => ({ toDate: () => date });

test("escapeHtml: escapes the five HTML-significant characters", () => {
  assert.equal(escapeHtml(`<a href="x" onclick='y'>&</a>`), "&lt;a href=&quot;x&quot; onclick=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
});

test("escapeHtml: neutralises an XSS payload (no raw < or > survive)", () => {
  const out = escapeHtml("<img src=x onerror=alert(1)>");
  assert.ok(!out.includes("<") && !out.includes(">"));
});

test("escapeHtml: null/undefined become empty string, other values are stringified", () => {
  assert.equal(escapeHtml(null), "");
  assert.equal(escapeHtml(undefined), "");
  assert.equal(escapeHtml(0), "0");
  assert.equal(escapeHtml(12.5), "12.5");
});

test("safeHttpUrl: accepts https and escapes quotes so attributes cannot be closed early", () => {
  assert.equal(safeHttpUrl("https://firebasestorage.googleapis.com/a.jpg"), "https://firebasestorage.googleapis.com/a.jpg");
  assert.equal(safeHttpUrl("HTTPS://example.com/x"), "HTTPS://example.com/x");
  assert.equal(safeHttpUrl('https://a.com/"onerror="x'), "https://a.com/&quot;onerror=&quot;x");
});

test("safeHttpUrl: rejects everything that is not an https string", () => {
  for (const bad of ["javascript:alert(1)", "data:text/html,<script>", "http://a.com", "//a.com", "", null, undefined, 42, {}]) {
    assert.equal(safeHttpUrl(bad), "", `should reject ${String(bad)}`);
  }
});

test("monthDateRange: string range covering the whole month", () => {
  assert.deepEqual(monthDateRange("2026-03"), { start: "2026-03-01", end: "2026-03-31" });
});

test("teamDateRangeQuery: always filters by team equality plus the date range (required by firestore.rules)", () => {
  const q = teamDateRangeQuery("sessions", "THAWEE SC", "2026-03-01", "2026-03-31");
  assert.equal(q.source.name, "sessions");
  assert.deepEqual(q.constraints, [
    { type: "where", field: "team", op: "==", value: "THAWEE SC" },
    { type: "where", field: "date", op: ">=", value: "2026-03-01" },
    { type: "where", field: "date", op: "<=", value: "2026-03-31" }
  ]);
});

test("monthQuery: team-scoped when a team is given, date-range only for admin (no team)", () => {
  const scoped = monthQuery("attendance", "KHAMPHEE FOOTBALL", "2026-03");
  assert.ok(scoped.constraints.some((c) => c.field === "team" && c.op === "==" && c.value === "KHAMPHEE FOOTBALL"));
  const all = monthQuery("attendance", null, "2026-03");
  assert.ok(!all.constraints.some((c) => c.field === "team"));
  assert.equal(all.constraints.length, 2);
});

test("coach positions: labels and multi-age-group rule", () => {
  assert.equal(coachPositionLabel("head_coach"), "Head Coach");
  assert.equal(coachPositionLabel("nope"), "-");
  assert.equal(coachPositionAllowsMultipleAgeGroups("head_coach"), false);
  assert.equal(coachPositionAllowsMultipleAgeGroups("assistant_coach"), false);
  assert.equal(coachPositionAllowsMultipleAgeGroups("gk_coach"), true);
  assert.equal(coachPositionAllowsMultipleAgeGroups("fitness_coach"), true);
});

test("computeAvgScore: averages only filled categories, null when none", () => {
  assert.equal(computeAvgScore(null), null);
  assert.equal(computeAvgScore({}), null);
  assert.equal(computeAvgScore({ physical: 4, ballSkill: 2 }), 3);
  assert.equal(computeAvgScore({ physical: 5, ballSkill: 5, gameReading: 5, attitude: 5 }), 5);
});

test("isPlayerFullyEvaluated: present players need all 4 scores, other statuses need none", () => {
  assert.equal(isPlayerFullyEvaluated(null), false);
  assert.equal(isPlayerFullyEvaluated({}), false);
  assert.equal(isPlayerFullyEvaluated({ status: "I" }), true);
  assert.equal(isPlayerFullyEvaluated({ status: "A", scores: { physical: 3, ballSkill: 3, gameReading: 3 } }), false);
  assert.equal(isPlayerFullyEvaluated({ status: "A", scores: { physical: 3, ballSkill: 3, gameReading: 3, attitude: 3 } }), true);
});

test("isPlayerOwnedByCoach: position and age group decide ownership", () => {
  const gk = { id: "1", ageGroup: "U12", position: "GK" };
  const cm = { id: "2", ageGroup: "U12", position: "CM" };
  const other = { id: "3", ageGroup: "U14", position: "CM" };
  const head = { coachPosition: "head_coach", ageGroups: ["U12"] };
  const gkCoach = { coachPosition: "gk_coach", ageGroups: ["U12", "U14"] };
  const fitness = { coachPosition: "fitness_coach", ageGroups: ["U12"] };
  assert.equal(isPlayerOwnedByCoach(head, gk), false);
  assert.equal(isPlayerOwnedByCoach(head, cm), true);
  assert.equal(isPlayerOwnedByCoach(head, other), false);
  assert.equal(isPlayerOwnedByCoach(gkCoach, gk), true);
  assert.equal(isPlayerOwnedByCoach(gkCoach, cm), false);
  assert.equal(isPlayerOwnedByCoach(fitness, gk), true);
  assert.equal(isPlayerOwnedByCoach({ coachPosition: "head_coach" }, cm), false);
  assert.deepEqual([...getCoachPlayerIds(head, [gk, cm, other])], ["2"]);
});

test("age group ordering: numeric, not alphabetical; no number sorts last", () => {
  assert.equal(ageGroupNumber("U9"), 9);
  assert.equal(ageGroupNumber("U10"), 10);
  assert.equal(ageGroupNumber("ไม่ระบุรุ่นอายุ"), Infinity);
  assert.ok(ageGroupSortKey(["U9"]) < ageGroupSortKey(["U10"]));
  assert.equal(ageGroupSortKey(["U14", "U10"]), 10);
  assert.equal(ageGroupSortKey([]), Infinity);
  assert.equal(ageGroupSortKey(undefined), Infinity);
});

test("calcAge: birthday not yet reached this year subtracts one", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-06-15T12:00:00+07:00") });
  assert.equal(calcAge("2014-06-15"), 12);
  assert.equal(calcAge("2014-06-16"), 11);
  assert.equal(calcAge("2014-01-01"), 12);
  assert.equal(calcAge("2014-06-15T00:00:00Z"), 12);
  assert.equal(calcAge(""), null);
  assert.equal(calcAge("not a date"), null);
});

test("isTrainingPlanLate: after 14:00 of the plan date is late", () => {
  assert.equal(isTrainingPlanLate({ date: "2026-03-10", updatedAt: ts(new Date("2026-03-10T13:59:00+07:00")) }), false);
  assert.equal(isTrainingPlanLate({ date: "2026-03-10", updatedAt: ts(new Date("2026-03-10T14:01:00+07:00")) }), true);
  assert.equal(isTrainingPlanLate({ date: "2026-03-10", updatedAt: ts(new Date("2026-03-11T08:00:00+07:00")) }), true);
  assert.equal(isTrainingPlanLate({ date: "2026-03-10" }), false);
});

test("submission deadline is 23:59:59 local time on the session date", () => {
  assert.deepEqual(submissionDeadlineFor("2026-03-10"), new Date("2026-03-10T23:59:59+07:00"));
});

test("isReportLate: after 23:59:59 of the report date is late", () => {
  assert.equal(isReportLate({ date: "2026-03-10", updatedAt: ts(new Date("2026-03-10T23:59:59+07:00")) }), false);
  assert.equal(isReportLate({ date: "2026-03-10", updatedAt: ts(new Date("2026-03-11T00:00:01+07:00")) }), true);
  assert.equal(isReportLate({ date: "2026-03-10" }), false);
});

test("isCoachSubmissionOnTime: uses the latest attendance save; none means not on time", () => {
  const session = { date: "2026-03-10" };
  const early = { updatedAt: ts(new Date("2026-03-10T18:00:00+07:00")) };
  const late = { updatedAt: ts(new Date("2026-03-11T09:00:00+07:00")) };
  assert.equal(isCoachSubmissionOnTime(session, [early]), true);
  assert.equal(isCoachSubmissionOnTime(session, [early, late]), false);
  assert.equal(isCoachSubmissionOnTime(session, []), false);
  assert.equal(isCoachSubmissionOnTime({}, [early]), false);
});

// ---------- เวลาไทย (UTC+7): เดิมใช้วันที่ตาม UTC ทำให้ 00:00-07:00 น. ได้ "เมื่อวาน" ----------
test("todayBangkok: 00:00-06:59 Thai time is already the new day (17:00-23:59 UTC of the previous day)", () => {
  assert.equal(todayBangkok(new Date("2026-03-10T16:59:59Z")), "2026-03-10");
  assert.equal(todayBangkok(new Date("2026-03-10T17:00:00Z")), "2026-03-11");
  assert.equal(todayBangkok(new Date("2026-03-11T06:00:00+07:00")), "2026-03-11");
  assert.equal(todayBangkok(new Date("2026-03-11T00:00:00+07:00")), "2026-03-11");
  assert.equal(todayBangkok(new Date("2026-03-10T23:59:59+07:00")), "2026-03-10");
});

test("thisMonthBangkok: first minutes of the 1st in Thailand already belong to the new month", () => {
  assert.equal(thisMonthBangkok(new Date("2026-02-28T17:00:00Z")), "2026-03");
  assert.equal(thisMonthBangkok(new Date("2026-02-28T16:59:00Z")), "2026-02");
  assert.equal(thisMonthBangkok(new Date("2025-12-31T17:00:00Z")), "2026-01");
});

test("bangkokHour: hour of day in Thailand regardless of machine timezone", () => {
  assert.equal(bangkokHour(new Date("2026-03-10T07:00:00Z")), 14);
  assert.equal(bangkokHour(new Date("2026-03-10T17:00:00Z")), 0);
  assert.equal(bangkokHour(new Date("2026-03-10T16:59:00Z")), 23);
});

test("monthsAgoBangkok: steps back whole months, across year boundaries and short months", () => {
  const now = new Date("2026-03-31T10:00:00+07:00");
  assert.equal(monthsAgoBangkok(0, now), "2026-03");
  assert.equal(monthsAgoBangkok(1, now), "2026-02");
  assert.equal(monthsAgoBangkok(3, now), "2025-12");
  assert.equal(monthsAgoBangkok(14, now), "2025-01");
});

test("trainingPlanHasAttachment: a plan needs a new file or a kept existing file", () => {
  assert.equal(trainingPlanHasAttachment({ hasNewFile: false, existingFileUrl: null, removeExisting: false }), false);
  assert.equal(trainingPlanHasAttachment({ hasNewFile: true, existingFileUrl: null, removeExisting: false }), true);
  assert.equal(trainingPlanHasAttachment({ hasNewFile: false, existingFileUrl: "https://x/y.pdf", removeExisting: false }), true);
  // ลบไฟล์เดิมแล้วยังไม่เลือกไฟล์ใหม่ = ไม่มีไฟล์ ส่งไม่ได้
  assert.equal(trainingPlanHasAttachment({ hasNewFile: false, existingFileUrl: "https://x/y.pdf", removeExisting: true }), false);
  // ลบไฟล์เดิมแต่เลือกไฟล์ใหม่ = ส่งได้
  assert.equal(trainingPlanHasAttachment({ hasNewFile: true, existingFileUrl: "https://x/y.pdf", removeExisting: true }), true);
  assert.equal(trainingPlanHasAttachment({ hasNewFile: false, existingFileUrl: "", removeExisting: false }), false);
});

test("computeDailyAvgScores: groups by date and averages across players, dropping records with no score yet", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: new Date("2026-03-20T12:00:00+07:00") });
  const records = [
    { date: "2026-03-18", scores: { physical: 4, ballSkill: 4, gameReading: 4, attitude: 4 } }, // avg 4
    { date: "2026-03-18", scores: { physical: 2, ballSkill: 2, gameReading: 2, attitude: 2 } }, // avg 2 -> day avg (4+2)/2=3
    { date: "2026-03-19", scores: { physical: 3, ballSkill: 3, gameReading: 3, attitude: 3 } }, // avg 3
    { date: "2026-03-19", status: "I" }, // ไม่มีคะแนน (ลา/บาดเจ็บ) ไม่นับ
    { date: "2025-01-01", scores: { physical: 1, ballSkill: 1, gameReading: 1, attitude: 1 } } // เกิน 30 วัน ไม่นับ
  ];
  const days = computeDailyAvgScores(records, 30);
  assert.deepEqual(days.map((d) => d.date), ["2026-03-18", "2026-03-19"]);
  assert.equal(days[0].avg, 3);
  assert.equal(days[1].avg, 3);
});

test("computeDailyAvgScores: empty or all-unscored input gives an empty list", () => {
  assert.deepEqual(computeDailyAvgScores([], 30), []);
  assert.deepEqual(computeDailyAvgScores([{ date: "2026-03-18", status: "I" }], 30), []);
});

test("buildAvgScoreSparklineSvg: renders a path for 2+ points, a placeholder message otherwise", () => {
  assert.match(buildAvgScoreSparklineSvg([{ date: "2026-03-18", avg: 3 }, { date: "2026-03-19", avg: 3.5 }]), /<svg/);
  assert.match(buildAvgScoreSparklineSvg([{ date: "2026-03-18", avg: 3 }]), /ยังไม่มีข้อมูล/);
  assert.match(buildAvgScoreSparklineSvg([]), /ยังไม่มีข้อมูล/);
});

test("daysAgoBangkok: steps back whole days in Thai time, across month/year boundaries", () => {
  assert.equal(daysAgoBangkok(0, new Date("2026-03-15T10:00:00+07:00")), "2026-03-15");
  assert.equal(daysAgoBangkok(13, new Date("2026-03-15T10:00:00+07:00")), "2026-03-02");
  assert.equal(daysAgoBangkok(14, new Date("2026-03-01T10:00:00+07:00")), "2026-02-15");
  assert.equal(daysAgoBangkok(1, new Date("2026-01-01T10:00:00+07:00")), "2025-12-31");
  // ช่วงตี 0-7 เวลาไทยเป็นวันใหม่แล้วแม้เวลา UTC ยังเป็นวันเดิม (ดู todayBangkok)
  assert.equal(daysAgoBangkok(0, new Date("2026-03-10T17:00:00Z")), "2026-03-11");
});

// ตัวเลือก "ขยายช่วงตรวจจับ" ของการแจ้งเตือนผู้ดูแลระบบ — เช็คแผนการฝึกซ้อมที่ยังไม่ส่งย้อนหลัง 14 วัน แทนแค่วันนี้
const WINDOW = { windowStart: "2026-03-01", todayStr: "2026-03-14", deadlineHour: 14, currentHour: 15 };

test("computeMissingPlanDaysByTeam: only counts days with a real session and no matching plan", () => {
  const sessions = [
    { team: "A", date: "2026-03-10" }, // ซ้อมจริง ไม่มีแผน -> ขาด
    { team: "A", date: "2026-03-11" }, // ซ้อมจริง มีแผนแล้ว -> ไม่ขาด
    { team: "A", date: "2026-03-12", noTraining: true }, // ติ๊กไม่มีซ้อม -> ไม่นับ ไม่ว่าจะมีแผนหรือไม่
    { team: "B", date: "2026-03-10" } // ทีม B ซ้อมจริง ไม่มีแผน -> ขาด
  ];
  const plans = [{ team: "A", date: "2026-03-11" }];
  const missing = computeMissingPlanDaysByTeam(sessions, plans, WINDOW);
  assert.equal(missing.get("A"), 1);
  assert.equal(missing.get("B"), 1);
});

test("computeMissingPlanDaysByTeam: today doesn't count as missing until the deadline hour passes", () => {
  const sessions = [{ team: "A", date: "2026-03-14" }]; // = todayStr
  const beforeDeadline = computeMissingPlanDaysByTeam(sessions, [], { ...WINDOW, currentHour: 10 });
  assert.equal(beforeDeadline.has("A"), false);
  const afterDeadline = computeMissingPlanDaysByTeam(sessions, [], { ...WINDOW, currentHour: 15 });
  assert.equal(afterDeadline.get("A"), 1);
});

test("computeMissingPlanDaysByTeam: ignores sessions/plans outside the window and duplicate session docs", () => {
  const sessions = [
    { team: "A", date: "2026-02-15" }, // ก่อน windowStart -> ไม่นับ
    { team: "A", date: "2026-03-10" },
    { team: "A", date: "2026-03-10" } // เอกสาร session ซ้ำวันเดียวกัน -> ยังนับเป็น 1 วัน ไม่ใช่ 2
  ];
  const missing = computeMissingPlanDaysByTeam(sessions, [], WINDOW);
  assert.equal(missing.get("A"), 1);
});

test("computeMissingPlanDaysByTeam: no sessions or all planned gives an empty map", () => {
  assert.equal(computeMissingPlanDaysByTeam([], [], WINDOW).size, 0);
  const sessions = [{ team: "A", date: "2026-03-10" }];
  const plans = [{ team: "A", date: "2026-03-10" }];
  assert.equal(computeMissingPlanDaysByTeam(sessions, plans, WINDOW).size, 0);
});

// เกณฑ์ที่ต้องส่งของแต่ละทีมต่อเดือน ต้องตรงกับจำนวนวันตามวันฝึกซ้อมปกติของทีมนั้นจริงๆ ในปฏิทินเดือนนั้น
// (ตรวจไขว้กับค่าที่คำนวณมือ/สคริปต์แยกไว้ล่วงหน้า ไม่ใช่ใช้ตรรกะเดียวกับ implementation)
test("trainingDatesForMonth: the team's weekdays of the month, up to today when the month is not over", () => {
  assert.equal(trainingDatesForMonth("THAWEE SC", "2026-09").length, 22);
  assert.equal(trainingDatesForMonth("THAMMASATHIT", "2026-09").length, 26);
  assert.equal(trainingDatesForMonth("KHAMPHEE FOOTBALL", "2026-02").length, 20);
  assert.equal(trainingDatesForMonth("THAWEE SC", "2026-02").at(-1), "2026-02-27", "February ends on its real last day");
  assert.deepEqual(trainingDatesForMonth("THAWEE SC", "2026-09", { today: "2026-09-03" }), ["2026-09-01", "2026-09-02", "2026-09-03"]);
  assert.deepEqual(trainingDatesForMonth("THAWEE SC", "2026-10", { today: "2026-09-30" }), [], "future month");
  assert.deepEqual(trainingDatesForMonth("ไม่มีทีมนี้", "2026-09"), []);
});
test("trainingDatesForMonth: same calendar for every age group, less only the matches and cancelling events that group reported", () => {
  const team = "THAWEE SC";
  const sessions = [
    { team, date: "2026-09-01", noTraining: true },
    { team, date: "2026-09-02", matchDayAgeGroups: ["U12"] }
  ];
  const eventDocs = [{ team, events: [
    { type: "exam", impact: "no-training", start: "2026-09-03", end: "2026-09-04", ageGroups: ["U12"] },
    { type: "change-day", oldDate: "2026-09-07", newDate: "2026-09-05", ageGroups: ["U14"] }
  ] }];
  const u12 = trainingDatesForMonth(team, "2026-09", { ageGroups: ["U12"], sessions, eventDocs });
  assert.deepEqual(u12.slice(0, 2), ["2026-09-01", "2026-09-07"], "the no-training button does not lower the quota; another group's moved day does not touch U12");
  assert.equal(u12.length, 19);
  const reported = trainingDatesForMonth(team, "2026-09", { ageGroups: ["U12"], matchReports: [{ team, date: "2026-09-08", ageGroup: "U12" }] });
  assert.equal(reported.length, 21, "a reported match takes that day off the group's quota");
  assert.equal(trainingDatesForMonth(team, "2026-09", { ageGroups: [], sessions, eventDocs }).length, 22, "a coach with no age group gets the calendar");
  const u14 = trainingDatesForMonth(team, "2026-09", { ageGroups: ["U14"], sessions, eventDocs });
  assert.ok(u14.includes("2026-09-05") && !u14.includes("2026-09-07") && u14.includes("2026-09-03"));
  assert.equal(trainingDatesForMonth(team, "2026-09", { ageGroups: ["U12", "U14"], sessions, eventDocs }).includes("2026-09-03"), true, "one of the coach's groups still trains");
});
test("coachDayStats: counts days, ignores submissions outside the training days, several in one day count once", () => {
  const ts = (iso) => ({ toDate: () => new Date(iso) });
  const coach = { id: "c1", name: "A", coachPosition: "head_coach", ageGroups: ["U12"] };
  const players = [{ id: "p1", ageGroup: "U12", position: "CM" }];
  const dates = ["2026-09-01", "2026-09-02", "2026-09-03"];
  const plan = (date, hour) => ({ date, coachId: "c1", updatedAt: ts(`${date}T${hour}:00:00+07:00`) });
  const s = coachDayStats({
    dates,
    coach,
    players,
    sessions: [{ id: "s1", date: "2026-09-01" }],
    attendance: [{ sessionId: "s1", playerId: "p1", updatedAt: ts("2026-09-01T17:00:00+07:00") }],
    plans: [plan("2026-09-01", "08"), plan("2026-09-01", "20"), plan("2026-09-02", "15"), plan("2026-09-06", "08")],
    reports: [plan("2026-09-01", "18")]
  });
  assert.equal(s.quota, 3);
  assert.deepEqual(s.plan, { days: 2, onTime: 1, late: 1, missing: 1 });
  assert.deepEqual(s.checkin, { days: 1, onTime: 1, late: 0, missing: 2 });
  assert.deepEqual([s.report.days, s.complete], [1, 1]);
  assert.deepEqual(s.byDate[1], { date: "2026-09-02", plan: "late", checkin: "none", report: "none" });
});

test("isSameCoachName: tolerates spacing, case and the โค้ช prefix but not different names", () => {
  assert.equal(isSameCoachName("โค้ชบอม", "บอม"), true);
  assert.equal(isSameCoachName("  โค้ช  บอม ", "โค้ชบอม"), true);
  assert.equal(isSameCoachName("Tong", "tong"), true);
  assert.equal(isSameCoachName("โค้ชบอม", "โค้ชบิว"), false);
  assert.equal(isSameCoachName("", ""), false);
  assert.equal(isSameCoachName(null, "บอม"), false);
});
test("isRecordOfCoach: matches by coachId even when the name was changed, else falls back to name", () => {
  const coach = { id: "u1", name: "โค้ชบอม" };
  assert.equal(isRecordOfCoach({ coachId: "u1", coachName: "COACH BOM" }, coach), true);
  assert.equal(isRecordOfCoach({ coachId: "admin", coachName: "โค้ชบอม" }, coach), true);
  assert.equal(isRecordOfCoach({ coachId: "u2", coachName: "COACH BOM" }, coach), false);
});
