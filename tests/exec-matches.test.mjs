import { test } from "node:test";
import assert from "node:assert/strict";
import { matchDetailLines, matchReview, matchReviewHtml } from "../js/exec-matches.js";

const p = (id, name, extra = {}) => ({ id, name, ageGroup: "U15", goals: 0, assists: 0, yellowCards: 0, redCards: 0, rating: null, ...extra });
const matches = [
  { date: "2026-11-01", ageGroup: "U15", opponent: "B", result: "แพ้", scoreUs: 0, scoreThem: 2, players: [p("a", "ต้น", { rating: 3 }), p("b", "บอส", { rating: 5 })] },
  {
    date: "2026-12-18",
    ageGroup: "U15",
    opponent: "<A>",
    result: "ชนะ",
    scoreUs: 3,
    scoreThem: 1,
    competitionType: "ลีก",
    competition: "เยาวชน",
    formation: "4-3-3",
    notes: "คุมเกมได้ดี",
    videoUrl: "javascript:alert(1)",
    players: [p("a", "ต้น", { goals: 2, rating: 4 }), p("b", "บอส", { assists: 2, yellowCards: 1 }), p("c", "เอิร์ธ", { goals: 1 })]
  },
  { date: "2026-10-05", ageGroup: "U13", opponent: "C", result: "เสมอ" }
];

test("matchReview: totals, goals, form oldest to newest and player leaders", () => {
  const r = matchReview(matches);
  assert.deepEqual([r.total, r.win, r.draw, r.lose, r.goalsFor, r.goalsAgainst], [3, 1, 1, 1, 3, 3]);
  assert.deepEqual(r.form, ["เสมอ", "แพ้", "ชนะ"]);
  assert.deepEqual([r.topScorer.name, r.topScorer.value, r.topAssist.name, r.topAssist.value], ["ต้น", 2, "บอส", 2]);
  assert.deepEqual([r.topRating.name, r.topRating.value], ["ต้น", 3.5], "a player rated twice beats a single high rating");
  assert.equal(r.recent[0].date, "2026-12-18");
});

test("match details and html: only what was recorded, escaped, unsafe video link dropped", () => {
  assert.deepEqual(matchDetailLines(matches[1]), ["ลีก เยาวชน · แผน 4-3-3", "ประตู: ต้น 2, เอิร์ธ 1 · แอสซิสต์: บอส 2", "ใบเหลือง 1 · คะแนนสูงสุด: ต้น 4", "บันทึกโค้ช: คุมเกมได้ดี"]);
  assert.deepEqual(matchDetailLines(matches[2]), []);
  const html = matchReviewHtml(matchReview(matches));
  assert.ok(html.includes("&lt;A&gt;") && !html.includes("<A>"));
  assert.ok(!html.includes("javascript:"));
  assert.ok(html.includes("ไม่มีรายละเอียดเพิ่มเติม"));
  assert.equal(html.split("<details").length - 1, 3);
  assert.match(matchReviewHtml(matchReview([])), /ยังไม่มีผลการแข่งขัน/);
});
