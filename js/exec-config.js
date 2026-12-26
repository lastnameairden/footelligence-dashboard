// ค่าตั้งของหน้าภาพรวมผู้บริหาร — แก้ตัวเลขที่ไฟล์นี้ที่เดียว (ไม่ต้องแตะโค้ดส่วนอื่น)

// เกณฑ์สีของการ์ด
//   เปอร์เซ็นต์ (การมาซ้อม · ส่งแผน/รายงานตรงเวลา · ทดสอบสมรรถภาพครบ): ตั้งแต่ good ขึ้นไป = เขียว · ตั้งแต่ warn ขึ้นไป = เหลือง · ต่ำกว่านั้น = แดง
//   จำนวนคนบาดเจ็บ: ไม่เกิน good = เขียว · ไม่เกิน warn = เหลือง · มากกว่านั้น = แดง
export const EXEC_THRESHOLDS = {
  attendance: { good: 85, warn: 70 },
  onTime: { good: 90, warn: 75 },
  fitness: { good: 90, warn: 70 },
  injured: { good: 2, warn: 5 }
};

// หลักสูตร Footelligence: 4 Phase (รอบ) ต่อปีการศึกษา รอบละ 12 สัปดาห์ — ใช้ร่วมกับคลังแผนกลาง (training-library.js)
export const CURRICULUM_WEEKS_PER_PHASE = 12;
export const CURRICULUM_PHASES = [
  { phase: 1, name: "Acquire" },
  { phase: 2, name: "Develop" },
  { phase: 3, name: "Apply" },
  { phase: 4, name: "Perform" }
];

// วันแรกของแต่ละ Phase (YYYY-MM-DD) — ปกติผู้ดูแลระบบตั้งในหน้า Training Library (curriculumSettings/phases) ค่าที่นั่นมาก่อน
// ค่าด้านล่างใช้เป็นค่าสำรองเท่านั้น
// ตัวอย่าง: { 1: "2027-01-04", 2: "2027-04-05", 3: "2027-07-05", 4: "2027-10-04" }
// ยังไม่ได้ตั้ง = การ์ดแสดง "ยังไม่ได้ตั้งวันเริ่ม Phase" (ไม่เดาให้)
export const PHASE_START_DATES = {};
