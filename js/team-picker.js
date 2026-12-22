// หน้าเลือกทีมของแอดมิน/ทีมหลังบ้าน (index.html): การ์ดทีมแบบโปสเตอร์ + สถานะสดของวันนี้ (ตรรกะล้วนๆ + HTML เป็นสตริง เทสต์ใน Node ได้)
// ตัวเลขทุกตัวใช้กติกาเดียวกับ Home ของแอดมิน (admin-home.js) — ไฟล์ team-picker-ui.js เป็นตัวดึงข้อมูลจาก Firestore
import { DAY_KIND_LABEL, adminHomeModel, dayProgress } from "./admin-home.js";
import { thaiLongDate } from "./exec-home.js";
import { escapeHtml } from "./ui-utils.js";

// รูปโลโก้แต่ละทีมมีขอบโปร่งใสไม่เท่ากัน (วัดจากไฟล์ใน assets/: THAWEE มีตัวอักษรใต้โล่จึงเยื้องขึ้น, THAMMASATHIT เยื้องลง)
// ค่าด้านล่างคือระยะที่ต้องเลื่อนรูปให้เนื้อโลโก้อยู่กึ่งกลางวงกลม หน่วย % ของขนาดรูป — เปลี่ยนไฟล์โลโก้เมื่อไรต้องวัดใหม่
export const TEAM_LOGO_SHIFT = {
  "KHAMPHEE FOOTBALL": { dx: 0, dy: 0 },
  "THAWEE SC": { dx: 0, dy: 5.5 },
  "THAMMASATHIT": { dx: -0.8, dy: -4.9 }
};

export function logoShiftStyle(team) {
  const s = TEAM_LOGO_SHIFT[team];
  return s ? ` style="--logo-dx:${s.dx}%;--logo-dy:${s.dy}%"` : "";
}

export const PICKER_LAST_KEY = "footelligence.pickerLastTeam";

// input เหมือน adminHomeModel (ข้อมูลของ "ทีมเดียว" วันนี้) → ตัวเลขสรุปของการ์ดทีม
export function teamPickerStats(input) {
  const model = adminHomeModel(input);
  const { done, total } = dayProgress(model.rows);
  return {
    kind: model.kind,
    done,
    total,
    percent: total ? Math.round((done / total) * 100) : null,
    injured: model.summary.injured,
    pending: input.pendingApprovals ?? 0
  };
}

// statsList = ผลของ teamPickerStats ต่อทีม (ทีมที่โหลดไม่สำเร็จเป็น null ข้ามไป)
export function pickerSummary(statsList, pendingTotal = 0) {
  const list = statsList.filter(Boolean);
  const training = list.filter((s) => s.kind === "training" && s.total > 0);
  return {
    trainingTeams: training.length,
    complete: training.filter((s) => s.done === s.total).length,
    behind: training.filter((s) => s.done < s.total).length,
    injured: list.reduce((sum, s) => sum + s.injured, 0),
    pending: pendingTotal
  };
}

const stat = (tone, n, text) => `<span class="picker-stat"><span class="picker-dot picker-dot-${tone}"></span><b>${n}</b> ${text}</span>`;

// แถบสรุปทุกทีมบรรทัดเดียว (showPending = เฉพาะแอดมินหลัก และดึงจำนวนได้สำเร็จ)
export function pickerStatsHtml(summary, { showPending = false } = {}) {
  const parts = [];
  if (summary.trainingTeams > 0) {
    parts.push(stat("ok", summary.complete, "ทีมงานวันนี้ครบ"));
    parts.push(stat(summary.behind > 0 ? "warn" : "ok", summary.behind, "ทีมยังค้างงาน"));
  } else {
    parts.push('<span class="picker-stat">วันนี้ไม่มีทีมที่ต้องส่งงานซ้อม</span>');
  }
  parts.push(stat(summary.injured > 0 ? "bad" : "ok", summary.injured, "นักกีฬาบาดเจ็บ"));
  if (showPending) parts.push(stat(summary.pending > 0 ? "warn" : "ok", summary.pending, "คำขอรออนุมัติ"));
  return parts.join("");
}

// ป้ายสถานะ + แถบความคืบหน้าบนการ์ดทีม (stat = null → ว่างไว้ ไม่ขึ้นตัวเลขผิดๆ)
export function teamChipsHtml(stat, { showPending = false } = {}) {
  if (!stat) return "";
  const working = stat.kind === "training" && stat.total > 0;
  const chips = [working ? `<span class="team-chip">งานวันนี้ครบ ${stat.percent}%</span>` : `<span class="team-chip">${escapeHtml(DAY_KIND_LABEL[stat.kind])}</span>`];
  chips.push(stat.injured > 0 ? `<span class="team-chip team-chip-alert">บาดเจ็บ ${stat.injured}</span>` : '<span class="team-chip">ไม่มีบาดเจ็บ</span>');
  if (showPending && stat.pending > 0) chips.push(`<span class="team-chip team-chip-alert">รออนุมัติ ${stat.pending}</span>`);
  const bar = working ? `<span class="team-pick-bar" role="img" aria-label="งานวันนี้ครบ ${stat.percent} เปอร์เซ็นต์"><span style="width:${stat.percent}%"></span></span>` : "";
  return `<span class="team-pick-chips">${chips.join("")}</span>${bar}`;
}

export const pickerGreeting = (name, today) => `สวัสดี ${name} · ${thaiLongDate(today)}`;
