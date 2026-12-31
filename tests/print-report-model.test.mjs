import { MAIN_PART_BY_BRACKET } from "../js/training-plan-topics.js";
import { test } from "node:test";
import assert from "node:assert/strict";
import { coachMonth, deltaHtml, meetingsHtml, nextMonthEvents, nextMonthHtml, quotaDeductions, quotaDeductionsHtml, reportedCoaches, summaryLines, trendStripsHtml, trainingTopicsHtml, TOPIC_GROUPS, topAthletes, topAthletesHtml } from "../js/print-report-model.js";

const ts = (iso) => ({ toDate: () => new Date(iso) });
const team = "THAWEE SC";
const coach = { id: "c1", name: "โค้ชเอ", coachPosition: "head_coach", ageGroups: ["U12"] };
const player = (id, ageGroup, fullName, nickname) => ({ id, ageGroup, fullName, nickname, position: "CM" });
const players = [player("p1", "U12", "หนึ่ง", "เอ"), player("p2", "U12", "สอง", ""), player("p3", "U12", "สาม", ""), player("p4", "U14", "สี่", "")];
const mark = (playerId, day, value, status = "A") => ({ playerId, date: `2026-09-0${day}`, status, scores: status === "A" ? { physical: value, ballSkill: value, gameReading: value, attitude: value } : {}, updatedAt: ts(`2026-09-0${day}T10:00:00Z`) });

test("coach month: quota per coach from real training days, completeness over the same days, daily trend", () => {
  const data = {
    sessions: [{ team, id: "s1", date: "2026-09-01" }, { team, id: "s2", date: "2026-09-02", noTraining: true }],
    attendance: [{ sessionId: "s1", playerId: "p1", updatedAt: ts("2026-09-01T10:00:00Z") }],
    plans: [{ date: "2026-09-01", coachId: "c1", updatedAt: ts("2026-09-01T01:00:00Z") }],
    reports: [{ date: "2026-09-01", coachId: "c1", updatedAt: ts("2026-09-01T10:00:00Z") }],
    matchReports: [],
    eventDocs: []
  };
  const m = coachMonth({ team, month: "2026-09", coaches: [coach], players, data, today: "2026-09-03" });
  assert.equal(m.rows[0].quota, 3, "1st to 3rd: the no-training button does not lower the quota");
  assert.equal(m.rows[0].completePercent, 33);
  assert.equal(m.completePct, 33);
  assert.equal(m.kpi.planPct, 100);
  assert.deepEqual(m.daily.plan.map((d) => [d.date, d.onTime, d.none]), [["2026-09-01", 1, 0], ["2026-09-02", 0, 1], ["2026-09-03", 0, 1]]);
  assert.equal(coachMonth({ team, month: "2026-10", coaches: [coach], players, data, today: "2026-09-03" }).completePct, null);
});

test("coaches without an age group are left out of coach performance", () => {
  assert.deepEqual(reportedCoaches([coach, { id: "c3", ageGroups: [] }, { id: "c4" }]).map((c) => c.id), [coach.id]);
});

