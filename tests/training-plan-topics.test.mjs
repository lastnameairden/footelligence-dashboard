import test from "node:test";
import assert from "node:assert/strict";
import { CIRCUIT_MAIN_PART, GOALKEEPER_MAIN_PARTS, MAIN_PART_BY_BRACKET, bracketForAgeGroups, mainPartChoices } from "../js/training-plan-topics.js";

const values = (c) => c.options.map((o) => o.value);

test("bracket ใช้รุ่นที่เด็กที่สุด", () => {
  assert.equal(bracketForAgeGroups([]), null);
  assert.equal(bracketForAgeGroups(["U15", "U12"]), "U9-12");
  assert.equal(bracketForAgeGroups(["U13", "U16"]), "U13-14");
  assert.equal(bracketForAgeGroups(new Set(["U18"])), "U15-18");
});

test("โค้ชทั่วไป: ต้องเลือกรุ่นก่อน / ประเภท Goalkeeper ต่อท้ายหัวข้อ GK", () => {
  assert.equal(mainPartChoices({ ageGroups: [], trainingType: "Player" }).disabled, true);
  assert.deepEqual(values(mainPartChoices({ ageGroups: ["U13"], trainingType: "Player" })), MAIN_PART_BY_BRACKET["U13-14"]);
  const gk = values(mainPartChoices({ ageGroups: ["U13"], trainingType: "Goalkeeper" }));
  assert.equal(gk.length, MAIN_PART_BY_BRACKET["U13-14"].length + GOALKEEPER_MAIN_PARTS.length);
});

test("โค้ช GK: เห็นเฉพาะหัวข้อ GK โดยไม่ต้องเลือกรุ่น", () => {
  const c = mainPartChoices({ ageGroups: [], trainingType: "Goalkeeper", gkCoach: true });
  assert.equal(c.disabled, false);
  assert.deepEqual(values(c), GOALKEEPER_MAIN_PARTS);
  assert.ok(!values(c).includes("Passing"));
});

test("หัวข้อ GK เดิม 10 ข้อยังอยู่ครบ และไม่มีชื่อซ้ำ", () => {
  for (const old of ["Handling & Catching", "Diving", "Shot Stopping", "Positioning", "Angle Play", "Footwork", "Agility & Coordination", "Mental Toughness", "Decision Making", "Distribution"]) {
    assert.ok(GOALKEEPER_MAIN_PARTS.includes(old), old);
  }
  assert.equal(new Set(GOALKEEPER_MAIN_PARTS).size, GOALKEEPER_MAIN_PARTS.length);
});

test("Circuit training มีตัวเลือกฟิสิคอล", () => {
  assert.ok(values(mainPartChoices({ ageGroups: ["U16"], trainingType: "Circuit training" })).includes(CIRCUIT_MAIN_PART));
  assert.ok(values(mainPartChoices({ ageGroups: [], trainingType: "Circuit training", gkCoach: true })).includes(CIRCUIT_MAIN_PART));
});

test("แก้แผนเก่า: หัวข้อเดิมไม่หาย", () => {
  const saved = { mainPart: "Passing", ageGroups: ["U11"] };
  const gk = mainPartChoices({ ageGroups: ["U11"], trainingType: "Goalkeeper", gkCoach: true, saved });
  assert.deepEqual(gk.options.at(-1), { value: "Passing", label: "Passing (เดิม)" });
  // เปลี่ยนช่วงอายุแล้ว (โค้ชทั่วไป) ไม่ยกหัวข้อของช่วงเดิมตามมา
  const other = mainPartChoices({ ageGroups: ["U16"], trainingType: "Player", saved });
  assert.ok(!values(other).includes("Passing"));
});

test("รุ่น U6-U8 ใช้หัวข้อของแผนกลาง", () => {
  assert.equal(bracketForAgeGroups(["U8", "U9"]), "U6-8");
  assert.deepEqual(values(mainPartChoices({ ageGroups: ["U7"], trainingType: "Player" })), MAIN_PART_BY_BRACKET["U6-8"]);
});
