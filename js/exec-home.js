// Home ของผู้บริหารทีม: "วันนี้ทีมเป็นอย่างไร" (ตรรกะล้วนๆ + HTML เป็นสตริง ไม่พึ่ง DOM/Firebase เพื่อเทสต์ใน Node ได้)
// ตัวเลขรายรุ่นมาจาก adminHomeModel ตัวเดียวกับ Home ของแอดมิน · การวิเคราะห์รายเดือนอยู่ที่หน้า Dashboard
import { icon } from "./icons.js";
import { escapeHtml } from "./ui-utils.js";
import { statTile } from "./admin-home.js";

export function thaiLongDate(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Intl.DateTimeFormat("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

// ข้อความจากผู้ดูแลระบบ: แถบสรุปหนึ่งแถบ + รายการเต็มที่กดเปิดดู · notes เรียงใหม่ไปเก่ามาแล้ว, cardsHtml = การ์ดของทุกข้อความ
export function execNotesHtml(notes, { expanded = false, cardsHtml = "" } = {}) {
  if (notes.length === 0) return '<p class="text-sm text-slate-400">ยังไม่มีข้อความจากผู้ดูแลระบบ</p>';
  const unread = notes.filter((n) => !n.read);
  const latest = unread[0];
  const title = latest ? `ข้อความใหม่ ${unread.length} รายการ` : "ไม่มีข้อความใหม่";
  const preview = latest ? `<p class="exec-notes-preview">${escapeHtml([latest.refLabel, latest.message].filter(Boolean).join(" · "))}</p>` : "";
  return `<div class="card card-pad exec-notes-strip${latest ? " exec-notes-unread" : ""}">
      ${icon("bell")}
      <div class="exec-notes-text"><p class="exec-notes-title">${title}</p>${preview}</div>
      <button type="button" class="btn btn-secondary btn-sm" data-exec-notes-toggle aria-expanded="${expanded}">${expanded ? "ซ่อนข้อความ" : `ดูข้อความทั้งหมด (${notes.length})`}</button>
    </div>${expanded ? `<div class="space-y-3">${cardsHtml}</div>` : ""}`;
}

function attendanceTile(rows) {
  const sum = (key) => rows.reduce((n, r) => n + r[key], 0);
  const [total, checked, attended] = [sum("playerCount"), sum("checkedCount"), sum("attendedCount")];
  if (checked === 0) return statTile("users", "นักกีฬามาซ้อม · ยังไม่มีการเช็คชื่อ", "-", "");
  const sub = `${attended} จาก ${total} คน${checked < total ? ` · เช็คแล้ว ${checked}` : ""}`;
  return statTile("users", `นักกีฬามาซ้อม · ${sub}`, `${Math.round((attended / total) * 100)}%`, "");
}

function sentTile(iconName, label, rows, key) {
  const due = rows.filter((r) => r[key] === "ok" || r[key] === "missing");
  if (due.length === 0) return statTile(iconName, `${label} · ไม่มีรุ่นที่ต้องส่ง`, "-", "");
  const done = due.filter((r) => r[key] === "ok").length;
  return statTile(iconName, `${label} (รุ่น)`, `${done}/${due.length}`, done < due.length ? "warn" : "ok");
}

// สิ่งที่ยังค้างของรุ่นหนึ่ง (ว่าง = เรียบร้อย)
export function issuesOf(row) {
  return issueChips(row).map((c) => c.text);
}

// ป้ายสิ่งที่ค้าง พร้อมโทนสี: ยังไม่เช็คชื่อเลย = แดง · ที่เหลือ = เหลือง
function issueChips(row) {
  return [
    row.checkin === "none" ? { text: "ยังไม่เช็คชื่อ", tone: "bad" } : null,
    row.checkin === "partial" ? { text: `เช็คชื่อ ${row.checkedCount}/${row.playerCount}`, tone: "warn" } : null,
    row.plan === "missing" ? { text: "ยังไม่ส่งแผน", tone: "warn" } : null,
    row.report === "missing" ? { text: "ยังไม่ส่งรายงาน", tone: "warn" } : null,
    row.report === "nocoach" ? { text: "ไม่มีโค้ช", tone: "warn" } : null
  ].filter(Boolean);
}

function followUpHtml(rows) {
  if (rows.length === 0) return '<div class="card card-pad text-sm text-slate-400">ยังไม่มีนักกีฬาในทีมนี้</div>';
  const pending = rows.filter((r) => issueChips(r).length > 0);
  const done = rows.filter((r) => issueChips(r).length === 0);
  const list = pending
    .map((r) => {
      const who = r.coaches.length ? escapeHtml(r.coaches.join(", ")) : "ยังไม่มีโค้ช";
      const chips = issueChips(r).map((c) => `<span class="coach-chip coach-chip-${c.tone}">${escapeHtml(c.text)}</span>`).join("");
      return `<div class="admin-home-row">
        <div class="admin-day-who"><span class="admin-day-age">${escapeHtml(r.ageGroup)}</span><span class="admin-day-coaches">${who}</span></div>
        <span class="admin-home-row-state">${chips}</span>
      </div>`;
    })
    .join("");
  const doneLine = done.length
    ? `<p class="exec-done">${icon("check-circle")} ${pending.length ? `เรียบร้อยแล้ว: ${escapeHtml(done.map((r) => r.ageGroup).join(", "))}` : "ทุกรุ่นเรียบร้อยแล้ว"}</p>`
    : "";
  return `<div class="card card-pad home-card"><h3 class="section-title">ต้องติดตามวันนี้</h3><div class="admin-home-rows">${list}</div>${doneLine}</div>`;
}

const SHORTCUTS = [
  { go: "dashboard", icon: "bar-chart", label: "ภาพรวมรายเดือน" },
  { go: "coaches", icon: "users", label: "โค้ช" },
  { go: "players", icon: "user", label: "นักกีฬา" }
];

// model = adminHomeModel(...) ของทุกรุ่น · วันที่ไม่มีซ้อมแสดงเฉพาะคนบาดเจ็บและปุ่มลัด
// heroHtml = แถบทีมด้านบน (admin-home.js) · afterTilesHtml = ส่วนที่แทรกใต้การ์ดตัวเลข (ช่องข้อความจากผู้ดูแลระบบ)
export function execHomeHtml(model, { heroHtml = "", afterTilesHtml = "" } = {}) {
  const { kind, rows, summary } = model;
  const training = kind === "training";
  const injured = statTile("heart-pulse", "บาดเจ็บอยู่ (คน)", String(summary.injured), summary.injured > 0 ? "bad" : "ok", "injury");
  const tiles = training
    ? [attendanceTile(rows), sentTile("clipboard-list", "ส่งแผนฝึกแล้ว", rows, "plan"), sentTile("file-text", "ส่งรายงานแล้ว", rows, "report"), injured]
    : [injured];
  const rest = training ? followUpHtml(rows) : '<div class="card card-pad text-center text-slate-500">วันนี้ไม่มีการซ้อม</div>';
  const shortcuts = SHORTCUTS.map((s) => `<button type="button" class="coach-shortcut" data-home-go="${s.go}"><span class="coach-shortcut-icon">${icon(s.icon)}</span>${s.label}</button>`).join("");
  return `${heroHtml}<div class="coach-stats">${tiles.join("")}</div>${afterTilesHtml}${rest}<div class="exec-shortcuts">${shortcuts}</div>`;
}
