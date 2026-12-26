// หัวข้อหลักการฝึก (Main part) ของแผนการฝึกซ้อม — ตรรกะล้วนๆ เทสต์ใน Node ได้
// ค่าที่บันทึกคือข้อความหัวข้อ (ฟิลด์ trainingPlans.mainPart) ห้ามเปลี่ยนชื่อหัวข้อเดิม ไม่งั้นข้อมูลเก่าจะไม่ตรงกับตัวเลือก
//
// แยกตามช่วงอายุจริงเหมือนใน Airtable — U6-8 ใช้หัวข้อตามแผนกลาง (คลังแผนกลาง)
export const MAIN_PART_BY_BRACKET = {
  "U6-8": [
    "First touch & Control",
    "Dribbling",
    "Driving",
    "Finishing"
  ],
  "U9-12": [
    "Passing",
    "Directional first touch",
    "Support",
    "Dribbling & Driving",
    "Pressing",
    "Covering & Marking",
    "Positioning (Width&Depth)",
    "Switching play",
    "Finishing"
  ],
  "U13-14": [
    "Structure & Switching play",
    "Build up vs Mid block",
    "Build up vs High pressing",
    "Playing between the line",
    "Zonal defense",
    "Pressing (Trap & Trigger)",
    "Forcing wide & Box defending",
    "Offensive transition",
    "Defensive transition",
    "Attacking movement & Final third"
  ],
  "U15-18": [
    "Structure & Switching play",
    "Pressing (Trap & Trigger & Intensity)",
    "Build up (Playing through high press)",
    "Mid block compactness & Shifting",
    "Defensive transition",
    "Offensive transition",
    "Adapting Build-up to Opponent's Shape",
    "Verticality & Direct Penetration",
    "Low block & Box defending",
    "Line breaking & Third man run",
    "Attacking in movement & Final third"
  ]
};

// หัวข้อหลักเฉพาะผู้รักษาประตู — เหมือนกันทุกรุ่นอายุ (10 ข้อแรกคือชุดเดิม 7 ข้อหลังเพิ่มให้ครบ)
export const GOALKEEPER_MAIN_PARTS = [
  "Handling & Catching",
  "Diving",
  "Shot Stopping",
  "Positioning",
  "Angle Play",
  "Footwork",
  "Agility & Coordination",
  "Mental Toughness",
  "Decision Making",
  "Distribution",
  "Crosses & High Balls",
  "1v1 Situations",
  "Sweeper Keeper",
  "Build-up from the Back",
  "Set Piece Defending",
  "Penalty Saving",
  "Communication & Organisation"
];

export const CIRCUIT_MAIN_PART = "Circuit training (ฟิสิคอล)";

// Phase และจุดเน้นฟิสิคอล — ฟอร์มส่งแผนของโค้ชและคลังแผนกลางใช้ชุดเดียวกัน ข้อมูลจึงเชื่อมกันได้
export const PLAN_PHASE_OPTIONS = ["Learning Phase (ช่วงเรียนรู้)", "Competition Phase (ช่วงแข่งขัน)", "Rest"];
export const PLAN_PHYSICAL_OPTIONS = [
  "Strength Endurance", "Explosive Strength", "Maximal Strength", "Core Strength",
  "Aerobic Capacity", "Aerobic Power", "Anaerobic Lactic", "Anaerobic Alactic",
  "Reaction", "Acceleration", "Maximal Speed", "Speed Endurance", "Acyclic Speed",
  "Flexibility & Mobility", "Coordination & Balance", "Agility", "Basic motor skill",
  "Perception & Awareness", "Rondo / IDP", "Active recovery", "Tension (strength)",
  "Duration (speed endurance)", "Velocity (max speed)", "Complexity", "Activation",
  "Match prepare", "Coordination & ball mastery", "Agility & Dribbling",
  "Speed & reaction", "Balance & basic skills", "Scrimmage / Game day"
];

// รุ่นอายุที่เลือกอาจคาบเกี่ยวหลายช่วง — ใช้ช่วงของรุ่นที่เด็กที่สุดที่เลือกไว้
export function bracketForAgeGroups(ageGroups) {
  const nums = [...(ageGroups || [])].map((g) => Number(String(g).replace("U", ""))).filter((n) => Number.isFinite(n));
  if (nums.length === 0) return null;
  const youngest = Math.min(...nums);
  if (youngest <= 8) return "U6-8";
  if (youngest <= 12) return "U9-12";
  if (youngest <= 14) return "U13-14";
  return "U15-18";
}

// ตัวเลือกของช่องหัวข้อหลัก
//   gkCoach = โค้ชผู้รักษาประตู: เห็นเฉพาะหัวข้อ GK และไม่ต้องเลือกรุ่นอายุก่อน
//   saved   = หัวข้อที่บันทึกไว้ในแผนที่กำลังแก้ ({ mainPart, ageGroups }) — ถ้าไม่อยู่ในชุดปัจจุบันยังคงให้เลือกได้ (กันข้อมูลเดิมถูกล้าง)
// คืน { disabled, placeholder, options: [{ value, label }] }
export function mainPartChoices({ ageGroups, trainingType, gkCoach = false, saved = null }) {
  const bracket = bracketForAgeGroups(ageGroups);
  if (!gkCoach && !bracket) return { disabled: true, placeholder: "-- เลือกรุ่นอายุก่อน --", options: [] };
  let values;
  if (gkCoach) values = [...GOALKEEPER_MAIN_PARTS];
  else if (trainingType === "Goalkeeper") values = [...MAIN_PART_BY_BRACKET[bracket], ...GOALKEEPER_MAIN_PARTS];
  else values = [...MAIN_PART_BY_BRACKET[bracket]];
  if (trainingType === "Circuit training") values.push(CIRCUIT_MAIN_PART);
  const options = values.map((value) => ({ value, label: value }));
  const old = saved?.mainPart;
  if (old && !values.includes(old) && (gkCoach || bracketForAgeGroups(saved.ageGroups) === bracket)) options.push({ value: old, label: `${old} (เดิม)` });
  return { disabled: false, placeholder: `-- เลือกหัวข้อหลัก (${gkCoach ? "ผู้รักษาประตู" : bracket}) --`, options };
}