test("training topics: one row per age group with a category bar; keepers on one line", () => {
  const plan = (mainPart, ageGroups, trainingType = "Player") => ({ mainPart, ageGroups, trainingType });
  const ages = (html) => [...html.matchAll(/class="emphasis">([^<]+)</g)].map((m) => m[1]);
  const html = trainingTopicsHtml([
    plan("Zonal defense", ["U13"]),
    plan("Zonal defense", ["U13", "U14"]),
    plan("Offensive transition", ["U13"]),
    plan("Dribbling & Driving", ["U9"]),
    plan("หัวข้อเก่า", ["U9"]),
    plan("", ["U9"], "Circuit training"),
    plan("Diving", ["U13"], "Goalkeeper"),
    plan("-", ["U13"], "Goalkeeper")
  ]);
  assert.deepEqual(ages(html), ["U9", "U13", "U14"]);
  assert.match(html, /Zonal defense 2 · Offensive transition 1<\/td><td>3</);
  assert.match(html, /flex:2 1 0;background:#378ADD" title="เกมรับ 67%"/);
  for (const label of ["เกมรับ", "เปลี่ยนจังหวะ", "เทคนิคพื้นฐาน", "ฟิสิคอล", "อื่น ๆ"]) assert.ok(html.includes(label), label);
  assert.ok(!html.includes("เกมรุก"), "legend lists only categories in use");
  assert.match(html, /ผู้รักษาประตู 2 แผน: Diving 1</);
  assert.deepEqual(ages(trainingTopicsHtml([plan("Pressing", ["U11", "U12"])], { ageGroup: "U12" })), ["U12"]);
  assert.match(trainingTopicsHtml([]), /ไม่มีข้อมูลหัวข้อการฝึกซ้อม/);
});

test("training topics: every outfield topic a coach can choose has a category", () => {
  const known = new Set(TOPIC_GROUPS.flatMap((g) => g.topics));
  for (const topic of Object.values(MAIN_PART_BY_BRACKET).flat()) assert.ok(known.has(topic), topic);
});

test("daily strips: shade by share on time, month totals out of everything due, week starts labelled", () => {
  const day = (date, onTime, late, none) => ({ date, onTime, late, none });
  const list = [day("2026-12-03", 4, 0, 0), day("2026-12-04", 0, 2, 2), day("2026-12-07", 2, 0, 2)];
  const html = trendStripsHtml({ plan: list, checkin: list, report: list });
  assert.equal((html.match(/<i /g) || []).length, 9);
  assert.match(html, /#085041[^>]*ตรงเวลา 4 จาก 4[\s\S]*#E1F5EE[^>]*ตรงเวลา 0 จาก 4[\s\S]*#5DCAA5/);
  assert.match(html, /<strong>50%<\/strong>สาย 17 · ไม่ส่ง 33/);
  assert.match(html, /ไม่เช็ค 33/);
  assert.match(html, /<span>3<\/span><span><\/span><span>7<\/span>/, "Thursday first, then the next Monday");
  assert.match(trendStripsHtml({ plan: [], checkin: [], report: [] }), /ยังไม่มีวันซ้อม/);
});

test("quota deductions: per age set, grouped into spans with the reason", () => {
  const data = {
    sessions: [{ team, id: "s", date: "2026-09-02", noTraining: true }],
    matchReports: [{ team, date: "2026-09-04", ageGroup: "U12" }],
    eventDocs: [{ team, events: [{ type: "exam", impact: "no-training", start: "2026-09-07", end: "2026-09-09", ageGroups: ["U12"] }] }]
  };
  const d = quotaDeductions({ team, month: "2026-09", coaches: [coach, { id: "c2", ageGroups: ["U14"] }, { id: "c3", ageGroups: [] }], data });
  assert.equal(d.calendarDays, 22);
  assert.deepEqual(d.groups.map((g) => [g.label, g.count]), [["U12", 4]]);
  assert.match(quotaDeductionsHtml(d), /U12<\/strong> หัก 4 วัน: แข่ง วันที่ 4 · สอบ วันที่ 7–9/);
  assert.match(quotaDeductionsHtml({ groups: [] }), /ไม่มีรุ่นที่ถูกหักวัน/);
});

test("top athletes: at least 75% of checked days, then average, then days attended, ties all shown", () => {
  const attendance = [
    mark("p1", 1, 3), mark("p1", 2, 3), mark("p1", 3, 3), mark("p1", 4, 3),
    mark("p2", 1, 4), mark("p2", 2, 4), mark("p2", 3, 0, "P"), mark("p2", 4, 0, "P"), // 50%: not eligible
    mark("p3", 1, 3), mark("p3", 2, 3), mark("p3", 3, 3), mark("p3", 4, 0, "I")
  ];
  const [u12, u14] = topAthletes({ players, attendance, month: "2026-09" });
  assert.deepEqual([u12.ageGroup, u12.checkedDays, u12.winners.map((w) => w.name)], ["U12", 4, ["หนึ่ง (เอ)"]], "same average, more days wins");
  assert.equal(u12.winners[0].avg, 3);
  assert.deepEqual([u14.checkedDays, u14.winners], [0, []]);
  const tied = topAthletes({ players, attendance: [...attendance, mark("p3", 4, 3)], month: "2026-09" });
  // บันทึกวันเดียวกันซ้ำ: ใช้อันล่าสุด
  assert.equal(tied[0].winners.length, 2);
  const html = topAthletesHtml([u12, u14]);
  assert.match(html, /หนึ่ง \(เอ\)[\s\S]*3\.0[\s\S]*4 \/ 4/);
  assert.match(html, /<\/table><\/div><p[^>]*>ยังไม่มีคะแนนเช็คชื่อ: U14<\/p>/);
  assert.equal((html.match(/<tr>/g) || []).length, 2, "header and one athlete: groups without a winner take no row");
  assert.match(topAthletesHtml([u14]), /ยังไม่มีคะแนนเช็คชื่อในเดือนนี้/);
});

test("meetings: recap status and answers per coach in scope, athlete talks by age, load failure says so", () => {
  const meetings = [
    { id: "m1", date: "2026-09-10", month: "2026-09", coachIds: ["c1", "c2"], coachNames: ["โค้ชเอ", "โค้ชบี"], attendance: {} },
    { id: "m2", date: "2026-09-17", month: "2026-09", kind: "talk", talk: { playerId: "p1", name: "น้องเอ", ageGroup: "U12", coachName: "โค้ชเอ" } },
    { id: "m3", date: "2026-09-24", month: "2026-09", kind: "talk", talk: { playerId: "p4", name: "น้องสี่", ageGroup: "U14", coachName: "โค้ชบี" } }
  ];
  const recaps = new Map([["m1_c1", { know: "<b>k</b>", use: "u", submittedOn: "2026-09-11" }]]);
  const all = meetingsHtml({ meetings, recaps, today: "2026-09-30", coachIds: new Set(["c1", "c2"]), ageGroup: "__ALL__" });
  assert.match(all, /ส่งงานแล้ว 1 จาก 2 คน/);
  assert.ok(all.includes("&lt;b&gt;k") && !all.includes("<b>k"));
  assert.equal((all.match(/report-recap-table/g) || []).length, 1, "one table for the month");
  assert.match(all, /report-names-row[\s\S]*ยังไม่ส่ง \((เลยกำหนด|ยังไม่ครบกำหนด)\): โค้ชบี/);
  assert.match(all, /น้องเอ[\s\S]*น้องสี่/);
  const u12 = meetingsHtml({ meetings, recaps, today: "2026-09-30", coachIds: new Set(["c1"]), ageGroup: "U12" });
  assert.ok(!u12.includes("โค้ชบี") && !u12.includes("น้องสี่"));
  assert.match(meetingsHtml({ meetings: [], recaps, today: "2026-09-30", coachIds: new Set(), ageGroup: "__ALL__" }), /ไม่มีการประชุมในเดือนนี้/);
  const noAccess = meetingsHtml({ meetings, recaps: null, today: "2026-09-30", coachIds: new Set(["c1"]), ageGroup: "__ALL__" });
  assert.match(noAccess, /ดูงานหลังประชุมของโค้ชไม่ได้[\s\S]*น้องเอ/);
  assert.ok(!noAccess.includes("ยังไม่ส่ง"), "no false 'not sent' names");
  assert.match(meetingsHtml({ meetings: null, recaps, today: "2026-09-30", coachIds: new Set(), ageGroup: "__ALL__" }), /โหลดข้อมูลการประชุมไม่ได้/);
});

test("next month events and the three summary lines", () => {
  const docs = [{ team, month: "2026-10", coachId: "c1", events: [{ type: "exam", title: "สอบ", impact: "no-training", start: "2026-10-01", end: "2026-10-02", ageGroups: ["U12"] }] }];
  const coaches = [coach, { id: "c2", name: "โค้ชบี", ageGroups: ["U14"] }];
  const next = nextMonthEvents({ team, month: "2026-10", docs, coaches, ageGroup: "__ALL__" });
  assert.deepEqual([next.stats.noTrainingDays, next.missing, next.missingNames], [2, 1, ["โค้ชบี"]]);
  assert.match(nextMonthHtml(next), /ยังไม่แจ้ง Event: โค้ชบี/);
  assert.equal(nextMonthEvents({ team, month: "2026-10", docs: null, coaches, ageGroup: "__ALL__" }), null);
  assert.match(nextMonthHtml(null), /ไม่สำเร็จ/);

  const lines = summaryLines({ completePct: 80, prevCompletePct: 72, planPct: 86, prevLabel: "ส.ค.", attention: [{ coach, flags: [{ text: "ไม่ส่งรายงาน 6" }] }], injuriesOpen: 2, next });
  assert.match(lines[0][1], /80% ของวันซ้อม \(ดีขึ้น 8 จาก ส\.ค\.\) · แผนการฝึกซ้อมตรงเวลา 86%/);
  assert.equal(lines[1][1], "โค้ชเอ ไม่ส่งรายงาน 6 · นักกีฬาบาดเจ็บยังไม่หาย 2 ราย");
  assert.equal(lines[2][1], "งดซ้อม 2 วัน · โค้ช 1 คนยังไม่แจ้ง Event");
  const empty = summaryLines({ completePct: null, prevCompletePct: null, planPct: null, prevLabel: "ส.ค.", attention: [], injuriesOpen: 0, next: null });
  assert.match(empty[1][1], /ไม่มีเรื่องค้าง/);
  assert.match(deltaHtml(91, 88, "ส.ค."), /report-delta-up[^>]*>▲ 3 จาก ส\.ค\./);
  assert.match(deltaHtml(70, 75, "ส.ค."), /report-delta-down[^>]*>▼ 5/);
  assert.match(deltaHtml(null, 75, "ส.ค."), /ไม่มีข้อมูลเดือนก่อน/);
  assert.ok(!deltaHtml(3, 1, "ส.ค.", { neutral: true }).includes("report-delta-up"));
});
