// ช่วงเวลาที่ผู้ดูแลระบบเปิดให้โค้ชดู "Athlete Results" (สมุดพกนักกีฬา) — ตรรกะล้วนๆ + HTML ตารางฝั่งแอดมิน (ไม่พึ่ง DOM/Firebase)
// เอกสาร athleteResultsWindows: { team: "ALL" | ชื่อทีม, startMonth, endMonth ("YYYY-MM" ช่วงของสมุดพก), openDate, closeDate (วันที่โค้ชเปิดดูได้ รวมวันปิด), status: "open" | "closed" }
// การล็อกนี้บังคับที่หน้าเว็บ (เมนูโค้ช + หน้า report-card.html) — แอดมินและทีมหลังบ้านเปิดได้ตลอด
import { daysBetween } from "./fitness-calc.js";
import { escapeHtml } from "./ui-utils.js";

export const ALL_TEAMS = "ALL";

const THAI_MONTHS_SHORT = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const monthParts = (m) => {
  const x = /^(\d{4})-(\d{2})$/.exec(String(m ?? ""));
  return x ? { y: Number(x[1]), m: Number(x[2]) } : null;
};

// "1 พ.ย. 2026" จาก "2026-11-01"
export function dateLabel(dateStr) {
  const x = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateStr ?? ""));
  return x ? `${Number(x[3])} ${THAI_MONTHS_SHORT[Number(x[2]) - 1]} ${x[1]}` : "-";
}

// "ส.ค.–ต.ค. 2026" / "ธ.ค. 2025–ก.พ. 2026" / "ต.ค. 2026" (เดือนเดียว)
export function windowLabel(w) {
  const a = monthParts(w.startMonth);
  const b = monthParts(w.endMonth);
  if (!a || !b) return "-";
  if (a.y === b.y && a.m === b.m) return `${THAI_MONTHS_SHORT[a.m - 1]} ${a.y}`;
  if (a.y === b.y) return `${THAI_MONTHS_SHORT[a.m - 1]}–${THAI_MONTHS_SHORT[b.m - 1]} ${a.y}`;
  return `${THAI_MONTHS_SHORT[a.m - 1]} ${a.y}–${THAI_MONTHS_SHORT[b.m - 1]} ${b.y}`;
}

// upcoming (ยังไม่ถึงวันเปิด) | open (โค้ชเปิดดูได้) | closed (พ้นวันปิด หรือแอดมินสั่งปิด)
export function windowState(w, todayStr) {
  if (w.status === "closed") return "closed";
  if (todayStr < w.openDate) return "upcoming";
  if (todayStr <= w.closeDate) return "open";
  return "closed";
}

export const windowAppliesTo = (w, team) => w.team === ALL_TEAMS || w.team === team;

export function openWindowsFor(windows, team, todayStr) {
  return windows
    .filter((w) => windowAppliesTo(w, team) && windowState(w, todayStr) === "open")
    .sort((a, b) => a.closeDate.localeCompare(b.closeDate) || b.endMonth.localeCompare(a.endMonth));
}

// ช่วงถัดไปที่ยังไม่ถึงวันเปิด (ไม่มี = null)
export function nextWindowFor(windows, team, todayStr) {
  return (
    windows
      .filter((w) => windowAppliesTo(w, team) && windowState(w, todayStr) === "upcoming")
      .sort((a, b) => a.openDate.localeCompare(b.openDate))[0] ?? null
  );
}

// เหลือกี่วัน (0 = วันสุดท้าย)
export const daysLeft = (w, todayStr) => Math.max(0, daysBetween(todayStr, w.closeDate));

// สมุดพกช่วง start–end ของทีมนี้เปิดให้โค้ชดูอยู่หรือไม่ — คืนช่วงที่เปิด (ไม่ใช่ = null) ต้องตรงทั้งเดือนเริ่มและเดือนสิ้นสุด
export function periodAllowed(windows, team, todayStr, start, end) {
  return openWindowsFor(windows, team, todayStr).find((w) => w.startMonth === start && w.endMonth === end) ?? null;
}

// สถานะที่หน้า Athlete Results ของโค้ชแสดง: { kind: "open", windows } | { kind: "closed", next }
export function coachAccessModel(windows, team, todayStr) {
  const open = openWindowsFor(windows, team, todayStr);
  return open.length > 0 ? { kind: "open", windows: open } : { kind: "closed", next: nextWindowFor(windows, team, todayStr) };
}

