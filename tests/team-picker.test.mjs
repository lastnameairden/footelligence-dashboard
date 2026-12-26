import { test } from "node:test";
import assert from "node:assert/strict";
import { logoShiftStyle, pickerGreeting, pickerStatsHtml, pickerSummary, teamChipsHtml, teamPickerStats } from "../js/team-picker.js";

const today = "2026-12-22";
const base = {
  today,
  trainsToday: true,
  players: [{ id: "p1", ageGroup: "U13" }],
  coaches: [{ id: "c1", name: "โค้ชเอ", ageGroups: ["U13"] }],
  sessions: [{ id: "s1", date: today }],
  attendance: [{ sessionId: "s1", playerId: "p1", status: "A" }],
  plans: [{ ageGroups: ["U13"] }],
  reports: [],
  injuries: [{ ageGroup: "U13", status: "บาดเจ็บขณะฝึกซ้อม" }, { ageGroup: "U13", status: "หายแล้ว" }]
};

test("teamPickerStats: counts done check-in/plan/report and active injuries", () => {
  const s = teamPickerStats({ ...base, pendingApprovals: 2 });
  assert.deepEqual(s, { kind: "training", done: 2, total: 3, percent: 67, injured: 1, severe: 0, pending: 2 });
});

test("teamPickerStats: a rest day has no work due", () => {
  const s = teamPickerStats({ ...base, trainsToday: false, sessions: [], attendance: [], plans: [] });
  assert.equal(s.kind, "rest");
  assert.equal(s.total, 0);
  assert.equal(s.percent, null);
});

test("pickerSummary: complete vs behind teams, skips teams that failed to load", () => {
  const done = { kind: "training", done: 3, total: 3, percent: 100, injured: 0, severe: 0, pending: 0 };
  const behind = { kind: "training", done: 1, total: 3, percent: 33, injured: 4, severe: 2, pending: 0 };
  const rest = { kind: "rest", done: 0, total: 0, percent: null, injured: 2, severe: 1, pending: 0 };
  assert.deepEqual(pickerSummary([done, behind, rest, null], 5), { trainingTeams: 2, complete: 1, behind: 1, injured: 6, severe: 3, pending: 5 });
});

test("pickerStatsHtml: shows approvals only for the main admin, explains days with no work due", () => {
  const withWork = pickerStatsHtml({ trainingTeams: 2, complete: 1, behind: 1, injured: 6, pending: 1 }, { showPending: true });
  assert.match(withWork, /<b>1<\/b> ทีมงานวันนี้ครบ/);
  assert.match(withWork, /<b>1<\/b> ทีมยังค้างงาน/);
  assert.match(withWork, /<b>6<\/b> นักกีฬาบาดเจ็บ/);
  assert.match(withWork, /คำขอรออนุมัติ/);
  const staff = pickerStatsHtml({ trainingTeams: 0, complete: 0, behind: 0, injured: 0, pending: 3 });
  assert.match(staff, /วันนี้ไม่มีทีมที่ต้องส่งงานซ้อม/);
  assert.doesNotMatch(staff, /คำขอรออนุมัติ/);
});

test("teamChipsHtml: progress chip + bar on training days, day label otherwise, nothing without stats", () => {
  const s = { kind: "training", done: 2, total: 3, percent: 67, injured: 1, pending: 1 };
  const admin = teamChipsHtml(s, { showPending: true });
  assert.match(admin, /งานวันนี้ครบ 67%/);
  assert.match(admin, /team-chip-alert">บาดเจ็บ 1</);
  assert.match(admin, /รออนุมัติ 1/);
  assert.match(admin, /width:67%/);
  assert.doesNotMatch(teamChipsHtml(s), /รออนุมัติ/);
  const rest = teamChipsHtml({ kind: "rest", done: 0, total: 0, percent: null, injured: 0, pending: 0 });
  assert.match(rest, /ไม่ใช่วันซ้อมของทีม/);
  assert.match(rest, /ไม่มีบาดเจ็บ/);
  assert.doesNotMatch(rest, /team-pick-bar/);
  assert.equal(teamChipsHtml(null), "");
});

test("pickerGreeting: name and long Thai date", () => {
  assert.match(pickerGreeting("ผู้ดูแลระบบ", today), /^สวัสดี ผู้ดูแลระบบ · .*22 ธันวาคม 2569$/);
});

test("logoShiftStyle: shifts known team logos to the circle centre, unknown team gets none", () => {
  assert.match(logoShiftStyle("THAWEE SC"), /--logo-dy:5\.5%/);
  assert.match(logoShiftStyle("THAMMASATHIT"), /--logo-dy:-4\.9%/);
  assert.equal(logoShiftStyle("ทีมใหม่"), "");
});

test("หน้าเลือกทีม: บอกจำนวนบาดเจ็บรุนแรงเฉพาะเมื่อมี (นับเฉพาะรายที่ยังไม่หาย)", () => {
  const injuries = [{ severity: "รุนแรง" }, { severity: "รุนแรง", status: "หายแล้ว" }, { severity: "เล็กน้อย" }];
  const s = teamPickerStats({ ...base, injuries });
  assert.equal(s.injured, 2);
  assert.equal(s.severe, 1);
  assert.match(teamChipsHtml(s), /บาดเจ็บ 2 · รุนแรง 1</);
  assert.match(pickerStatsHtml(pickerSummary([s])), /นักกีฬาบาดเจ็บ \(รุนแรง 1\)/);
  assert.doesNotMatch(teamChipsHtml({ ...s, severe: 0 }), /รุนแรง/);
});
