import test from "node:test";
import assert from "node:assert/strict";
import { TALK_ROWS_SHOWN, talkAgeOptions, talkAssignment, talkHistory, talkLineHtml, talkPickerHtml, talkPlayerName, talkRanking } from "../js/meeting-talk.js";

const scores = (v) => ({ M: [v, v, v, v], A: [v, v, v, v], S: [v, v, v, v], C: [v, v, v, v] });
const players = [
  { id: "a", ageGroup: "U13", nickname: "เอ" },
  { id: "b", ageGroup: "U13", nickname: "น้องบี" },
  { id: "c", ageGroup: "U13", nickname: "", fullName: "เด็กชาย ซี" },
  { id: "d", ageGroup: "U15", nickname: "ดี" }
];
const ev = (playerId, period, v, seconds = 1) => ({ playerId, assessmentPeriod: period, scores: scores(v), updatedAt: { seconds } });

test("talk ranking uses the newest period that has complete evaluations, highest average first", () => {
  const evaluations = [
    ev("a", "ช่วงที่ 1", 3),
    ev("a", "ช่วงที่ 2", 7),
    ev("b", "ช่วงที่ 2", 9, 1),
    ev("b", "ช่วงที่ 2", 7, 5),
    { playerId: "c", assessmentPeriod: "ช่วงที่ 2", scores: { M: [9, 9, 9, 9] } },
    ev("d", "ช่วงที่ 3", 9)
  ];
  const r = talkRanking({ players, evaluations, labels: ["ช่วงที่ 3", "ช่วงที่ 2", "ช่วงที่ 1"], ageGroup: "U13" });
  assert.equal(r.label, "ช่วงที่ 2"); // ช่วงที่ 3 ยังไม่มีใครในรุ่นนี้
  assert.deepEqual(r.rows.map((x) => [x.playerId, x.average]), [["b", 7], ["a", 7]]); // คะแนนเท่ากันเรียงตามชื่อ
  assert.deepEqual(r.rows[0].grades, [7, 7, 7, 7]);
  assert.equal(r.evaluated, 2);
  assert.equal(r.total, 3);
  assert.equal(talkRanking({ players, evaluations: [], labels: ["ช่วงที่ 1"], ageGroup: "U13" }).label, null);
});

test("age choices come from the coaches in the meeting and names are friendly", () => {
  const coaches = [
    { id: "c1", name: "โค้ชเอ", ageGroups: ["U13"], coachPosition: "head_coach" },
    { id: "c2", name: "โค้ชบี", ageGroups: ["U13"], coachPosition: "assistant_coach" },
    { id: "c3", name: "โค้ชซี", ageGroups: ["U15", "U13"], coachPosition: "gk_coach" },
    { id: "c4", name: "โค้ชดี" }
  ];
  assert.deepEqual(talkAgeOptions(coaches), [{ ageGroup: "U13", headName: "โค้ชเอ" }, { ageGroup: "U15", headName: "" }]);
  // เฮดโค้ชคนเดียว (ไม่รวมผู้ช่วย) · นักกีฬา GK ได้โค้ชประตูแทน
  assert.deepEqual(talkAssignment(coaches, { ageGroup: "U13", position: "CB" }), { role: "head_coach", coachIds: ["c1"], coachName: "โค้ชเอ" });
  assert.deepEqual(talkAssignment(coaches, { ageGroup: "U13", position: "GK" }), { role: "gk_coach", coachIds: ["c3"], coachName: "โค้ชซี" });
  assert.deepEqual(talkAssignment(coaches, { ageGroup: "U15" }).coachIds, []);
  assert.match(talkLineHtml({ playerId: "p", name: "น้องเอ", ageGroup: "U13", role: "gk_coach", coachName: "โค้ชซี" }), /โค้ชประตู: โค้ชซี/);
  assert.deepEqual(players.slice(0, 3).map(talkPlayerName), ["น้องเอ", "น้องบี", "เด็กชาย ซี"]);
});

test("earlier picks are marked and the meeting being edited is ignored", () => {
  const meetings = [
    { id: "m1", kind: "talk", date: "2026-12-09", talk: { playerId: "a" } },
    { id: "m2", kind: "talk", date: "2027-01-13", talk: { playerId: "b" } },
    { id: "m3", kind: "talk", date: "2027-01-06", talk: { playerId: "c" } },
    { id: "m4", date: "2026-11-04", talk: { playerId: "d" } }
  ];
  const history = talkHistory(meetings, "2026-12-29", "m3");
  assert.deepEqual([...history], [["a", "คุยแล้ว ธ.ค."], ["b", "นัดไว้ 13 ม.ค."]]);
});

test("picker folds extra players, warns when the coach moved away and escapes names", () => {
  const rows = Array.from({ length: TALK_ROWS_SHOWN + 2 }, (_, i) => ({ playerId: `p${i}`, name: i === 0 ? "<b>" : `น้อง${i}`, average: 8 - i * 0.1, grades: [7, 7, 7, 7] }));
  const base = {
    meetingId: "m1",
    options: [{ ageGroup: "U13", headName: "โค้ชเอ" }],
    selected: "U13",
    ranking: { label: "ช่วงที่ 2", rows, evaluated: rows.length, total: 20 },
    history: new Map([["p1", "คุยแล้ว ธ.ค."]])
  };
  const html = talkPickerHtml({ ...base, talk: null });
  assert.match(html, /ดูอีก 2 คน/);
  assert.match(html, /คะแนนจากช่วง 2\/2569 · ประเมินครบ 7 จาก 20 คน/);
  assert.match(html, /คุยแล้ว ธ\.ค\./);
  assert.match(html, /&lt;b&gt;/);
  assert.doesNotMatch(html, /talk-clear/);

  const talk = { playerId: "p1", name: "น้อง1", ageGroup: "U13", coachIds: ["c9"], coachName: "โค้ชเก่า" };
  const expected = { role: "head_coach", coachIds: ["c1"], coachName: "โค้ชเอ" };
  const rename = { nickname: "หนึ่ง", editing: false };
  const picked = talkPickerHtml({ ...base, talk, expected, rename });
  assert.match(picked, /นัดนี้ควรเป็นเฮดโค้ช: โค้ชเอ/);
  assert.match(picked, /อัปเดตโค้ชของนัด/);
  assert.match(picked, /talk-clear/);
  assert.match(picked, /data-action="talk-rename"/);
  assert.match(talkPickerHtml({ ...base, talk, expected, rename: { ...rename, editing: true } }), /data-talk-nick value="หนึ่ง"/);
  assert.match(talkPickerHtml({ ...base, talk, expected: { ...expected, coachIds: [] } }), /ยังไม่มีเฮดโค้ชของรุ่น U13/);
  assert.doesNotMatch(talkPickerHtml({ ...base, talk: { ...talk, role: "head_coach", coachIds: ["c1"] }, expected }), /talk-warning/);
  assert.equal(talkLineHtml(null), "");
  assert.match(talkLineHtml(talk, { forCoach: true }), /โปรดนัดหมายนักกีฬาให้เข้าร่วม/);
});
