// Home ของหน้าทีมสำหรับทีมหลังบ้าน: ข้อมูลที่ต้องดึงเพิ่มจากหน้า Home ของแอดมิน = สรุป Meeting (สิทธิ์ meetings) + ประกาศจากผู้ดูแลระบบ
// ตรรกะ/HTML อยู่ที่ staff-home.js, staff-announcements.js และ coach-meetings.js ไฟล์นี้ผูก DOM + Firestore: อ่านไม่สำเร็จแสดงข้อความในส่วนนั้นเท่านั้น ไม่ล้มทั้งหน้า
import { collection, getDocs, limit, orderBy, query, where } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { db } from "./firebase-init.js";
import { escapeHtml, monthDateRange, teamDateRangeQuery, thisMonthBangkok, todayBangkok } from "./ui-utils.js";
import { teamRecapSummary } from "./coach-meetings.js";

const seenKey = (uid) => `staffAnnSeen:${uid}`;

function readSeen(uid) {
  try {
    return Number(localStorage.getItem(seenKey(uid))) || 0;
  } catch {
    return 0;
  }
}

function writeSeen(uid, ms) {
  try {
    localStorage.setItem(seenKey(uid), String(ms));
  } catch {
    // จำเวลาที่อ่านไม่ได้ (โหมดส่วนตัว) = ครั้งหน้าขึ้นป้าย "ใหม่" ซ้ำ ไม่กระทบการใช้งาน
  }
}

const docsOf = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
export const errorBox = (what, err) => `<div class="card card-pad text-sm text-red-600">โหลด${what}ไม่สำเร็จ: ${escapeHtml(err.message)}</div>`;

// สรุปงานหลังประชุมของเดือนนี้ — { none: true } = ยังไม่มีตารางประชุม · ไม่ก็ { waiting, overdue, done, waitingCoaches }
export async function meetingSummary(team) {
  const month = thisMonthBangkok();
  const { start, end } = monthDateRange(month);
  const [meetingSnap, recapSnap] = await Promise.all([
    getDocs(teamDateRangeQuery("coachMeetings", team, start, end)),
    getDocs(query(collection(db, "coachMeetingRecaps"), where("team", "==", team), where("month", "==", month)))
  ]);
  const meetings = docsOf(meetingSnap);
  if (meetings.length === 0) return { none: true };
  return teamRecapSummary(meetings, new Map(recapSnap.docs.map((d) => [d.id, d.data()])), todayBangkok());
}

// การ์ด Meeting ของเดือนนี้ (งานหลังประชุมที่รอตรวจ) — ใช้ใน Home ของแอดมิน (admin-home-ui.js)
export async function meetingCardHtml(team) {
  const s = await meetingSummary(team);
  if (s.none) {
    return `<div class="card card-pad space-y-1"><p class="font-semibold text-slate-900">Meeting</p><p class="text-sm text-slate-500">ยังไม่มีตารางประชุมของเดือนนี้</p></div>`;
  }
  const open = '<button type="button" class="btn btn-secondary btn-sm" data-staff-open-meeting>เปิดหน้า Meeting</button>';
  if (s.waiting === 0) {
    return `<div class="card card-pad space-y-2"><p class="font-semibold text-slate-900">Meeting</p><p class="text-sm text-slate-500">ไม่มีงานหลังประชุมค้างตรวจ · ส่งแล้ว ${s.done} งานในเดือนนี้</p>${open}</div>`;
  }
  const overdue = s.overdue > 0 ? ` · เลยกำหนด ${s.overdue}` : "";
  return `<div class="card card-warning card-pad space-y-2">
    <p class="font-semibold text-slate-900">Meeting: รอตรวจคำตอบจากโค้ช ${s.waiting} งาน${overdue}</p>
    <p class="text-sm text-slate-600">${escapeHtml([...new Set(s.waitingCoaches)].join(", "))}</p>
    ${open}
  </div>`;
}

// ประกาศจากผู้ดูแลระบบ + เวลาที่ผู้ใช้อ่านล่าสุด (ไว้ทำป้าย "ใหม่") — ใช้กับแถบประกาศใน Home ของทีมหลังบ้าน
let currentUid = "";
export async function loadAnnouncements(uid) {
  const snap = await getDocs(query(collection(db, "staffAnnouncements"), orderBy("createdAt", "desc"), limit(30)));
  currentUid = uid;
  return { announcements: docsOf(snap), seenMs: readSeen(uid) };
}

// ปุ่ม "เปิดหน้า Meeting" ของการ์ดแอดมิน + ปุ่มกาง/ซ่อนรายการประกาศของแถบประกาศ (กางแล้วนับว่าอ่านแล้ว = ครั้งหน้าไม่ขึ้น "ใหม่")
export function initStaffHome(body, openMeeting) {
  body.addEventListener("click", (e) => {
    if (e.target.closest("[data-staff-open-meeting]")) return openMeeting();
    const toggle = e.target.closest("[data-staff-ann-toggle]");
    if (!toggle) return;
    const root = toggle.closest("[data-staff-ann]");
    const list = root.querySelector("[data-staff-ann-list]");
    const open = list.classList.toggle("hidden") === false;
    toggle.setAttribute("aria-expanded", String(open));
    toggle.textContent = open ? "ซ่อนประกาศ" : `ดูประกาศทั้งหมด (${list.children.length})`;
    const latest = Number(root.dataset.annLatest) || 0;
    if (open && currentUid && latest) writeSeen(currentUid, latest);
  });
}
