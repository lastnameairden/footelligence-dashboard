// Home ของทีมหลังบ้าน (ในหน้าทีม) — ตรรกะ/HTML ล้วนๆ ไม่พึ่ง DOM/Firebase เพื่อทดสอบได้ (การดึงข้อมูลอยู่ที่ admin-home-ui.js / staff-home-ui.js)
// ดูอย่างเดียว: การ์ดตัวเลขทีม + แถบประกาศจากผู้ดูแลระบบ (ย่อ กดดูทั้งหมดได้)
import { escapeHtml } from "./ui-utils.js";
import { statTile } from "./admin-home.js";
import { announcementCardHtml, announcementTime, sortAnnouncements, unreadAnnouncements } from "./staff-announcements.js";

// การ์ดตัวเลข 4 ใบ: นักกีฬา · โค้ช · บาดเจ็บอยู่ · Meeting รอตรวจ (เฉพาะบัญชีที่มีสิทธิ์ meetings)
// meeting = null (ไม่มีสิทธิ์/ไม่ใช่หน้านี้) | { none: true } (เดือนนี้ยังไม่มีตารางประชุม) | { waiting, overdue }
export function staffTilesHtml({ playerCount = 0, ageGroupCount = 0, coachCount = 0, injured = 0, meeting = null }) {
  const tiles = [
    statTile("users", ageGroupCount > 0 ? `นักกีฬา · ${ageGroupCount} รุ่น` : "นักกีฬา", playerCount, "", "players"),
    statTile("user", "โค้ชที่อนุมัติแล้ว", coachCount, "", "coaches"),
    statTile("heart-pulse", "นักกีฬาบาดเจ็บอยู่", injured, injured > 0 ? "warn" : "ok", "injury")
  ];
  if (meeting) {
    if (meeting.none) tiles.push(statTile("book", "Meeting · ยังไม่มีตารางเดือนนี้", "-", "", "meeting"));
    else tiles.push(statTile("book", meeting.overdue > 0 ? `Meeting รอตรวจ · เลยกำหนด ${meeting.overdue}` : "Meeting รอตรวจ", meeting.waiting, meeting.overdue > 0 ? "bad" : meeting.waiting > 0 ? "warn" : "ok", "meeting"));
  }
  return tiles.join("");
}

const dateLabel = (ms) => (ms ? new Date(ms).toLocaleDateString("th-TH", { timeZone: "Asia/Bangkok", day: "numeric", month: "short" }) : "");

// แถบประกาศจากผู้ดูแลระบบ: สรุปเป็นแถบเดียว (ใหม่กี่รายการ + ประกาศล่าสุด) กด "ดูประกาศทั้งหมด" เพื่อกางรายการเต็ม
// seenMs = เวลาที่อ่านล่าสุด (ประกาศที่ใหม่กว่านี้นับว่าใหม่) · expanded = กางรายการเต็มไว้ก่อน
export function announcementsStripHtml(announcements, { seenMs = 0, expanded = false } = {}) {
  const list = sortAnnouncements(announcements);
  if (list.length === 0) return '<div class="card card-pad text-sm text-slate-500" data-staff-ann>ยังไม่มีประกาศจากผู้ดูแลระบบ</div>';
  const unread = unreadAnnouncements(list, seenMs);
  const unreadIds = new Set(unread.map((a) => a.id));
  const latest = unread[0] ?? list[0];
  const title = unread.length > 0 ? `ประกาศใหม่จากผู้ดูแลระบบ ${unread.length} รายการ` : "ไม่มีประกาศใหม่จากผู้ดูแลระบบ";
  const preview = [latest.title, dateLabel(announcementTime(latest))].filter(Boolean).join(" · ");
  const cards = list.map((a) => announcementCardHtml(a, { unread: unreadIds.has(a.id) })).join("");
  return `<div class="space-y-3" data-staff-ann data-ann-latest="${announcementTime(list[0])}">
    <div class="card card-pad exec-notes-strip${unread.length > 0 ? " exec-notes-unread" : ""}">
      <div class="exec-notes-text"><p class="exec-notes-title">${escapeHtml(title)}</p><p class="exec-notes-preview">${escapeHtml(preview)}</p></div>
      <button type="button" class="btn btn-secondary btn-sm" data-staff-ann-toggle aria-expanded="${expanded}">${expanded ? "ซ่อนประกาศ" : `ดูประกาศทั้งหมด (${list.length})`}</button>
    </div>
    <div class="space-y-3${expanded ? "" : " hidden"}" data-staff-ann-list>${cards}</div>
  </div>`;
}
