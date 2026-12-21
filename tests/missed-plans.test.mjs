import test from "node:test";
import assert from "node:assert/strict";
import { missedPlanStreaks, missedStreak, missedStreakDetail, teamAgeGroups, trainingDates } from "../js/missed-plans.js";
import { buildAdminNotifications } from "../js/admin-notifications.js";

// 2026-12-14 = จันทร์
const T = "THAWEE SC";
const WEEK = [1, 2, 3, 4, 5];
const range = { from: "2026-12-14", to: "2026-12-20", weekdays: WEEK };
const ev = (events) => [{ team: T, events }];

test("วันซ้อมประจำทีม ตัดเสาร์อาทิตย์", () => {
  assert.deepEqual(trainingDates(T, range), ["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"]);
});

test("ตัดวันไม่มีซ้อม · Match Day/งดซ้อม ตัดเมื่อครบทุกรุ่นของทีมเท่านั้น", () => {
  const ageGroups = ["U13", "U15"];
  const days = trainingDates(T, {
    ...range,
    ageGroups,
    sessions: [{ team: T, date: "2026-12-14", noTraining: true }, { team: T, date: "2026-12-15", matchDayAgeGroups: ["U13"] }],
    matchReports: [{ team: T, date: "2026-12-16", matchDay: true, ageGroup: "U13" }, { team: T, date: "2026-12-16", matchDay: true, ageGroup: "U15" }],
    eventDocs: [
      ...ev([{ type: "public-holiday", impact: "no-training", ageGroups: ["U13"], start: "2026-12-17", end: "2026-12-18" }]),
      ...ev([{ type: "public-holiday", impact: "no-training", ageGroups: ["U15"], start: "2026-12-18", end: "2026-12-18" }])
    ]
  });
  assert.deepEqual(days, ["2026-12-15", "2026-12-17"]); // 15 = U15 ยังซ้อม, 17 = U15 ยังซ้อม
});

test("เปลี่ยนวันซ้อม: ย้ายจากวันเดิมไปวันใหม่ · ข้อมูลทีมอื่นไม่เกี่ยว", () => {
  const days = trainingDates(T, {
    ...range,
    ageGroups: ["U13"],
    eventDocs: ev([{ type: "change-day", ageGroups: ["U13"], oldDate: "2026-12-15", newDate: "2026-12-19" }]),
    sessions: [{ team: "THAMMASATHIT", date: "2026-12-14", noTraining: true }]
  });
  assert.deepEqual(days, ["2026-12-14", "2026-12-16", "2026-12-17", "2026-12-18", "2026-12-19"]);
});

test("นับติดต่อกันจากแผนล่าสุด · วันนี้นับหลัง 14:00 · เกิน 3 จึงเตือน", () => {
  const base = { today: "2026-12-18", deadlineHour: 14, from: "2026-10-20", weekdaysByTeam: { [T]: WEEK }, plans: [{ team: T, date: "2026-12-14" }] };
  assert.deepEqual(missedPlanStreaks({ ...base, currentHour: 9 }), []); // ขาด 15-17 = 3 วัน ยังไม่เกิน
  const [s] = missedPlanStreaks({ ...base, currentHour: 15 });
  assert.equal(s.lastDate, "2026-12-14");
  assert.deepEqual(s.missedDates, ["2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"]);
  assert.match(missedStreakDetail(s), /ส่งล่าสุด: แผนวันที่ 14 ธ\.ค\. · ขาด 4 วันซ้อม/);
});

test("ไม่เคยส่งในช่วงที่ตรวจ = นับทั้งช่วง · แผนอนาคตไม่นับว่าส่งแล้ว", () => {
  const s = missedStreak(T, { today: "2026-12-18", currentHour: 15, deadlineHour: 14, from: "2026-12-01", weekdays: WEEK, plans: [{ team: T, date: "2026-12-25" }] });
  assert.equal(s.lastDate, null);
  assert.equal(s.missedDates.length, 14);
  assert.match(missedStreakDetail(s), /ไม่พบแผนใน 60 วัน/);
});

test("รุ่นอายุของทีมมาจากโค้ชที่อนุมัติแล้ว", () => {
  const coaches = [
    { team: T, role: "coach", status: "approved", ageGroups: ["U13"] },
    { team: T, role: "coach", status: "approved", ageGroups: ["U13", "U15"] },
    { team: T, role: "coach", status: "pending", ageGroups: ["U9"] }
  ];
  assert.deepEqual(teamAgeGroups(coaches, T), ["U13", "U15"]);
});

test("การแจ้งเตือน: ด่วน บอกทีม และลิงก์ตามบทบาทผู้รับ", () => {
  const streak = { team: T, lastDate: "2026-12-14", missedDates: ["2026-12-15", "2026-12-16", "2026-12-17", "2026-12-18"] };
  const [admin] = buildAdminNotifications({ missedPlanStreaks: [streak] });
  assert.equal(admin.level, "urgent");
  assert.equal(admin.count, 4);
  assert.match(admin.title, /THAWEE SC: ไม่ส่งแผนการฝึกซ้อมเกิน 3 วันซ้อม/);
  assert.match(admin.link, /as=admin&screen=plan-data/);
  const [staff] = buildAdminNotifications({ missedPlanStreaks: [streak], as: "staff" });
  assert.match(staff.link, /as=staff&screen=plan-data/);
});
