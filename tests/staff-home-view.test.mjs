import { test } from "node:test";
import assert from "node:assert/strict";
import { announcementsStripHtml, staffTilesHtml } from "../js/staff-home.js";

const ann = (id, title, seconds) => ({ id, title, message: `ข้อความ ${id}`, createdBy: "แอดมิน", createdAt: { seconds } });

test("staffTilesHtml: players, coaches and injuries link to their pages; Meeting tile only with the meetings permission", () => {
  const base = { playerCount: 124, ageGroupCount: 9, coachCount: 14, injured: 6 };
  const without = staffTilesHtml(base);
  assert.match(without, /data-home-go="players"/);
  assert.match(without, /data-home-go="coaches"/);
  assert.match(without, /data-home-go="injury"/);
  assert.match(without, /นักกีฬา · 9 รุ่น/);
  assert.doesNotMatch(without, /data-home-go="meeting"/);
  assert.match(staffTilesHtml({ ...base, meeting: { waiting: 6, overdue: 1 } }), /data-home-go="meeting"[\s\S]*Meeting รอตรวจ · เลยกำหนด 1/);
});

test("staffTilesHtml: Meeting tile states (none this month / nothing waiting / waiting)", () => {
  assert.match(staffTilesHtml({ meeting: { none: true } }), /ยังไม่มีตารางเดือนนี้/);
  assert.match(staffTilesHtml({ meeting: { waiting: 0, overdue: 0 } }), /coach-stat-ok[\s\S]*Meeting รอตรวจ/);
  assert.match(staffTilesHtml({ meeting: { waiting: 2, overdue: 0 } }), /coach-stat-warn[\s\S]*Meeting รอตรวจ/);
  assert.match(staffTilesHtml({ meeting: { waiting: 2, overdue: 1 } }), /coach-stat-bad/);
  assert.doesNotMatch(staffTilesHtml({ injured: 0 }), /coach-stat-warn/);
});

test("announcementsStripHtml: empty list shows a plain note", () => {
  const html = announcementsStripHtml([]);
  assert.match(html, /ยังไม่มีประกาศจากผู้ดูแลระบบ/);
  assert.doesNotMatch(html, /data-staff-ann-toggle/);
});

test("announcementsStripHtml: unread count, latest unread preview, list collapsed until expanded", () => {
  const list = [ann("a", "เก่า", 100), ann("b", "ปิดรับ Event", 300), ann("c", "กลาง", 200)];
  const html = announcementsStripHtml(list, { seenMs: 150 * 1000 });
  assert.match(html, /ประกาศใหม่จากผู้ดูแลระบบ 2 รายการ/);
  assert.match(html, /exec-notes-unread/);
  assert.match(html, /exec-notes-preview">ปิดรับ Event/);
  assert.match(html, /data-staff-ann-list/);
  assert.match(html, /class="space-y-3 hidden" data-staff-ann-list/);
  assert.match(html, /ดูประกาศทั้งหมด \(3\)/);
  assert.match(html, /data-ann-latest="300000"/);
});

test("announcementsStripHtml: all read = no unread styling; expanded shows the list", () => {
  const list = [ann("a", "เก่า", 100)];
  const html = announcementsStripHtml(list, { seenMs: 500 * 1000, expanded: true });
  assert.match(html, /ไม่มีประกาศใหม่จากผู้ดูแลระบบ/);
  assert.doesNotMatch(html, /exec-notes-unread/);
  assert.doesNotMatch(html, /hidden" data-staff-ann-list/);
  assert.match(html, /ซ่อนประกาศ/);
});

test("announcementsStripHtml: titles are escaped", () => {
  const html = announcementsStripHtml([ann("a", "<b>x</b>", 100)]);
  assert.doesNotMatch(html, /<b>x<\/b>/);
});
