// หน้าเลือกทีม: ดึงข้อมูลของวันนี้ทุกทีมมาเติมการ์ดโปสเตอร์และแถบสรุป — ตรรกะ/HTML อยู่ที่ team-picker.js
// อ่านส่วนไหนไม่สำเร็จ การ์ดของทีมนั้นก็ว่างไว้ (การ์ดยังกดเข้าทีมได้ตามปกติ ไม่ล้มทั้งหน้า)
import { collection, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { db } from "./firebase-init.js";
import { TEAM_TRAINING_WEEKDAYS, todayBangkok } from "./ui-utils.js";
import { pickerStatsHtml, pickerSummary, teamChipsHtml, teamPickerStats } from "./team-picker.js";

const docsOf = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

async function loadTeam(team, today) {
  const ofTeam = (name, ...more) => getDocs(query(collection(db, name), where("team", "==", team), ...more)).then(docsOf);
  const ofToday = (name) => ofTeam(name, where("date", "==", today));
  const [players, coaches, sessions, attendance, plans, reports, injuries] = await Promise.all([
    ofTeam("players"), ofTeam("coaches"), ofToday("sessions"), ofToday("attendance"), ofToday("trainingPlans"), ofToday("trainingReports"), ofTeam("injuryReports")
  ]);
  return { players, coaches, sessions, attendance, plans, reports, injuries };
}

// teams = รายชื่อทีม · grid = กล่องการ์ด (มี [data-team-meta] / [data-team-chips] ต่อทีม) · statsEl = แถบสรุป · isAdmin = แอดมินหลัก (เห็น/นับคำขอลงทะเบียน)
export async function fillTeamPicker({ teams, grid, statsEl, isAdmin }) {
  const today = todayBangkok();
  const [y, m, d] = today.split("-").map(Number);
  const weekday = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const pendingPromise = isAdmin ? getDocs(query(collection(db, "coaches"), where("status", "==", "pending"))).then(docsOf).catch((err) => (console.error(err), null)) : Promise.resolve(null);
  const [pending, ...loaded] = await Promise.all([pendingPromise, ...teams.map((t) => loadTeam(t, today).catch((err) => (console.error(err), null)))]);
  const showPending = isAdmin && pending !== null;

  const stats = teams.map((team, i) => {
    const data = loaded[i];
    const meta = grid.querySelector(`[data-team-meta="${CSS.escape(team)}"]`);
    const chips = grid.querySelector(`[data-team-chips="${CSS.escape(team)}"]`);
    if (!data) return null;
    const approvedCoaches = data.coaches.filter((c) => c.role === "coach" && c.status === "approved");
    const result = teamPickerStats({
      today,
      trainsToday: (TEAM_TRAINING_WEEKDAYS[team] || []).includes(weekday),
      players: data.players,
      coaches: approvedCoaches,
      sessions: data.sessions,
      attendance: data.attendance,
      plans: data.plans,
      reports: data.reports,
      injuries: data.injuries,
      pendingApprovals: (pending ?? []).filter((c) => c.team === team).length
    });
    if (meta) meta.textContent = `นักกีฬา ${data.players.length} คน · โค้ช ${approvedCoaches.length} คน`;
    if (chips) chips.innerHTML = teamChipsHtml(result, { showPending });
    return result;
  });
  if (statsEl) statsEl.innerHTML = stats.some(Boolean) ? pickerStatsHtml(pickerSummary(stats, (pending ?? []).length), { showPending }) : "";
}
