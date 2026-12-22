// Home ของแอดมินในหน้าทีม: ภาพรวมของทีมที่เลือกวันนี้ + การ์ด Meeting — ตรรกะ/HTML อยู่ที่ admin-home.js
// ไฟล์นี้ผูก DOM + Firestore: ดึงเฉพาะข้อมูลของทีมนี้ (และจำนวนคำขอลงทะเบียนที่ค้าง) อ่านส่วนไหนไม่สำเร็จก็แสดงข้อความของส่วนนั้นต่อหัวเรื่อง ไม่ล้มทั้งหน้า
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { db } from "./firebase-init.js";
import { TEAM_TRAINING_WEEKDAYS, escapeHtml, teamDateRangeQuery, teamLogoFallbackHtml, todayBangkok } from "./ui-utils.js";
import { addDaysToDate } from "./coach-meetings.js";
import { TREND_DAYS, adminChartsHtml, adminChartsModel, adminHeroHtml, adminHomeHtml, adminHomeModel } from "./admin-home.js";
import { execHomeHtml } from "./exec-home.js";
import { errorBox, loadAnnouncements, meetingCardHtml, meetingSummary } from "./staff-home-ui.js";
import { announcementsStripHtml, staffTilesHtml } from "./staff-home.js";
import { ageGroupsOf } from "./player-gallery.js";

const docsOf = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
// ดึงไม่สำเร็จ = คืน null (ผู้เรียกนับเป็นข้อมูลว่างและบอกผู้ใช้ว่าบางส่วนโหลดไม่ได้)
const safely = (promise, failures, what) => promise.then(docsOf).catch((err) => (console.error(err), failures.push(what), null));

let requestId = 0;