// ตรวจฟอร์มเปิดช่วง คืนข้อความ error (ไม่มี = null)
export function validateWindowForm({ team, startMonth, endMonth, openDate, closeDate }, windows = [], todayStr = "") {
  if (!team) return "เลือกทีม";
  if (!monthParts(startMonth) || !monthParts(endMonth)) return "เลือกช่วงเดือนของสมุดพก";
  if (startMonth > endMonth) return "เดือนเริ่มต้นต้องอยู่ก่อนหรือเท่ากับเดือนสิ้นสุด";
  if (!openDate || !closeDate) return "กำหนดวันที่เริ่มและวันสุดท้ายที่โค้ชเปิดดูได้";
  if (closeDate < openDate) return "วันสุดท้ายต้องไม่ก่อนวันเริ่ม";
  if (todayStr && closeDate < todayStr) return "วันสุดท้ายผ่านไปแล้ว";
  const dup = windows.find(
    (w) => w.team === team && w.startMonth === startMonth && w.endMonth === endMonth && w.status !== "closed" && !(todayStr && w.closeDate < todayStr) && openDate <= w.closeDate && w.openDate <= closeDate
  );
  if (dup) return "มีช่วงเปิดของสมุดพกช่วงนี้ที่ทับกันอยู่แล้ว ปิดอันเดิมก่อนหรือแก้วันที่";
  return null;
}

const STATE_BADGE = {
  open: ["badge badge-success", "กำลังเปิด"],
  upcoming: ["badge badge-warning", "ยังไม่ถึงวันเปิด"],
  closed: ["badge badge-neutral", "ปิดแล้ว"]
};

// การ์ดรายโรงเรียน: ตอนนี้โค้ชเปิดดูสมุดพกได้ไหม ช่วงไหน เหลือกี่วัน
export function teamTilesHtml(windows, teams, selected, todayStr) {
  return teams
    .map((team) => {
      const open = openWindowsFor(windows, team, todayStr);
      const next = nextWindowFor(windows, team, todayStr);
      let detail = "ไม่มีช่วงที่เปิด";
      let badge = '<span class="badge badge-neutral">ปิดอยู่</span>';
      if (open.length > 0) {
        const left = daysLeft(open[0], todayStr);
        detail = windowLabel(open[0]) + (open.length > 1 ? ` และอีก ${open.length - 1} ช่วง` : "");
        badge = `<span class="badge badge-success">เปิดอยู่ · ${left === 0 ? "วันสุดท้าย" : `เหลือ ${left} วัน`}</span>`;
      } else if (next) {
        detail = `${windowLabel(next)} · เปิด ${dateLabel(next.openDate)}`;
        badge = '<span class="badge badge-warning">รอเปิด</span>';
      }
      const tileClass = team === selected ? "meet-week is-on" : "meet-week";
      return `<button type="button" class="${tileClass}" data-window-action="team" data-team="${escapeHtml(team)}" aria-pressed="${team === selected}">
          <span class="meet-week-date">${escapeHtml(team)}</span>
          <span class="meet-sub">${escapeHtml(detail)}</span>
          ${badge}
        </button>`;
    })
    .join("");
}

function windowRowHtml(w, todayStr, readOnly) {
  const state = windowState(w, todayStr);
  const [badgeClass, text] = STATE_BADGE[state];
  const manual = w.status === "closed";
  const id = escapeHtml(w.id);
  let toggle = "";
  if (state !== "closed" || (manual && todayStr <= w.closeDate)) {
    toggle = manual
      ? `<button type="button" class="btn btn-secondary btn-sm" data-window-action="reopen" data-id="${id}">เปิดอีกครั้ง</button>`
      : `<button type="button" class="btn btn-secondary btn-sm" data-window-action="close" data-id="${id}">ปิดเลย</button>`;
  }
  const actions = readOnly
    ? '<span class="meet-sub">ตั้งค่าส่วนกลาง</span>'
    : `${toggle}<button type="button" class="btn btn-ghost-danger btn-sm" data-window-action="delete" data-id="${id}" aria-label="ลบช่วง ${escapeHtml(windowLabel(w))}">ลบ</button>`;
  return `<div class="window-row">
      <div>
        <p class="meet-school">สมุดพก ${escapeHtml(windowLabel(w))} ${w.team === ALL_TEAMS ? '<span class="badge badge-neutral">ทุกทีม</span>' : ""} <span class="${badgeClass}">${manual && state === "closed" ? "ปิดโดยแอดมิน" : text}</span></p>
        <p class="meet-sub">โค้ชเปิดดูได้ ${escapeHtml(dateLabel(w.openDate))} – ${escapeHtml(dateLabel(w.closeDate))}</p>
      </div>
      <span class="fitness-round-actions">${actions}</span>
    </div>`;
}

// ช่วงของโรงเรียนหนึ่ง (รวมช่วงของ "ทุกทีม") ใหม่สุดอยู่ก่อน — current = เปิด/รอเปิด/สั่งปิดเองที่ยังเปิดอีกครั้งได้ · past = ที่เหลือ
export function teamWindowsHtml(windows, team, todayStr, { readOnly = () => false } = {}) {
  const list = windows.filter((w) => windowAppliesTo(w, team)).sort((a, b) => String(b.openDate).localeCompare(String(a.openDate)));
  const isCurrent = (w) => windowState(w, todayStr) !== "closed" || (w.status === "closed" && todayStr <= w.closeDate);
  const rows = (items) => items.map((w) => windowRowHtml(w, todayStr, readOnly(w))).join("");
  const past = list.filter((w) => !isCurrent(w));
  return { current: rows(list.filter(isCurrent)), past: rows(past), pastCount: past.length };
}
