import { test } from "node:test";
import assert from "node:assert/strict";
import {
  CURRICULUM_WEEKS,
  CURRICULUM_PHASES,
  CURRICULUM_DAY_TYPES,
  PHASE_STATUSES,
  WEEKLY_TOPICS,
  bracketForAgeGroups,
  topicOfWeek,
  topicsFor,
  planCurriculumText,
  planPhysicalText
} from "../js/curriculum-data.js";

test("13 weekly topics for each of the four age brackets", () => {
  assert.deepEqual(Object.keys(WEEKLY_TOPICS), ["U6-8", "U9-12", "U13-14", "U15-18"]);
  for (const [bracket, topics] of Object.entries(WEEKLY_TOPICS)) {
    assert.equal(topics.length, CURRICULUM_WEEKS, bracket);
    assert.equal(topics[12], "Assessment & Review", bracket);
  }
  assert.equal(topicOfWeek("U6-8", 11), "Game festival");
  assert.equal(topicOfWeek("U9-12", 2), "Directional First Touch");
  assert.equal(topicOfWeek("U13-14", 4), "Playing between the lines");
  assert.equal(topicOfWeek("U15-18", 7), "Build-up (System v System)");
  assert.equal(topicOfWeek("U15-18", 14), null);
  assert.equal(topicOfWeek(null, 1), null);
});

test("day types, phases and statuses follow the curriculum", () => {
  assert.equal(CURRICULUM_DAY_TYPES.map((d) => d.code).join(""), "SEVAIRT");
  assert.deepEqual(CURRICULUM_PHASES.map((p) => p.name), ["Acquire", "Develop", "Apply", "Perform"]);
  assert.equal(PHASE_STATUSES.length, 2);
  assert.ok(PHASE_STATUSES.every((s) => /^(Learning|Competition) Phase/.test(s)));
});

test("bracketForAgeGroups: the youngest selected group decides", () => {
  assert.equal(bracketForAgeGroups(new Set(["U7"])), "U6-8");
  assert.equal(bracketForAgeGroups(new Set(["U8", "U10"])), "U6-8");
  assert.equal(bracketForAgeGroups(["U12"]), "U9-12");
  assert.equal(bracketForAgeGroups(["U14", "U15"]), "U13-14");
  assert.equal(bracketForAgeGroups(["U18"]), "U15-18");
  assert.equal(bracketForAgeGroups(new Set()), null);
});

test("topicsFor: no duplicates; goalkeeper topics appended", () => {
  const u68 = topicsFor("U6-8");
  assert.equal(new Set(u68).size, u68.length);
  assert.ok(!topicsFor("U9-12").includes("Diving"));
  assert.ok(topicsFor("U9-12", { goalkeeper: true }).includes("Diving"));
});

test("plan texts: curriculum plans show phase/week/day type, old plans keep what they saved", () => {
  const plan = { curriculumPhase: 2, curriculumWeek: 7, dayType: "V" };
  assert.equal(planCurriculumText(plan), "Phase 2 Develop · สัปดาห์ 7/13");
  assert.equal(planPhysicalText(plan), "V Speed");
  const old = { phase: "Rest", mainPart: "Dribbling & Driving", physicalFocus: ["Tension (strength)", "Agility"] };
  assert.equal(planCurriculumText(old), "");
  assert.equal(planPhysicalText(old), "Tension (strength), Agility");
  assert.equal(planPhysicalText({}), "-");
});
