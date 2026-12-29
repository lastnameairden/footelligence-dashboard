import test from "node:test";
import assert from "node:assert/strict";
import { googleCalendarUrl, recapProgress, recapStatus, recapTasksForCoach, teamRecapSummary, upcomingMeetingsForCoach } from "../js/coach-meetings.js";
import { meetingMessage } from "../js/meeting-message.js";

const meeting = (week, date, ids, extra = {}) => ({ id: `m${week}`, team: "THAWEE SC", month: "2027-01", week, date, startTime: "09:00", endTime: "09:25", coachIds: ids, coachNames: ids.map((x) => `โค้ช${x}`), attendance: {}, ...extra });
test("talk meetings need no recap and are listed beside the next coach meeting", () => {
  const talk = meeting(4, "2027-01-27", ["a"], { kind: "talk", talk: { playerId: "p", name: "น้องเจ", ageGroup: "U13" } });
  const list = [meeting(1, "2027-01-06", ["a", "b"]), talk];
  assert.equal(recapStatus(talk, "a", null, "2027-02-10").state, "none");
  assert.deepEqual(recapProgress(talk, ["a"], new Map(), "2027-02-10"), { sent: 0, need: 0 });
  assert.equal(teamRecapSummary([talk], new Map(), "2027-02-10").waiting, 0);
  assert.deepEqual(recapTasksForCoach(list, "a", new Map(), "2027-02-10").map((t) => t.meeting.id), ["m1"]);
  assert.deepEqual(upcomingMeetingsForCoach(list, "a", "2027-01-01").map((m) => m.id), ["m1", "m4"]);
  assert.deepEqual(upcomingMeetingsForCoach(list, "b", "2027-01-01").map((m) => m.id), ["m1"]);
  assert.match(decodeURIComponent(googleCalendarUrl(talk).replace(/\+/g, " ")), /คุยกับนักกีฬา THAWEE SC/);
});

test("the LINE message names the athlete for a talk week", () => {
  const list = [meeting(1, "2027-01-06", ["a"]), meeting(4, "2027-01-27", ["b"], { kind: "talk", talk: { playerId: "p", name: "น้องเจ", ageGroup: "U13" } })];
  const teams = ["THAWEE SC"];
  const all = meetingMessage({ month: "2027-01", meetings: list, teams });
  assert.match(all, /\(คุยกับนักกีฬา\)\n {3}👉 โค้ชb นัดหมาย น้องเจ \(U13\) ให้มาตามวันเวลานี้/);
  assert.match(all, /แจ้งผู้ปกครองเฉพาะเมื่อโรงเรียน/);
  // ไม่ใส่ชื่อโค้ชก็ยังบอกชื่อนักกีฬา · ยังไม่เลือกนักกีฬาก็ยังอยู่ในข้อความ
  assert.match(meetingMessage({ month: "2027-01", meetings: list, teams, includeNames: false }), /โค้ชประจำรุ่น นัดหมาย น้องเจ/);
  const waiting = meetingMessage({ month: "2027-01", meetings: [meeting(2, "2027-01-13", [], { kind: "talk" })], teams });
  assert.match(waiting, /พุธที่ 13 ม\.ค\. 2570\n• THAWEE SC .*\(คุยกับนักกีฬา\)\n {3}\(ยังไม่ได้เลือกนักกีฬา\)/);
  assert.doesNotMatch(waiting, /ผู้ปกครอง/);
  assert.match(all, /มีเพียงเฮดโค้ช \(นักกีฬาตำแหน่งประตูเป็นโค้ชประตู\) นักกีฬา และทีมหลังบ้าน/);
  const gk = meetingMessage({ month: "2027-01", meetings: [meeting(4, "2027-01-27", ["g"], { kind: "talk", talk: { playerId: "p", name: "น้องโอ", ageGroup: "U13", role: "gk_coach" } })], teams, includeNames: false });
  assert.match(gk, /โค้ชประตู นัดหมาย น้องโอ/);
  assert.match(gk, /📌 โค้ชประตู: /);
  const week = meetingMessage({ type: "week", week: 4, month: "2027-01", meetings: list, teams });
  assert.match(week, /เตือนนัดคุยกับนักกีฬา/);
  assert.doesNotMatch(week, /ส่งงานในเว็บ/);
  const talkMonth = meetingMessage({ month: "2027-01", meetings: [list[1]], teams });
  assert.match(talkMonth, /ตารางนัดคุยกับนักกีฬา/);
  assert.match(talkMonth, /เดือนนี้ไม่มีประชุมโค้ช/);
  assert.doesNotMatch(talkMonth, /เดือนละ 1 ครั้ง/);
});
