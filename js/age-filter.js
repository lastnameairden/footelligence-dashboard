import { escapeHtml } from "./ui-utils.js";

// ตัวกรองรุ่นอายุของหน้าทีมสำหรับทีมหลังบ้าน (ตรรกะล้วนๆ) — "" = รวมทุกรุ่น, ไม่งั้นเป็นรหัสรุ่นเดียว เช่น "U12"
// สอดคล้องกับ myAgeGroups ในหน้าโค้ช: [] = ทุกรุ่น, [รุ่น] = เฉพาะรุ่นนั้น จึงใช้โมดูลของโค้ชต่อได้ทั้งหมด

// ค่าที่เก็บไว้ต้องยังมีอยู่ในรายการรุ่นของทีมนี้ ไม่งั้นกลับไปรวมทุกรุ่น
export function validFilter(value, available) {
  return available.includes(value) ? value : "";
}

export const ageGroupsForFilter = (value) => (value ? [value] : []);

// โค้ช/รายการที่ผูกกับหลายรุ่น ผ่านตัวกรองถ้าไม่ได้เลือกรุ่น หรือมีรุ่นที่เลือกอยู่ในรายการ
export function matchesAgeFilter(ageGroups, value) {
  return !value || (Array.isArray(ageGroups) && ageGroups.includes(value));
}

// หน้าจอของหน้าทีมที่ตัวกรองรุ่นอายุมีผลกับข้อมูลจริง และใช้แถบรุ่นอายุใต้เมนู (ประวัติการแข่งขันแสดงทุกรุ่นแยกกลุ่มตามรุ่นอยู่แล้ว · Coach Data / Player Data ใช้ปุ่ม "เรียกดูตามรุ่นอายุ" ในหน้าแทน — ageBrowseHtml) (คีย์ตาม ROUTE_SCREENS ใน attendance.js)
// หน้าอื่น (Home, Dashboard, หน้าเมนู, ฟอร์มส่งแผน/รายงาน, หน้ารายการเดียว, เครื่องมือที่ไม่ผูกกับทีม) ไม่แสดงปุ่มรุ่นอายุ
export const AGE_FILTER_SCREENS = [
  "attendance-grid", "checkin", "plan-data", "match-form",
  "athlete-results", "physical-form", "fitness", "footelligence-test", "injury", "injury-results",
  "development", "print", "progress", "player-audit"
];

// ปุ่ม "เรียกดูตามรุ่นอายุ" ในหน้า (Coach Data / Player Data ของหน้าทีม) — ค่าที่เลือกคือตัวกรองรุ่นอายุชุดเดียวกับแถบเดิม
// groups = [{ value: "U13", count: 3 }] (count ไม่ทราบใส่ null = ไม่แสดงตัวเลข) · total = จำนวนรวมทุกรุ่น · unit = ป้ายหน่วยของจำนวน
export function ageBrowseHtml({ groups, total = null, selected = "", unit = "" }) {
  if (!groups || groups.length === 0) return "";
  const count = (n) => (n === null || n === undefined ? "" : ` <span class="age-browse-count">${n}${unit ? " " + escapeHtml(unit) : ""}</span>`);
  const chip = (value, label, n) => {
    const on = value === selected;
    return `<button type="button" class="staff-filter-chip${on ? " active" : ""}" data-age="${escapeHtml(value)}" aria-pressed="${on}">${escapeHtml(label)}${count(n)}</button>`;
  };
  return `<div class="age-browse card card-pad"><p class="age-browse-title">เรียกดูตามรุ่นอายุ</p><div class="age-browse-chips">${chip("", "รวมทุกรุ่น", total)}${groups.map((g) => chip(g.value, g.value, g.count)).join("")}</div></div>`;
}
