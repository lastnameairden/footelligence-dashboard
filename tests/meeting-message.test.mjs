import { test } from "node:test";
import assert from "node:assert/strict";
import { meetingMessage, messageWeeks } from "../js/meeting-message.js";

const m = (team, week, date, names, extra = {}) => ({ team, week, date, startTime: "09:00", endTime: "09:25", coachIds: names.map((_, i) => `c${i}`), coachNames: names, meetLink: "https://meet.google.com/abc-defg-hij", ...extra });
const meetings = [
  m("THAWEE SC", 2, "2026-12-10", ["โค้ชเอ", "โค้ชบี"]),
  m("KHAMPHEE FOOTBALL", 2, "2026-12-10", ["โค้ชซี"]),
  m("THAWEE SC", 3, "2026-12-16", ["โค้ชดี"]),
  m("KHAMPHEE FOOTBALL", 3, "2026-12-16", [])
];
const all = ["THAWEE SC", "THAMMASATHIT", "KHAMPHEE FOOTBALL"];

test("meetingMessage (month): Buddhist year, numbered meetings, names, deadline and the confirm-reply closing — no links by default", () => {
  const text = meetingMessage({ month: "2026-12", meetings, teams: all });
  assert.match(text, /ตารางประชุมโค้ช เดือนธันวาคม 2569/);
  assert.match(text, /ครั้งที่ 1 · พฤหัสบดีที่ 10 ธ\.ค\. 2569/);
  assert.match(text, /ครั้งที่ 2 · พุธที่ 16 ธ\.ค\. 2569/);
  assert.match(text, /• THAWEE SC เวลา 09:00–09:25 น\.\n {3}โค้ชเอ, โค้ชบี/);
  assert.match(text, /ส่งงานในเว็บภายในอังคารที่ 29 ธ\.ค\. 2569/);
  assert.match(text, /ไม่สะดวก.*แจ้ง/);
  assert.match(text, /ตอบกลับข้อความนี้เพื่อยืนยัน/);
  assert.doesNotMatch(text, /https?:/);
  // ทีมที่ไม่มีโค้ชในสัปดาห์นั้นไม่อยู่ในข้อความของสัปดาห์นั้น
  assert.equal(text.split("ครั้งที่ 2")[1].includes("KHAMPHEE"), false);
});

test("meetingMessage: one school, weekly reminder, optional Meet link and names", () => {
  const text = meetingMessage({ type: "week", week: 2, month: "2026-12", meetings, teams: ["KHAMPHEE FOOTBALL"], includeNames: false, includeLink: true });
  assert.match(text, /^⏰ เตือนประชุมโค้ช · KHAMPHEE FOOTBALL/);
  assert.match(text, /Meet: https:\/\/meet\.google\.com\/abc-defg-hij/);
  assert.doesNotMatch(text, /โค้ชซี|THAWEE|ครั้งที่/);
});

test("meetingMessage: differing dates are written per school; nothing to announce → empty", () => {
  const mixed = [m("THAWEE SC", 1, "2026-12-02", ["a"]), m("KHAMPHEE FOOTBALL", 1, "2026-12-03", ["b"])];
  const text = meetingMessage({ month: "2026-12", meetings: mixed, teams: all });
  assert.match(text, /📅 ครั้งที่ 1\n• THAWEE SC พุธที่ 2 ธ\.ค\. 2569 เวลา/);
  assert.match(text, /• KHAMPHEE FOOTBALL พฤหัสบดีที่ 3 ธ\.ค\. 2569/);
  assert.equal(meetingMessage({ month: "2026-12", meetings, teams: ["THAMMASATHIT"] }), "");
  assert.deepEqual(messageWeeks(meetings, ["KHAMPHEE FOOTBALL"]), [2]);
});
