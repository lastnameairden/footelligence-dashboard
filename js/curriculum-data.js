// หลักสูตรกลาง Footelligence ฉบับ 1.0 — หัวข้อรายสัปดาห์ ประเภทวัน และ Phase อยู่ที่นี่ที่เดียว ทุกหน้าดึงจากไฟล์นี้ (ไม่พึ่ง DOM/Firebase)
// แผนที่บันทึกไว้ก่อนหน้านี้ใช้ชื่อหัวข้อ/Physical ชุดเก่า — ห้ามแก้ทับ ต้องแสดงตามที่บันทึกไว้

export const CURRICULUM_WEEKS = 13;

export const CURRICULUM_PHASES = [
  { n: 1, name: "Acquire" },
  { n: 2, name: "Develop" },
  { n: 3, name: "Apply" },
  { n: 4, name: "Perform" }
];

export const CURRICULUM_DAY_TYPES = [
  { code: "S", name: "Strength" },
  { code: "E", name: "Endurance" },
  { code: "V", name: "Speed" },
  { code: "A", name: "Activation" },
  { code: "I", name: "IDP" },
  { code: "R", name: "Recovery" },
  { code: "T", name: "Testing" }
];

// สถานะช่วง (ค่าที่เก็บในฟิลด์ phase เดิมของแผน จึงต้องสะกดเหมือนเดิม) — "Rest" ของแผนเก่ายังแสดง/คงไว้ได้ แต่ไม่ให้เลือกใหม่ (ใช้ประเภทวัน R)
export const COMPETITION_STATUS = "Competition Phase (ช่วงแข่งขัน)";
export const PHASE_STATUSES = ["Learning Phase (ช่วงเรียนรู้)", COMPETITION_STATUS];

// หัวข้อรายสัปดาห์ 1-13 ของแต่ละช่วงอายุ (ใช้ซ้ำทุก Phase)
export const WEEKLY_TOPICS = {
  "U6-8": [
    "First Touch & Ball control", "First Touch & Ball control", "Dribbling", "Dribbling", "Driving", "Driving",
    "Finishing (Technique)", "Finishing (Technique)", "Passing", "Pressing / 1v1 Defending", "Game festival", "Game festival", "Assessment & Review"
  ],
  "U9-12": [
    "Passing", "Directional First Touch", "Support (Progress)", "Support (Emergency)", "Driving", "Dribbling",
    "Pressing & Covering", "Marking", "Positioning (Width & Depth)", "Unmarking", "Finishing (Crossing)", "Finishing (Cut back)", "Assessment & Review"
  ],
  "U13-14": [
    "Structure & Switching Play", "Build-up vs Mid-block", "Build-up vs High press", "Playing between the lines", "Zonal defense (Compactness)",
    "Zonal defense (Shifting)", "Pressing (Trap & Trigger)", "Forcing wide & Box Defense", "AT Transition (Counter-attack)",
    "DF Transition (Counter-press vs Retreat)", "Attack in final third (Combination)", "Attack in final third (Crossing)", "Assessment & Review"
  ],
  "U15-18": [
    "Structure (Switching Play / Rotation)", "Mid-Block Compactness & Shifting", "Pressing (Trap / Trigger / Intensity)", "Build-up vs High press",
    "DF Transition (Counter-press vs Retreat)", "AT Transition (Open vs Closed)", "Build-up (System v System)", "Verticality & Direct penetration",
    "Low block & Box defense", "Structure (Line-breaking & Third-man run)", "Attack in final third (Combination)", "Attack in final third (Crossing)",
    "Assessment & Review"
  ]
};

// หัวข้อเฉพาะผู้รักษาประตู (ตารางหลักสูตรไม่มี) — เหมือนกันทุกรุ่น ต่อท้ายเมื่อเลือกประเภทการฝึก Goalkeeper
export const GOALKEEPER_TOPICS = [
  "Handling & Catching", "Diving", "Shot Stopping", "Positioning", "Angle Play", "Footwork", "Agility & Coordination", "Mental Toughness",
  "Decision Making", "Distribution"
];

// ช่วงอายุของหลักสูตร — เลือกหลายรุ่น = ยึดรุ่นที่เด็กที่สุด (ไม่เลือกเลย = null)
export function bracketForAgeGroups(ageGroups) {
  const nums = [...ageGroups].map((g) => Number(String(g).replace(/\D/g, ""))).filter(Boolean);
  if (nums.length === 0) return null;
  const youngest = Math.min(...nums);
  if (youngest <= 8) return "U6-8";
  if (youngest <= 12) return "U9-12";
  if (youngest <= 14) return "U13-14";
  return "U15-18";
}

export const topicOfWeek = (bracket, week) => WEEKLY_TOPICS[bracket]?.[week - 1] ?? null;

// ตัวเลือกหัวข้อของช่วงอายุ (ไม่ซ้ำ ตามลำดับสัปดาห์)
export function topicsFor(bracket, { goalkeeper = false } = {}) {
  const topics = [...new Set(WEEKLY_TOPICS[bracket] || [])];
  return goalkeeper ? [...topics, ...GOALKEEPER_TOPICS] : topics;
}

export const phaseName = (n) => {
  const phase = CURRICULUM_PHASES.find((p) => p.n === n);
  return phase ? `${phase.n} ${phase.name}` : "";
};

export const dayTypeLabel = (code) => {
  const type = CURRICULUM_DAY_TYPES.find((d) => d.code === code);
  return type ? `${type.code} ${type.name}` : "";
};

// "Phase 1 Acquire · สัปดาห์ 7/13" ของแผนที่กรอกตามหลักสูตร (แผนเก่า = "")
export function planCurriculumText(plan) {
  return [plan.curriculumPhase ? `Phase ${phaseName(plan.curriculumPhase)}` : "", plan.curriculumWeek ? `สัปดาห์ ${plan.curriculumWeek}/${CURRICULUM_WEEKS}` : ""]
    .filter(Boolean)
    .join(" · ");
}

// คอลัมน์ "ประเภทวัน / Physical": แผนใหม่ = ประเภทวัน, แผนเก่า = รายการ Physical ที่บันทึกไว้
export const planPhysicalText = (plan) => dayTypeLabel(plan.dayType) || (plan.physicalFocus || []).join(", ") || "-";
