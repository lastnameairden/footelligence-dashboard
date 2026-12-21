import { test } from "node:test";
import assert from "node:assert/strict";
import { coachHeroHtml, coachMonth, coachMonthHtml, coachStepsHtml, todaySteps } from "../js/coach-home.js";

const roster = [{ id: "a" }, { id: "b" }];
const scores = { technique: 3, tactic: 3, physical: 3, mental: 3 };
const states = (steps) => steps.map((s) => `${s.key}:${s.state}`);

test("todaySteps: training day with nothing done → three to-dos; rest day drops the plan", () => {
  assert.deepEqual(states(todaySteps({ trainsToday: true, roster })), ["checkin:todo", "plan:todo", "report:todo"]);
  assert.deepEqual(states(todaySteps({ roster })), ["checkin:todo", "report:todo"]);
});

test("todaySteps: check-in counts only this coach's players, not the team's session", () => {
  const session = { noTraining: false };
  const [none] = todaySteps({ session, roster, attendance: new Map([["other", { status: "A" }]]) });
  assert.deepEqual([none.state, none.detail], ["todo", "ยังไม่ได้เช็คชื่อ"]);
  const [half] = todaySteps({ session, roster, attendance: new Map([["a", { status: "A" }]]) });
  assert.deepEqual([half.state, half.detail], ["todo", "เช็คแล้ว 1 จาก 2 คน"]);
  const [all] = todaySteps({ session, roster, attendance: new Map([["a", { status: "A", scores }], ["b", { status: "I" }]]) });
  assert.equal(all.state, "done");
  assert.match(all.detail, /^มา \d จาก 2 คน/);
});

test("todaySteps: a no-training day needs no plan and no report", () => {
  assert.deepEqual(states(todaySteps({ trainsToday: true, session: { noTraining: true }, roster })), ["checkin:done"]);
});

test("coachMonth: own counts, injuries of own players, newest match; failed sources stay null", () => {
  const month = coachMonth({
    plans: [{ date: "2026-12-01" }, { date: "2026-12-02" }],
    reports: [{}, { autoFromNoTraining: true }],
    injuries: [{ playerId: "a", status: "กำลังพักฟื้น" }, { playerId: "a", status: "หายแล้ว" }, { playerId: "zz", status: "กำลังพักฟื้น" }],
    roster,
    matches: [{ date: "2026-12-01", opponent: "X", result: "แพ้" }, { date: "2026-12-10", opponent: "Y", result: "ชนะ", scoreUs: 2, scoreThem: 0 }]
  });
  assert.deepEqual([month.plans.total, month.reports, month.injured, month.lastMatch.opponent], [2, 1, 1, "Y"]);
  assert.match(coachMonthHtml(month), />2–0<\/span><span class="coach-stat-label">นัดล่าสุด · ชนะ · พบ Y</);
  const failed = coachMonth({ roster });
  assert.deepEqual([failed.plans, failed.reports, failed.injured], [null, null, null]);
  assert.doesNotMatch(coachMonthHtml(failed), /ยังไม่มีผลแข่ง/);
});

test("coach home html: progress, buttons only on to-dos, names escaped", () => {
  const steps = todaySteps({ trainsToday: true, roster, hasMyPlan: true });
  const hero = coachHeroHtml({ name: "<b>x</b>", team: "T", ageGroups: ["U13"], today: "2026-12-21", steps });
  assert.match(hero, /งานวันนี้เสร็จ 1 จาก 3/);
  assert.match(hero, /stroke-dashoffset="117\.29"/);
  assert.match(hero, /รุ่น U13/);
  assert.doesNotMatch(hero, /<b>/);
  const html = coachStepsHtml(steps);
  assert.equal((html.match(/data-todo-go/g) || []).length, 2);
  assert.equal((html.match(/class="coach-step-go"/g) || []).length, 1, "only the next step gets the button");
  assert.match(html, /coach-step-next" data-todo-go="checkin"/);
  assert.match(coachStepsHtml(null), /ไม่สำเร็จ/);
});
