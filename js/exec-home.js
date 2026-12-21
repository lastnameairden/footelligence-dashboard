// Home ของผู้บริหารทีม: "วันนี้ทีมเป็นอย่างไร" (ตรรกะล้วนๆ + HTML เป็นสตริง ไม่พึ่ง DOM/Firebase เพื่อเทสต์ใน Node ได้)
// ตัวเลขรายรุ่นมาจาก adminHomeModel ตัวเดียวกับ Home ของแอดมิน · การวิเคราะห์รายเดือนอยู่ที่หน้า Dashboard
import { icon } from "./icons.js";
import { escapeHtml } from "./ui-utils.js";

export function thaiLongDate(dateStr) {
  const [y, m, d] = String(dateStr).split("-").map(Number);
  return new Intl.DateTimeFormat("th-TH", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, d)));
}

// แถบหัวหน้าจอ — ป้ายชนิดของวัน (data-exec-day) เติมหลังโหลดข้อมูลเสร็จ
export function execHeroHtml({ team, today, logoHtml = "" }) {
  return `<div class="exec-hero">
    ${logoHtml ? `<span class="exec-hero-logo">${logoHtml}</span>` : ""}
    <div class="exec-hero-text"><p class="exec-hero-team">${escapeHtml(team)}</p><p class="exec-hero-date">${escapeHtml(thaiLongDate(today))}</p></div>
    <span class="exec-hero-badge" data-exec-day></span>
  </div>`;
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

const tile = (label, value, sub, tone = "", go = "") => {
  const cls = tone ? `admin-home-tile admin-home-tile-${tone}` : "admin-home-tile";
  const body = `<span class="admin-home-tile-label">${escapeHtml(label)}</span><span class="admin-home-tile-value">${escapeHtml(value)}</span><span class="admin-home-tile-sub">${escapeHtml(sub)}</span>`;
  return go ? `<button type="button" class="${cls}" data-home-go="${go}">${body}</button>` : `<div class="${cls}">${body}</div>`;
};

function attendanceTile(rows) {
  const sum = (key) => rows.reduce((n, r) => n + r[key], 0);
  const [total, checked, attended] = [sum("playerCount"), sum("checkedCount"), sum("attendedCount")];
  if (checked === 0) return tile("นักกีฬามาซ้อม", "-", "ยังไม่มีการเช็คชื่อ");
  const sub = `${attended} จาก ${total} คน${checked < total ? ` · เช็คแล้ว ${checked}` : ""}`;
  return tile("นักกีฬามาซ้อม", `${Math.round((attended / total) * 100)}%`, sub);
}

function sentTile(label, rows, key) {
  const due = rows.filter((r) => r[key] === "ok" || r[key] === "missing");
  if (due.length === 0) return tile(label, "-", "ไม่มีรุ่นที่ต้องส่ง");
  const done = due.filter((r) => r[key] === "ok").length;
  return tile(label, `${done}/${due.length}`, "รุ่น", done < due.length ? "warn" : "ok");
}

// สิ่งที่ยังค้างของรุ่นหนึ่ง (ว่าง = เรียบร้อย)
export function issuesOf(row) {
  return [
    row.checkin === "none" ? "ยังไม่เช็คชื่อ" : "",
    row.checkin === "partial" ? `เช็คชื่อ ${row.checkedCount}/${row.playerCount}` : "",
    row.plan === "missing" ? "ยังไม่ส่งแผน" : "",
    row.report === "missing" ? "ยังไม่ส่งรายงาน" : "",
    row.report === "nocoach" ? "ไม่มีโค้ช" : ""
  ].filter(Boolean);
}

function followUpHtml(rows) {
  if (rows.length === 0) return '<div class="card card-pad text-sm text-slate-400">ยังไม่มีนักกีฬาในทีมนี้</div>';
  const pending = rows.filter((r) => issuesOf(r).length > 0);
  const done = rows.filter((r) => issuesOf(r).length === 0);
  const list = pending
    .map((r) => {
      const who = r.coaches.length ? escapeHtml(r.coaches.join(", ")) : "ยังไม่มีโค้ช";
      return `<div class="admin-home-row">
        <div class="admin-home-row-who"><strong>${escapeHtml(r.ageGroup)}</strong> <span class="text-sm text-slate-500">${who}</span></div>
        <span class="text-sm ${r.checkin === "none" ? "exec-issue-bad" : "exec-issue-warn"}">${escapeHtml(issuesOf(r).join(" · "))}</span>
      </div>`;
    })
    .join("");
  const doneLine = done.length
    ? `<p class="exec-done">${icon("check-circle")} ${pending.length ? `เรียบร้อยแล้ว: ${escapeHtml(done.map((r) => r.ageGroup).join(", "))}` : "ทุกรุ่นเรียบร้อยแล้ว"}</p>`
    : "";
  return `<div class="card card-pad"><h3 class="section-title">ต้องติดตามวันนี้</h3><div class="admin-home-rows">${list}</div>${doneLine}</div>`;
}

const SHORTCUTS = [
  { go: "dashboard", icon: "bar-chart", label: "ภาพรวมรายเดือน" },
  { go: "coaches", icon: "users", label: "โค้ช" },
  { go: "players", icon: "user", label: "นักกีฬา" }
];

// model = adminHomeModel(...) ของทุกรุ่น · วันที่ไม่มีซ้อมแสดงเฉพาะคนบาดเจ็บและปุ่มลัด
export function execHomeHtml(model) {
  const { kind, rows, summary } = model;
  const training = kind === "training";
  const injured = tile("บาดเจ็บอยู่", String(summary.injured), "คน", summary.injured > 0 ? "bad" : "ok", "injury");
  const tiles = training ? [attendanceTile(rows), sentTile("ส่งแผนฝึกแล้ว", rows, "plan"), sentTile("ส่งรายงานแล้ว", rows, "report"), injured] : [injured];
  const rest = training ? followUpHtml(rows) : '<div class="card card-pad text-center text-slate-500">วันนี้ไม่มีการซ้อม</div>';
  const shortcuts = SHORTCUTS.map((s) => `<button type="button" class="btn btn-secondary exec-shortcut" data-home-go="${s.go}">${icon(s.icon)} ${s.label}</button>`).join("");
  return `<div class="admin-home-tiles">${tiles.join("")}</div>${rest}<div class="exec-shortcuts">${shortcuts}</div>`;
}
