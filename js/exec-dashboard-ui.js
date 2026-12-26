// Dashboard ของผู้บริหารทีม: ผูก DOM + Firestore — ดึงเฉพาะข้อมูลของทีมนี้ (ตรรกะ/HTML อยู่ที่ exec-dashboard.js)
// ดึงส่วนไหนไม่สำเร็จก็นับเป็นข้อมูลว่างและบอกผู้ใช้ว่าบางส่วนโหลดไม่ได้ ไม่ล้มทั้งหน้า
// โหลดเป็น 2 จังหวะ: ข้อมูลเดือนนี้+เดือนก่อนขึ้นก่อน (การ์ด/สรุปเห็นทันที) แล้วค่อยดึงเช็คชื่อย้อนหลังอีก 4 เดือนมาเติมกราฟ 6 เดือน
import { collection, doc, getDoc, getDocs, query, where } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { db } from "./firebase-init.js";
import { escapeHtml, teamDateRangeQuery, teamLogoImg, thisMonthBangkok, todayBangkok } from "./ui-utils.js";
import { addDaysToDate, addMonthsToMonth } from "./coach-meetings.js";
import { execDashboardHtml, execDashboardModel, execTrendSixHtml, TREND_MONTHS } from "./exec-dashboard.js";
import { printSheet } from "./print-sheet.js";

const THAI_MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];

const docsOf = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
const safely = (promise, failures, what) => promise.then(docsOf).catch((err) => (console.error(err), failures.push(what), []));

// "2026-10" -> "ตุลาคม 2569"
export function thaiMonthLabel(month) {
  const [y, m] = month.split("-").map(Number);
  return `${THAI_MONTHS[m - 1]} ${y + 543}`;
}

// รอบทดสอบสมรรถภาพล่าสุดที่เปิดแล้ว — ใช้เลือกว่าจะดึงผลของรอบไหน (ตรรกะเดียวกับ fitnessProgress)
const latestStartedRound = (rounds, today) => rounds.filter((r) => r.openDate && r.openDate <= today).sort((a, b) => b.openDate.localeCompare(a.openDate))[0] || null;

export async function showExecDashboard(body, team) {
  body.innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  const today = todayBangkok();
  const month = thisMonthBangkok();
  const prevMonthStart = `${addMonthsToMonth(month, -1)}-01`;
  const failures = [];
  const [players, attendance, plans, reports, matches, injuries, rounds] = await Promise.all([
    safely(getDocs(query(collection(db, "players"), where("team", "==", team))), failures, "นักกีฬา"),
    safely(getDocs(teamDateRangeQuery("attendance", team, prevMonthStart, today)), failures, "เช็คชื่อ"),
    safely(getDocs(teamDateRangeQuery("trainingPlans", team, prevMonthStart, today)), failures, "แผนฝึก"),
    safely(getDocs(teamDateRangeQuery("trainingReports", team, prevMonthStart, today)), failures, "รายงานการฝึกซ้อม"),
    safely(getDocs(teamDateRangeQuery("matchReports", team, `${addMonthsToMonth(month, -(TREND_MONTHS - 1))}-01`, today)), failures, "ผลแข่งขัน"),
    safely(getDocs(query(collection(db, "injuryReports"), where("team", "==", team))), failures, "รายงานบาดเจ็บ"),
    safely(getDocs(collection(db, "fitnessRounds")), failures, "รอบทดสอบสมรรถภาพ")
  ]);
  const round = latestStartedRound(rounds, today);
  const fitnessResults = round ? await safely(getDocs(query(collection(db, "fitnessResults"), where("team", "==", team), where("roundId", "==", round.id))), failures, "ผลทดสอบสมรรถภาพ") : [];

  // วันเริ่มรอบที่ผู้ดูแลระบบตั้งไว้ (อ่านไม่ได้/ยังไม่ตั้ง = ใช้ค่าสำรองใน exec-config.js)
  const phaseStarts = await getDoc(doc(db, "curriculumSettings", "phases"))
    .then((snap) => (snap.exists() ? snap.data().starts : undefined))
    .catch((err) => (console.warn("อ่านวันเริ่มรอบไม่สำเร็จ:", err), undefined));

  const input = { today, players, plans, reports, matches, injuries, rounds, fitnessResults, phaseStarts };
  const warn = (list) => (list.length ? `<div class="card card-pad text-sm text-amber-700 mb-4">โหลดข้อมูลบางส่วนไม่สำเร็จ (${escapeHtml(list.join(", "))}) ตัวเลขที่เกี่ยวข้องอาจไม่ครบ</div>` : "");
  const opts = { team, teamLogo: teamLogoImg(team, "w-10 h-10 object-contain inline-block rounded"), monthLabel: thaiMonthLabel(month) };

  const model = execDashboardModel({ ...input, attendance });
  body.innerHTML = warn(failures) + execDashboardHtml(model, { ...opts, trendLoading: true });
  body.querySelector("#exec-pdf-btn")?.addEventListener("click", () => {
    // รายงาน PDF ต้องมีครบทุกรุ่น — กางส่วน "ดูอีก N รุ่น" ก่อนพิมพ์ แล้วพับคืน
    const more = body.querySelector(".exec-age-more");
    if (more && !more.open) {
      more.open = true;
      window.addEventListener("afterprint", () => (more.open = false), { once: true });
    }
    printSheet("size: A4 portrait; margin: 10mm;");
  });

  // จังหวะที่ 2: เช็คชื่อย้อนหลัง (ก่อนเดือนก่อน) เติมกราฟ 6 เดือน — ล้มเหลวก็เหลือกราฟเท่าที่มี ไม่กระทบการ์ด
  const olderStart = `${addMonthsToMonth(month, -(TREND_MONTHS - 1))}-01`;
  const olderEnd = addDaysToDate(prevMonthStart, -1);
  const olderFailures = [];
  const older = await safely(getDocs(teamDateRangeQuery("attendance", team, olderStart, olderEnd)), olderFailures, "เช็คชื่อย้อนหลัง");
  const trendEl = body.querySelector("#exec-trend6");
  if (!trendEl) return; // ผู้ใช้เปลี่ยนหน้าไปแล้ว
  const full = execDashboardModel({ ...input, attendance: [...older, ...attendance] });
  trendEl.innerHTML = execTrendSixHtml(full.trend6) + (olderFailures.length ? '<p class="admin-chart-sub">โหลดข้อมูลย้อนหลังไม่สำเร็จ กราฟอาจแสดงไม่ครบ 6 เดือน</p>' : "");
}