// executive = Home ของผู้บริหาร (exec-home.js): ไม่ดึงคำขอลงทะเบียน ประวัติเช็คชื่อ (กราฟอยู่ที่ Dashboard) และ Meeting
// staff = { uid, canMeetings } Home ของทีมหลังบ้าน (ดูอย่างเดียว): ไม่ดึงคำขอลงทะเบียน/ประวัติเช็คชื่อ ดึงสรุป Meeting (ถ้ามีสิทธิ์) + ประกาศจากผู้ดูแลระบบแทน
export async function showAdminHome(body, { team, ageGroup = "", executive = false, staff = null }) {
  const id = ++requestId;
  body.innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  const today = todayBangkok();
  const [y, m, d] = today.split("-").map(Number);
  const trainsToday = (TEAM_TRAINING_WEEKDAYS[team] || []).includes(new Date(Date.UTC(y, m - 1, d)).getUTCDay());
  const todayOf = (name) => query(collection(db, name), where("team", "==", team), where("date", "==", today));
  const failures = [];
  // กราฟแนวโน้มใช้ attendance ย้อนหลัง 2 ช่วง (ปัจจุบัน + 30 วันก่อนหน้า) ของทั้งทีม แล้วกรองรุ่นอายุฝั่งหน้าเว็บ
  const [players, coaches, pending, sessions, attendance, plans, reports, injuries, history, meeting, staffExtras] = await Promise.all([
    safely(getDocs(query(collection(db, "players"), where("team", "==", team))), failures, "นักกีฬา"),
    safely(getDocs(query(collection(db, "coaches"), where("team", "==", team))), failures, "โค้ช"),
    executive || staff ? Promise.resolve([]) : safely(getDocs(query(collection(db, "coaches"), where("status", "==", "pending"))), failures, "คำขอลงทะเบียน"),
    safely(getDocs(todayOf("sessions")), failures, "รอบเช็คชื่อ"),
    safely(getDocs(todayOf("attendance")), failures, "เช็คชื่อ"),
    safely(getDocs(todayOf("trainingPlans")), failures, "แผนฝึก"),
    safely(getDocs(todayOf("trainingReports")), failures, "รายงานฝึก"),
    safely(getDocs(query(collection(db, "injuryReports"), where("team", "==", team))), failures, "รายงานบาดเจ็บ"),
    executive || staff ? Promise.resolve([]) : safely(getDocs(teamDateRangeQuery("attendance", team, addDaysToDate(today, -(TREND_DAYS * 2 - 1)), today)), failures, "ประวัติเช็คชื่อ"),
    executive || staff ? Promise.resolve("") : meetingCardHtml(team).catch((err) => (console.error(err), `<div class="card card-pad text-sm text-red-600">โหลดงานประชุมไม่สำเร็จ: ${escapeHtml(err.message)}</div>`)),
    staff ? loadStaffExtras(team, staff) : Promise.resolve(null)
  ]);
  if (id !== requestId) return; // เปิดหน้าอื่น/สลับทีมไปแล้ว
  const model = adminHomeModel({
    today,
    trainsToday,
    players: players ?? [],
    coaches: (coaches ?? []).filter((c) => c.role === "coach" && c.status === "approved"),
    sessions: sessions ?? [],
    attendance: attendance ?? [],
    plans: plans ?? [],
    reports: reports ?? [],
    injuries: injuries ?? [],
    pendingApprovals: (pending ?? []).length,
    ageGroup
  });
  const warn = failures.length ? `<div class="card card-pad text-sm text-amber-700">โหลดข้อมูลบางส่วนไม่สำเร็จ (${escapeHtml(failures.join(", "))}) ตัวเลขอาจไม่ครบ</div>` : "";
  if (executive) {
    // แถบทีม → การ์ดตัวเลข → ช่องข้อความจากผู้ดูแลระบบ (ผู้เรียกโหลดข้อความเข้าช่อง #exec-home-notes) → ต้องติดตาม → ปุ่มลัด
    body.innerHTML = `<div class="space-y-4">${warn}${execHomeHtml(model, { heroHtml: adminHeroHtml(model, team, teamLogoFallbackHtml(team)), afterTilesHtml: '<div id="exec-home-notes" class="space-y-3"></div>' })}</div>`;
    return;
  }
  if (staff) {
    const activePlayers = players ?? [];
    const tilesHtml = staffTilesHtml({
      playerCount: activePlayers.length,
      ageGroupCount: ageGroupsOf(activePlayers).length,
      coachCount: (coaches ?? []).filter((c) => c.role === "coach" && c.status === "approved").length,
      injured: model.summary.injured,
      meeting: staffExtras.meeting
    });
    const afterTilesHtml = staffExtras.announcementsHtml;
    body.innerHTML = `<div class="space-y-4">${warn}${adminHomeHtml(model, { team, logoHtml: teamLogoFallbackHtml(team), showApprovals: false, tilesHtml, afterTilesHtml })}</div>`;
    return;
  }
  const charts = adminChartsModel({ players: players ?? [], attendance: history ?? [], today, ageGroup });
  body.innerHTML = `<div class="space-y-4">${warn}${adminHomeHtml(model, { team, logoHtml: teamLogoFallbackHtml(team), showApprovals: true })}${adminChartsHtml(charts)}<div class="admin-meeting">${meeting}</div></div>`;
}

// ข้อมูลเฉพาะ Home ของทีมหลังบ้าน: สรุป Meeting (เมื่อมีสิทธิ์ meetings) + แถบประกาศจากผู้ดูแลระบบ — ส่วนไหนอ่านไม่สำเร็จแสดงข้อความเฉพาะส่วนนั้น
async function loadStaffExtras(team, { uid, canMeetings }) {
  const [meeting, announcements] = await Promise.all([
    canMeetings ? meetingSummary(team).catch((err) => (console.error(err), null)) : Promise.resolve(null),
    loadAnnouncements(uid).catch((err) => (console.error(err), err))
  ]);
  return {
    meeting,
    announcementsHtml: announcements instanceof Error ? errorBox("ประกาศ", announcements) : announcementsStripHtml(announcements.announcements, { seenMs: announcements.seenMs })
  };
}

// ปุ่มบนการ์ด (data-home-go) — go = "approvals" | "injury" | "dashboard" | "coaches" | "players" | "meeting" ผู้เรียกกำหนดว่าจะเปิดหน้าไหน
export function initAdminHome(body, go) {
  body.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-home-go]");
    if (btn) go(btn.dataset.homeGo);
  });
}
