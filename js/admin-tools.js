// เมนู Admin/Tools ของหน้าทีม: เครื่องมือผู้ดูแลระบบทั้งหมดรวมที่เดียว (ตรรกะล้วนๆ ไม่พึ่ง DOM/Firebase เพื่อเทสต์ใน Node ได้)
// แอดมินหลัก (perms = null) เห็นครบ — ทีมหลังบ้านเห็นเฉพาะที่ได้รับสิทธิ์ (ตารางสิทธิ์อยู่ที่ ADMIN_FEATURE_REQUIREMENTS ใน staff-perms.js)
// ผลแข่งขัน/อาการบาดเจ็บ/สมุดพกของทีมอยู่ในเมนู Match Data, Injury/Sick และ Evaluation (Athlete Results) ตามรุ่นอายุที่กรองแล้ว จึงไม่ซ้ำเป็นเครื่องมือที่นี่
// feature = รหัสหน้าในแผงผู้ดูแล (ตรงกับ key ใน ROUTE_SCREENS) — team-dashboard / development เป็นหน้าฝัง (iframe) ในหน้าทีม
// (ไม่มีเครื่องมือ "จัดการทีมแทนโค้ช" แล้ว: หน้าทีมแก้ข้อมูลได้ครบ ส่วนการดูหน้าจอของโค้ชรายคนทำจากปุ่มในหน้าโค้ชรายบุคคลของ Coach Data)
// development (พัฒนาการนักกีฬา) เป็นหน้าฝัง development.html ในหน้าทีม จึงนับเป็นหน้าในเมนูนี้
import { icon } from "./icons.js";
import { canAccessAdminFeature } from "./staff-perms.js";

export const ADMIN_TOOL_GROUPS = [
  {
    key: "accounts",
    label: "บัญชีและสิทธิ์",
    tools: [
      { feature: "approvals", label: "คำขอลงทะเบียนรออนุมัติ", hint: "คำขอที่ยังไม่ผูกทีม (ทุกทีม)", icon: "file-text" },
      { feature: "coaches", label: "รายชื่อโค้ชในระบบ", hint: "แก้ไขบัญชีและสิทธิ์ของทีมนี้", icon: "users" },
      { feature: "staff-announcements", label: "ประกาศถึงทีมหลังบ้าน", hint: "ถึงทีมหลังบ้านทุกคน", icon: "bell" }
    ]
  },
  {
    key: "monitoring",
    label: "ติดตามงาน",
    tools: [
      { feature: "progress", label: "ความคืบหน้าเช็คชื่อรายวัน", hint: "ของทีมนี้ ตามรุ่นที่เลือก", icon: "trending-up" },
      { feature: "print", label: "พิมพ์สรุปผลงานโค้ช", hint: "รายเดือน", icon: "printer" },
      { feature: "player-audit", label: "ตรวจสอบข้อมูลนักกีฬาที่ผิดปกติ", hint: "รุ่นอายุ วันเกิด", icon: "search" }
    ]
  },
  {
    key: "evaluation",
    label: "รอบการประเมิน",
    tools: [
      { feature: "masc-rounds", label: "รอบการประเมิน MASC", hint: "กำหนดรอบ (ใช้กับทุกทีม)", icon: "dna" },
      { feature: "fitness-rounds", label: "รอบทดสอบสมรรถภาพ", hint: "เปิด/ปิดรอบ (ใช้กับทุกทีม)", icon: "trending-up" },
      { feature: "athlete-windows", label: "เปิดสมุดพกให้โค้ช", hint: "ช่วงที่โค้ชทีมนี้เปิดดูได้", icon: "book" }
    ]
  },
  {
    key: "other",
    label: "อื่น ๆ",
    tools: [
      { feature: "team-dashboard", label: "Dashboard ของทีม", hint: "กราฟภาพรวมของทีมนี้", icon: "bar-chart" },
      { feature: "development", label: "พัฒนาการนักกีฬา", hint: "หน้าพัฒนาการ", icon: "trending-up" }
    ]
  }
];

// "ตั้งค่ารวมทั้ง 3 โรงเรียน" บนหน้าเลือกทีมของแอดมินหลัก (index.html) — เปิดหน้าเครื่องมือในมุมมองรวมทุกทีม (attendance.html#admin=<feature>)
export const ALL_SCHOOL_TOOLS = [
  { feature: "meetings", tab: "Meeting", label: "Meeting", hint: "ตั้งครั้งเดียว สร้างให้ทุกโรงเรียน", icon: "calendar" },
  { feature: "masc-rounds", tab: "รอบ MASC", label: "รอบการประเมิน MASC", hint: "กำหนดรอบ แจ้งเตือนทุกทีม", icon: "dna" },
  { feature: "fitness-rounds", tab: "รอบสมรรถภาพ", label: "รอบทดสอบสมรรถภาพ", hint: "เปิด/ปิดรอบ ใช้ทุกทีม", icon: "trending-up" },
  { feature: "athlete-windows", tab: "เปิดสมุดพก", label: "เปิดสมุดพกให้โค้ช", hint: "เลือก \"ทุกทีม\" ได้", icon: "book" },
  { feature: "training-library", tab: "Training Library", label: "Training Library", hint: "อัปโหลดแผนกลาง ตั้งวันเริ่มรอบ", icon: "clipboard-list" },
  { feature: "staff-announcements", tab: "ประกาศ", label: "ประกาศถึงทีมหลังบ้าน", hint: "ถึงทีมหลังบ้านทุกคน", icon: "bell" },
  { feature: "approvals", tab: "คำขอลงทะเบียน", label: "คำขอลงทะเบียนรออนุมัติ", hint: "ทุกโรงเรียนในหน้าเดียว", icon: "file-text" },
  { feature: "print", tab: "พิมพ์รายงาน", label: "พิมพ์สรุปผลงานโค้ช", hint: "ครบ 3 โรงเรียนในหน้าเดียว", icon: "printer" }
];
export const allSchoolToolLink = (feature) => `./attendance.html#admin=${feature}`;

// ลิงก์ไปหน้ารายงานประจำเดือน — ใส่พารามิเตอร์ใน hash (#) เพราะเซิร์ฟเวอร์ทดสอบในเครื่อง (clean-url) ตัด query string ทิ้งตอน redirect
// และใช้ชื่อไฟล์เต็ม print.html เพราะโฮสต์จริงไม่เติมนามสกุลให้
export const reportLink = (team, ageGroup, month) =>
  `./print.html#team=${encodeURIComponent(team)}&ageGroup=${encodeURIComponent(ageGroup)}&month=${encodeURIComponent(month)}`;

// หน้า "พิมพ์สรุปผลงานโค้ช" ในมุมมองรวม: โรงเรียนละแถว เปิดรายงานในแท็บใหม่ (หน้ารวมค้างไว้ให้เปิดโรงเรียนถัดไป)
// counts = { ทีม: จำนวนโค้ช } — ยังไม่โหลด/อ่านไม่ได้ก็ไม่แสดงบรรทัดจำนวน
export function schoolReportRowsHtml({ teams, month, ageGroup, counts = null, logo = () => "" }) {
  return teams
    .map((team) => {
      const count = counts?.[team];
      return `<div class="card card-pad flex items-center gap-3">${logo(team)}<div class="flex-1 min-w-0"><div class="font-semibold">${team}</div>${count === undefined ? "" : `<div class="text-xs text-slate-500">โค้ช ${Number(count)} คน</div>`}</div><a class="btn btn-secondary" data-school-report="${team}" href="${reportLink(team, ageGroup, month)}" target="_blank" rel="noopener">เปิดรายงาน ↗</a></div>`;
    })
    .join("");
}

// แถบเมนูของหน้าตั้งค่ารวม (attendance.html ตอนแอดมินไม่ได้อยู่ในหน้าทีม) — โครงเดียวกับแถบเมนูของหน้าทีม
export function centralTabsHtml({ tools, active, pending = 0 }) {
  return tools
    .map((t) => {
      const cls = t.feature === active ? "coach-tab active" : "coach-tab";
      const badge = t.feature === "approvals" && pending > 0 ? ` <span class="badge badge-warning">${Number(pending)}</span>` : "";
      return `<button type="button" class="${cls}" data-central="${t.feature}" title="${t.label}">${icon(t.icon)} ${t.tab}${badge}</button>`;
    })
    .join("");
}

// หน้าในแผงผู้ดูแลที่เปิดจากเมนูนี้ (ใช้ไฮไลต์เมนู + จำหน้าตอนรีเฟรช) — ไม่รวมรายการที่เป็นลิงก์/โหมดอื่น
export const ADMIN_TOOL_SCREENS = ADMIN_TOOL_GROUPS.flatMap((g) => g.tools.map((t) => t.feature));

// เครื่องมือที่บัญชีนี้ใช้ได้ แยกตามกลุ่ม (ตัดกลุ่มที่ว่าง) — perms = null คือแอดมินหลัก
export function toolGroupsFor(perms) {
  return ADMIN_TOOL_GROUPS.map((g) => ({ ...g, tools: g.tools.filter((t) => canAccessAdminFeature(t.feature, perms)) })).filter((g) => g.tools.length > 0);
}

export const hasAdminTools = (perms) => toolGroupsFor(perms).length > 0;

// ข้อมูลเมนู "Admin" (แอดมิน) / "Tools" (ทีมหลังบ้าน) ใน STAFF_MENU/ADMIN_TEAM_MENU — รูปแบบเดียวกับรายการเมนูอื่น
export function toolsMenuItem(isAdmin) {
  return {
    key: "admin-tools",
    label: isAdmin ? "Admin" : "Tools",
    hint: isAdmin ? "เครื่องมือผู้ดูแลระบบ" : "เครื่องมือตามสิทธิ์",
    icon: "shield",
    screen: "staff-tools",
    screens: ["staff-tools", ...ADMIN_TOOL_SCREENS]
  };
}
