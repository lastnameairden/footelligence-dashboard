import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { db, auth } from "./firebase-init.js";
import { icon } from "./icons.js";
import { injuryStatsHtml, injuryTrendHtml } from "./injury-stats-view.js";
import { normalizePermissions, staffCan } from "./staff-perms.js";
import { applyTeamTheme } from "./team-theme.js";
import { buildInjuryStats } from "./injury-form.js";
import { showExecDashboard } from "./exec-dashboard-ui.js";
import { ALL_SCHOOL_TOOLS, allSchoolToolLink } from "./admin-tools.js";
import { PICKER_LAST_KEY, pickerGreeting } from "./team-picker.js";
import { countActiveSevere } from "./admin-notifications.js";
import { fillTeamPicker } from "./team-picker-ui.js";
import {
  PERIOD_MODES,
  currentPeriodKey,
  formatDelta,
  monthShortLabel,
  monthlyCounts,
  periodFor,
  rowsInPeriod,
  shiftPeriodKey
} from "./injury-period.js";
import {
  applyDataLabels,
  computeAvgScore,
  isPlayerFullyEvaluated,
  teamIconBadge,
  teamLogoImg,
  TEAM_COLORS,
  isTrainingPlanLate,
  TRAINING_PLAN_LATE_WARNING_THRESHOLD,
  statCard,
  matchResultBadge,
  injurySeverityBadge,
  injuryStatusBadge,
  sendExecutiveNote,
  loadAdminNotifications,
  loadStaffNotifications,
  renderAdminNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  getCoachPlayerIds,
  ageGroupSortKey,
  ageGroupNumber,
  coachPositionLabel,
  escapeHtml,
  dateRangeQuery,
  monthQuery,
  todayBangkok,
  thisMonthBangkok,
  computeDailyAvgScores,
  buildAvgScoreSparklineSvg
} from "./ui-utils.js";

// สถานะที่นับว่า "มาซ้อม" ตาม legend ของ Logbook (A หรือค่าประเมิน 1-4)
const ATTENDED_CODES = new Set(["A", "1", "2", "3", "4"]);
const UNASSIGNED_TEAM = "ยังไม่ระบุทีม";
const TEAMS = ["KHAMPHEE FOOTBALL", "THAWEE SC", "THAMMASATHIT"];

// Dashboard หลักแสดงเฉพาะข้อมูลเดือนปัจจุบันเท่านั้น (เช็คชื่อ/รายงานการฝึกซ้อม/ผลการแข่งขัน/อาการบาดเจ็บ)
// ต้องการดูข้อมูลย้อนหลังเดือนอื่นให้ไปที่เมนู "พิมพ์สรุป Dashboard" ซึ่งมีตัวเลือกเดือนแยกต่างหากอยู่แล้ว
const CURRENT_MONTH_STR = thisMonthBangkok(); // "YYYY-MM"
function isInCurrentMonth(dateStr) {
  return (dateStr || "").startsWith(CURRENT_MONTH_STR);
}

const playersGroupsEl = document.getElementById("players-groups");
const attendanceGroupsEl = document.getElementById("attendance-groups");
const overviewCardsEl = document.getElementById("overview-cards");
const legacyTeamOverviewEl = document.getElementById("legacy-team-overview");
const allTeamsOverviewEl = document.getElementById("all-teams-overview");
const kpiCardsEl = document.getElementById("kpi-cards");
const teamCardsGridEl = document.getElementById("team-cards-grid");
const dashboardNotificationsListEl = document.getElementById("dashboard-notifications-list");
const scoreTrendValueEl = document.getElementById("score-trend-value");
const scoreTrendSparklineEl = document.getElementById("score-trend-sparkline");
const positionToggleWrap = document.getElementById("position-toggle-wrap");
const playerPositionToggleBtn = document.getElementById("player-position-toggle-btn");
const gkPositionToggleBtn = document.getElementById("gk-position-toggle-btn");
const playersPieTitleEl = document.getElementById("players-pie-title");
const attendanceBarsTitleEl = document.getElementById("attendance-bars-title");
const scoreBarsTitleEl = document.getElementById("score-bars-title");
const teamSummaryColGroupEl = document.getElementById("team-summary-col-group");
const teamSummaryBodyEl = document.getElementById("team-summary-body");
const teamSummaryTabsEl = document.getElementById("team-summary-tabs");
const teamSummaryPagination = document.getElementById("team-summary-pagination");
const statusEl = document.getElementById("status-message");
const loginGate = document.getElementById("login-gate");
const loginGateMessage = document.getElementById("login-gate-message");
const dashboardContent = document.getElementById("dashboard-content");
const execDashboardEl = document.getElementById("exec-dashboard");
const teamPickerSection = document.getElementById("team-picker-section");
const teamPickerBg = document.getElementById("team-picker-bg");
const teamPickerGreeting = document.getElementById("team-picker-greeting");
const teamPickerGrid = document.getElementById("team-picker-grid");
// ฝังในหน้าทีมของแอดมิน/ทีมหลังบ้าน (attendance.html เมนู Admin → Dashboard ของทีม): #embed=1&team=<ทีม> — ซ่อนหัว/ท้าย/ปุ่มกลับ (html.embedded)
// และอ่านทีมจาก hash ด้วย เพราะกรอบฝังใช้ query string แค่กันแคช (ปกติทีมมาจาก ?team=)
const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
if (hashParams.get("embed") === "1" && window.self !== window.top) document.documentElement.classList.add("embedded");
const urlTeam = () => new URLSearchParams(window.location.search).get("team") || hashParams.get("team");
const dashboardTeamHeading = document.getElementById("dashboard-team-heading");
const adminSearchBtn = document.getElementById("admin-search-btn");
const adminSearchPanel = document.getElementById("admin-search-panel");
const adminSearchInput = document.getElementById("admin-search-input");
const adminSearchDropdown = document.getElementById("admin-search-dropdown");
const ageProgressSection = document.getElementById("age-group-progress-section");
const ageProgressDateInput = document.getElementById("age-progress-date-input");
const ageProgressRefreshBtn = document.getElementById("age-progress-refresh-btn");
const ageProgressTableBody = document.getElementById("age-progress-table-body");
const ageProgressPie = document.getElementById("age-progress-pie");
const ageProgressLegend = document.getElementById("age-progress-legend");
const trainingReportsSection = document.getElementById("training-reports-section");
const trainingReportsBody = document.getElementById("training-reports-body");
const trainingReportsLocationHeader = document.getElementById("training-reports-location-header");
const trainingPlanSummaryTabs = document.getElementById("training-plan-summary-tabs");
const trainingPlanSummaryBody = document.getElementById("training-plan-summary-body");
const trainingPlanSummaryActionHeader = document.getElementById("training-plan-summary-action-header");
const trainingPlanSummaryPagination = document.getElementById("training-plan-summary-pagination");
const matchReportsStatCardsEl = document.getElementById("match-reports-stat-cards");
const dashboardMatchBody = document.getElementById("dashboard-match-body");
const dashboardMatchPagination = document.getElementById("dashboard-match-pagination");
const injuryReportsStatCardsEl = document.getElementById("injury-reports-stat-cards");
const injuryStatsPanelEl = document.getElementById("injury-stats-panel");
const injuryTrendEl = document.getElementById("injury-trend");
const injuryPeriodModeEl = document.getElementById("injury-period-mode");
const injuryPeriodPrevBtn = document.getElementById("injury-period-prev");
const injuryPeriodNextBtn = document.getElementById("injury-period-next");
const injuryPeriodLabelEl = document.getElementById("injury-period-label");
const dashboardInjuryBody = document.getElementById("dashboard-injury-body");
const dashboardInjuryPagination = document.getElementById("dashboard-injury-pagination");
const headerAttendanceLink = document.getElementById("header-attendance-link");
const dashboardBackLink = document.getElementById("dashboard-back-link");
const hamburgerBtn = document.getElementById("hamburger-btn");
const notificationBellBtn = document.getElementById("notification-bell-btn");
const notificationBadge = document.getElementById("notification-badge");
const notificationPanel = document.getElementById("notification-panel");
const notificationList = document.getElementById("notification-list");
const notificationRefreshBtn = document.getElementById("notification-refresh-btn");
const notificationMarkAllReadBtn = document.getElementById("notification-mark-all-read-btn");
const dashboardNotificationMarkAllReadBtn = document.getElementById("dashboard-notification-mark-all-read-btn");
const navDrawerOverlay = document.getElementById("nav-drawer-overlay");
const navDrawer = document.getElementById("nav-drawer");
const navDrawerCloseBtn = document.getElementById("nav-drawer-close-btn");
const navDrawerItems = document.getElementById("nav-drawer-items");
const navDrawerNameEl = document.getElementById("nav-drawer-name");
const navDrawerEmailEl = document.getElementById("nav-drawer-email");
const navDrawerRoleBadgeEl = document.getElementById("nav-drawer-role-badge");
const drawerLogoutBtn = document.getElementById("drawer-logout-btn");
const headerLogoutBtn = document.getElementById("header-logout-btn");

let currentViewerRole = null; // "admin" | "coach" | "executive" | "staff" (ทีมหลังบ้าน)
let currentStaffPerms = null; // สิทธิ์ของทีมหลังบ้าน (null = ไม่ใช่ทีมหลังบ้าน)
let currentAdminName = null;
let currentTrainingPlanRows = [];

let currentScopeTeam = null;
let currentTeamPlayers = [];
// สลับดู "ผู้เล่น" กับ "GK" ในภาพรวมของทีมที่เลือกอยู่ (ปุ่ม position-toggle) — เก็บพารามิเตอร์ล่าสุดไว้ใน
// scopedOverviewData เพื่อให้สลับปุ่มได้ทันทีโดยไม่ต้องโหลดข้อมูลจาก Firestore ใหม่
let currentDashboardPosition = "player";
let scopedOverviewData = null;

function setStatus(message, isError = false) {
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.className = isError
    ? "text-sm text-red-600"
    : "text-sm text-slate-500";
}

function showLoginGate(message) {
  loginGateMessage.textContent = message;
  loginGate.classList.remove("hidden");
  dashboardContent.classList.add("hidden");
  teamPickerSection.classList.add("hidden");
  headerAttendanceLink.classList.add("hidden");
  setStatus("");
}

// ---------- หน้าเลือกทีม (หน้าแรกของผู้ดูแลระบบ/ทีมหลังบ้าน) ----------
// พื้นหลัง: โลโก้เว็บแอปเรียงเป็นแถวเฉียงสลับฟันปลา สร้างให้พอดีขนาดจอ (container หมุน -24° ใหญ่ 150% ของจอ — ดู .team-picker-bg ใน styles.css)
const PICKER_BG_ROW_STEP = 96; // สูง 56 + ช่องว่าง 40
const PICKER_BG_COL_STEP = 112; // กว้าง 56 + ช่องว่าง 56
function buildTeamPickerBackground() {
  const rows = Math.min(24, Math.ceil((window.innerHeight * 1.5) / PICKER_BG_ROW_STEP) + 1);
  const cols = Math.min(36, Math.ceil((window.innerWidth * 1.5) / PICKER_BG_COL_STEP) + 2);
  const row = `<div class="team-picker-bg-row">${'<img src="./assets/logo.png" alt="" />'.repeat(cols)}</div>`;
  teamPickerBg.innerHTML = `<div class="team-picker-bg-rows">${row.repeat(rows)}</div>`;
}

// ทีมที่เปิดดูล่าสุดในเครื่องนี้ (ขึ้นป้าย "ดูล่าสุด" บนการ์ด) — อ่าน/เขียนไม่ได้ก็ข้ามไป
const readLastTeam = () => {
  try {
    return localStorage.getItem(PICKER_LAST_KEY);
  } catch {
    return null;
  }
};

function teamPickCardHtml(team) {
  const color = TEAM_COLORS[team] || "#0E6B52";
  // ทีมหลังบ้านและแอดมินหลักเข้าหน้าทีมแบบใหม่ (เมนู 9 รายการ; แอดมินดู/แก้ได้ครบ) — Dashboard ของทีมเปิดได้จากลิ้นชัก ☰ ของหน้าทีม
  const href =
    currentViewerRole === "staff"
      ? `./attendance.html#admin=team&team=${encodeURIComponent(team)}&as=staff`
      : currentViewerRole === "admin"
        ? `./attendance.html#admin=team&team=${encodeURIComponent(team)}&as=admin`
        : `/?team=${encodeURIComponent(team)}`;
  const last = readLastTeam() === team ? '<span class="team-pick-badge">ดูล่าสุด</span>' : "";
  return `<a class="team-pick-card" href="${href}" data-pick-team="${escapeHtml(team)}" style="--team-color:${color}">
    ${last}
    <span class="team-pick-logo-wrap">${teamLogoImg(team, "team-pick-logo")}</span>
    <span class="team-pick-name">${escapeHtml(team)}</span>
    <span class="team-pick-meta" data-team-meta="${escapeHtml(team)}"></span>
    <span class="team-pick-live" data-team-chips="${escapeHtml(team)}"></span>
  </a>`;
}

// สถานะของวันนี้ของทุกทีม + จำนวนนักกีฬา/โค้ช — โหลดทีหลังการ์ดขึ้นแล้ว อ่านไม่ได้ก็ปล่อยว่าง (ไม่ใช่ข้อมูลหลักของหน้า)
function fillTeamPickerCounts() {
  fillTeamPicker({ teams: TEAMS, grid: teamPickerGrid, statsEl: document.getElementById("team-picker-stats"), isAdmin: currentViewerRole === "admin" }).catch((err) => console.error(err));
}

// "ตั้งค่ารวมทั้ง 3 โรงเรียน" (เฉพาะแอดมินหลัก — ทีมหลังบ้านไม่เห็น): ทางเข้าหน้าเครื่องมือในมุมมองรวมทุกทีม ตั้งครั้งเดียวมีผลทุกโรงเรียน
function renderAllSchoolTools() {
  const box = document.getElementById("team-picker-tools");
  const show = currentViewerRole === "admin";
  box.classList.toggle("hidden", !show);
  box.innerHTML = show
    ? `<h3 class="team-picker-tools-title">ตั้งค่ารวมทั้ง 3 โรงเรียน</h3>
      <div class="team-picker-tools-grid">${ALL_SCHOOL_TOOLS.map(
        (t) => `<a class="team-tool-card" href="${allSchoolToolLink(t.feature)}">
          <span class="team-tool-name">${icon(t.icon)} ${escapeHtml(t.label)}</span>
          <span class="team-tool-hint">${escapeHtml(t.hint)}</span>
        </a>`
      ).join("")}</div>`
    : "";
}

function showTeamPicker(displayName) {
  hamburgerBtn.classList.add("hidden"); // หน้านี้ไม่มีอะไรในลิ้นชัก ☰ — ใช้ปุ่มออกจากระบบที่หัวหน้าแทน
  headerLogoutBtn.classList.remove("hidden");
  document.documentElement.classList.add("picker-on"); // หน้านี้มีลายโลโก้ของตัวเอง — ซ่อนลายพื้นหลังรวมของทุกหน้า
  dashboardContent.classList.add("hidden");
  dashboardBackLink.classList.add("hidden");
  teamPickerGreeting.textContent = pickerGreeting(displayName, todayBangkok());
  document.getElementById("team-picker-stats").innerHTML = "";
  teamPickerGrid.innerHTML = TEAMS.map(teamPickCardHtml).join("");
  teamPickerGrid.onclick = (e) => {
    const card = e.target.closest("[data-pick-team]");
    if (!card) return;
    try {
      localStorage.setItem(PICKER_LAST_KEY, card.dataset.pickTeam);
    } catch {
      /* บันทึกไม่ได้ก็ไม่เป็นไร */
    }
  };
  renderAllSchoolTools();
  buildTeamPickerBackground();
  teamPickerSection.classList.remove("hidden");
  setStatus("");
  fillTeamPickerCounts();
}

async function loadCollection(name) {
  const snapshot = await getDocs(collection(db, name));
  const docs = [];
  snapshot.forEach((docSnap) => docs.push({ id: docSnap.id, ...docSnap.data() }));
  return docs;
}

async function loadCollectionForTeam(name, team) {
  const snapshot = await getDocs(query(collection(db, name), where("team", "==", team)));
  const docs = [];
  snapshot.forEach((docSnap) => docs.push({ id: docSnap.id, ...docSnap.data() }));
  return docs;
}

// "team||ageGroup" -> ชื่อโค้ชหลักของรุ่นนั้น (เฉพาะ Head Coach / Assistant Coach เพราะเป็นตำแหน่งที่ผูกกับ
// รุ่นอายุเดียว ต่างจาก GK Coach/Fitness Coach ที่ดูแลหลายรุ่นพร้อมกันจึงไม่ถือเป็น "โค้ชประจำรุ่น" คนเดียว)
// Head Coach มีสิทธิ์เหนือกว่า Assistant Coach หากรุ่นเดียวกันมีทั้งคู่
function buildCoachNameByAgeGroup(coaches) {
  const map = new Map();
  for (const c of coaches) {
    if (!c.team || c.role !== "coach" || !Array.isArray(c.ageGroups)) continue;
    if (c.coachPosition !== "head_coach" && c.coachPosition !== "assistant_coach") continue;
    for (const ag of c.ageGroups) {
      const key = `${c.team}||${ag}`;
      if (c.coachPosition === "head_coach" || !map.has(key)) {
        map.set(key, c.name || c.email || "ไม่ระบุโค้ช");
      }
    }
  }
  return map;
}

// "team||ageGroup" -> ชื่อ GK Coach ที่ดูแลรุ่นนั้น (คู่กับ buildCoachNameByAgeGroup ด้านบนที่ดูแลเฉพาะ
// Head/Assistant Coach) ใช้แสดงโค้ชผู้รับผิดชอบของแถว GK แยกจากแถวผู้เล่นตำแหน่งอื่น
function buildGkCoachNameByAgeGroup(coaches) {
  const map = new Map();
  for (const c of coaches) {
    if (!c.team || c.role !== "coach" || c.coachPosition !== "gk_coach" || !Array.isArray(c.ageGroups)) continue;
    for (const ag of c.ageGroups) {
      map.set(`${c.team}||${ag}`, c.name || c.email || "ไม่ระบุโค้ช");
    }
  }
  return map;
}

// สร้างแถวสถิติแยกเป็นรายคนของโค้ชทุกคนทุกตำแหน่ง (ทีม + ตำแหน่ง + รุ่นอายุที่ดูแล + จำนวนนักกีฬา/% เข้าร่วม/
// คะแนนเฉลี่ยเฉพาะนักกีฬาที่ตัวเองดูแลจริงเท่านั้น ไม่ใช่รวมทั้งทีม) ใช้แสดงในตารางภาพรวม "ทุกทีม" แทนการรวม
// ทุกคนของทีมเป็นแถวเดียว — ใช้ getCoachPlayerIds (ตัวเดียวกับที่หน้ารายชื่อโค้ช/ความคืบหน้าการประเมินใช้) เพื่อ
// แยกผู้เล่นตำแหน่ง GK ออกจาก Head/Assistant Coach อย่างถูกต้อง (ไม่งั้น GK จะถูกนับซ้ำเป็นของ Head Coach
// และ GK Coach เองจะไม่มีแถวเลย) เรียงตามลำดับทีม (TEAMS) แล้วตามรุ่นอายุน้อยไปมากภายในทีมเดียวกัน
function buildCoachOverviewRows(coaches, playerGroups, attendanceRecords) {
  const rows = [];
  for (const c of coaches) {
    if (!c.team || c.role !== "coach") continue;
    const teamPlayers = playerGroups.get(c.team) || [];
    const myPlayerIds = getCoachPlayerIds(c, teamPlayers);
    const coachPlayers = teamPlayers.filter((p) => myPlayerIds.has(p.id));
    const totals = sumStats(computeAttendanceStats(coachPlayers, attendanceRecords));
    rows.push({
      team: c.team,
      coachName: c.name || c.email || "ไม่ระบุโค้ช",
      coachPosition: c.coachPosition,
      ageGroups: c.ageGroups || [],
      playerCount: coachPlayers.length,
      totals
    });
  }
  rows.sort((a, b) => {
    const teamDiff = TEAMS.indexOf(a.team) - TEAMS.indexOf(b.team);
    return teamDiff !== 0 ? teamDiff : ageGroupSortKey(a.ageGroups) - ageGroupSortKey(b.ageGroups);
  });
  return rows;
}

function groupByTeam(items) {
  const groups = new Map();
  for (const item of items) {
    const team = item.team || UNASSIGNED_TEAM;
    if (!groups.has(team)) groups.set(team, []);
    groups.get(team).push(item);
  }
  return groups;
}

function groupByAgeGroup(items) {
  const groups = new Map();
  for (const item of items) {
    const ageGroup = item.ageGroup || UNASSIGNED_AGE_GROUP;
    if (!groups.has(ageGroup)) groups.set(ageGroup, []);
    groups.get(ageGroup).push(item);
  }
  return new Map([...groups.entries()].sort((a, b) => ageGroupNumber(a[0]) - ageGroupNumber(b[0])));
}

// แสดงผู้เล่นทีละรุ่นอายุแทนการแสดงทั้งทีมรวมกันในตารางเดียว (ทีมหนึ่งมีผู้เล่นหลายสิบคนคละรุ่น ยาวเกินไป)
// คลิกปุ่มรุ่นอายุเพื่อสลับดูทีละรุ่น โดย default เลือกรุ่นที่น้อยที่สุดของทีมนั้นให้อัตโนมัติ
function renderPlayersGroups(playerGroups) {
  playersGroupsEl.innerHTML = "";
  if (playerGroups.size === 0) {
    playersGroupsEl.innerHTML = '<p class="text-slate-400 text-sm">ยังไม่มีข้อมูลผู้เล่นใน Firestore</p>';
    return;
  }
  for (const [team, teamPlayers] of playerGroups) {
    const ageGroupMap = groupByAgeGroup(teamPlayers);
    const ageGroupKeys = Array.from(ageGroupMap.keys());

    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <h3 class="section-title text-sm mb-2">${teamLogoImg(team)}${escapeHtml(team)}</h3>
      <div class="flex flex-wrap gap-2 mb-3"></div>
      <div class="card table-wrap">
        <table class="pro-table">
          <thead>
            <tr>
              <th>รหัสประจำตัว</th>
              <th>ชื่อเล่น</th>
              <th>ชื่อ-นามสกุล</th>
              <th>วันเกิด</th>
              <th>รุ่นอายุ</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
        <div class="pagination-controls hidden flex items-center justify-between gap-3 mt-3 text-sm"></div>
      </div>
    `;
    const tabsEl = wrapper.querySelector("div");
    const tbody = wrapper.querySelector("tbody");
    const table = createPaginatedTable({
      bodyEl: tbody,
      paginationEl: wrapper.querySelector(".pagination-controls"),
      colCount: 5,
      emptyText: "ไม่มีนักกีฬาในรุ่นนี้",
      noun: "คน",
      renderRow: (p) => `
        <tr>
          <td>${escapeHtml(p.number ?? "-")}</td>
          <td class="emphasis"><a href="./player.html#id=${p.id}" class="text-blue-600 hover:underline">${escapeHtml(p.nickname ?? "-")}</a></td>
          <td>${escapeHtml(p.fullName ?? "-")}</td>
          <td>${escapeHtml(p.birthday ?? "-")}</td>
          <td>${escapeHtml(p.ageGroup ?? "-")}</td>
        </tr>`
    });

    function showAgeGroup(ageGroup, btn) {
      for (const tabBtn of tabsEl.children) {
        tabBtn.classList.toggle("btn-primary", tabBtn === btn);
        tabBtn.classList.toggle("btn-secondary", tabBtn !== btn);
      }
      const groupPlayers = (ageGroupMap.get(ageGroup) || []).slice().sort((a, b) => (a.number ?? 0) - (b.number ?? 0));
      table.setRows(groupPlayers);
    }

    for (const ageGroup of ageGroupKeys) {
      const tabBtn = document.createElement("button");
      tabBtn.type = "button";
      tabBtn.className = "btn btn-secondary btn-sm";
      tabBtn.textContent = `${ageGroup} (${ageGroupMap.get(ageGroup).length})`;
      tabBtn.addEventListener("click", () => showAgeGroup(ageGroup, tabBtn));
      tabsEl.appendChild(tabBtn);
    }
    if (ageGroupKeys.length > 0) {
      showAgeGroup(ageGroupKeys[0], tabsEl.children[0]);
    }

    playersGroupsEl.appendChild(wrapper);
  }
}

function computeAttendanceStats(players, records) {
  const statsMap = new Map();
  for (const p of players) {
    statsMap.set(p.id, { nickname: p.nickname, attended: 0, missed: 0, total: 0, scoreSum: 0, scoreCount: 0 });
  }
  for (const r of records) {
    const stat = statsMap.get(r.playerId);
    if (!stat) continue;
    stat.total += 1;
    if (ATTENDED_CODES.has(String(r.status))) {
      stat.attended += 1;
    } else {
      stat.missed += 1;
    }
    const avgScore = computeAvgScore(r.scores);
    if (avgScore !== null) {
      stat.scoreSum += avgScore;
      stat.scoreCount += 1;
    }
  }
  return Array.from(statsMap.values());
}

function sumStats(statsArray) {
  return statsArray.reduce(
    (acc, s) => {
      acc.attended += s.attended;
      acc.missed += s.missed;
      acc.total += s.total;
      acc.scoreSum += s.scoreSum;
      acc.scoreCount += s.scoreCount;
      return acc;
    },
    { attended: 0, missed: 0, total: 0, scoreSum: 0, scoreCount: 0 }
  );
}

// รวมสถิติของแต่ละทีม (ต่อผู้เล่น + ผลรวมทั้งทีม) ไว้ที่เดียว ใช้ซ้ำได้ทั้งตารางละเอียดและภาพรวม
function computeTeamStats(playerGroups, attendanceRecords) {
  const result = new Map();
  for (const [team, players] of playerGroups) {
    const teamRecords = attendanceRecords.filter((r) => (r.team || UNASSIGNED_TEAM) === team);
    const stats = computeAttendanceStats(players, teamRecords);
    result.set(team, { stats, totals: sumStats(stats), playerCount: players.length });
  }
  return result;
}

// เหมือน computeTeamStats แต่แบ่งกลุ่มตามรุ่นอายุแทนทีม (ใช้ตอนดูข้อมูลทีมใดทีมหนึ่งโดยเฉพาะ เช่น
// หน้าจอของโค้ช/ผู้บริหารทีม — เพราะดูทีมเดียวอยู่แล้ว การแยกตามทีมซ้ำจึงไม่มีประโยชน์เท่าแยกตามรุ่นอายุ)
function computeAgeGroupStats(ageGroupGroups, attendanceRecords) {
  const result = new Map();
  for (const [ageGroup, groupPlayers] of ageGroupGroups) {
    const playerIds = new Set(groupPlayers.map((p) => p.id));
    const groupRecords = attendanceRecords.filter((r) => playerIds.has(r.playerId));
    const stats = computeAttendanceStats(groupPlayers, groupRecords);
    result.set(ageGroup, { stats, totals: sumStats(stats), playerCount: groupPlayers.length });
  }
  return result;
}

const CHART_PALETTE = ["#0f172a", "#10b981", "#f59e0b", "#3b82f6", "#ef4444", "#8b5cf6", "#14b8a6", "#f97316"];

function renderPlayersPie(playerGroups) {
  const pieEl = document.getElementById("players-pie");
  const legendEl = document.getElementById("players-pie-legend");
  const entries = Array.from(playerGroups.entries()).map(([team, list]) => ({ team, count: list.length }));
  const total = entries.reduce((sum, e) => sum + e.count, 0);

  if (total === 0) {
    pieEl.style.background = "conic-gradient(#e2e8f0 0% 100%)";
    legendEl.innerHTML = '<p class="text-slate-400">ไม่มีข้อมูล</p>';
    return;
  }

  // ใช้สีประจำทีม (TEAM_COLORS) เสมอเมื่อ label ตรงกับชื่อทีมที่รู้จัก เพื่อให้สีของแต่ละทีมคงที่ไม่ขึ้นกับลำดับ
  // ที่แสดงบนจอ — fallback กลับไปใช้ CHART_PALETTE ตามลำดับถ้าเป็นทีมที่ไม่รู้จัก (กันเคสข้อมูลตั้งชื่อทีมแปลกๆ)
  const colors = entries.map((e, i) => TEAM_COLORS[e.team] || CHART_PALETTE[i % CHART_PALETTE.length]);
  let acc = 0;
  const segments = entries.map((e, i) => {
    const percent = (e.count / total) * 100;
    const start = acc;
    acc += percent;
    return `${colors[i]} ${start}% ${acc}%`;
  });
  pieEl.style.background = `conic-gradient(${segments.join(", ")})`;
  legendEl.innerHTML = entries
    .map(
      (e, i) => `
      <div class="flex items-center gap-2">
        <span class="w-3 h-3 rounded-full inline-block" style="background:${colors[i]}"></span>
        <span class="text-slate-600">${escapeHtml(e.team)}: ${e.count} คน</span>
      </div>`
    )
    .join("");
}

function renderBarChart(containerId, entries, valueFormatter, maxValue) {
  const el = document.getElementById(containerId);
  if (entries.length === 0) {
    el.innerHTML = '<p class="text-slate-400 text-sm">ไม่มีข้อมูล</p>';
    return;
  }
  el.innerHTML = entries
    .map((e, i) => {
      const pct = maxValue > 0 ? Math.min((e.value / maxValue) * 100, 100) : 0;
      // label เป็นชื่อทีมตอนดูภาพรวมทุกทีม หรือชื่อรุ่นอายุตอนดูทีมเดียว — ใช้สีประจำทีมเมื่อ label ตรงกับทีมที่รู้จัก
      const color = TEAM_COLORS[e.label] || CHART_PALETTE[i % CHART_PALETTE.length];
      return `
      <div>
        <div class="flex justify-between text-xs text-slate-500 mb-1">
          <span>${e.label}</span>
          <span>${valueFormatter(e.value)}</span>
        </div>
        <div class="w-full bg-slate-100 rounded-full h-3">
          <div class="h-3 rounded-full" style="width:${pct}%; background:${color}"></div>
        </div>
      </div>`;
    })
    .join("");
}

// mode "team": ดูภาพรวมทุกทีม (ผู้ดูแลระบบเลือก "ทุกทีม") — สถิติรวม/พาย/กราฟแท่งด้านบนยังคงสรุปตามทีมเหมือน
//   เดิม (จาก groups/groupStats) แต่ตารางด้านล่างแยกเป็นรายคนของโค้ชแต่ละคน ไม่รวมเป็นแถวเดียวต่อทีม —
//   coachLookup คือ array จาก buildCoachOverviewRows (หนึ่งแถวต่อโค้ชหนึ่งคน พร้อมสถิติเฉพาะรุ่นที่ดูแล)
// mode "ageGroup": ดูข้อมูลทีมใดทีมหนึ่งโดยเฉพาะ (โค้ช/ผู้บริหารทีม/ผู้ดูแลระบบที่เลือกทีมเดียว) — แบ่งกลุ่ม
//   ตามรุ่นอายุแทน เพราะดูทีมเดียวอยู่แล้ว แบ่งตามทีมซ้ำไม่มีประโยชน์ coachLookup เป็นฟังก์ชัน (ageGroup) => coachName
//   เพื่อให้แต่ละแถวแสดงโค้ชประจำรุ่นนั้น ๆ ถูกต้อง (แต่ละรุ่นอาจมีโค้ชคนละคน)
// รวมสถิติของทุกกลุ่ม (ทีม หรือ รุ่นอายุ) เป็นภาพรวมเดียว — ใช้ทั้งกล่องสถิติเดิม (renderOverview) และการ์ด KPI
// ใหม่ของมุมมอง "ทุกทีม" (renderAllTeamsPanels) เพื่อไม่ให้ตัวเลขรวมสองจุดนี้เพี้ยนไปคนละทาง
function sumGroupStats(groupStats) {
  const overall = { players: 0, attended: 0, missed: 0, total: 0, scoreSum: 0, scoreCount: 0 };
  for (const [, { totals, playerCount }] of groupStats) {
    overall.players += playerCount;
    overall.attended += totals.attended;
    overall.missed += totals.missed;
    overall.total += totals.total;
    overall.scoreSum += totals.scoreSum;
    overall.scoreCount += totals.scoreCount;
  }
  overall.percent = overall.total > 0 ? Math.round((overall.attended / overall.total) * 100) : 0;
  overall.avgScore = overall.scoreCount > 0 ? overall.scoreSum / overall.scoreCount : null;
  return overall;
}

function renderOverview(groups, groupStats, mode, coachLookup) {
  const isAgeGroupMode = mode === "ageGroup";

  const overall = sumGroupStats(groupStats);
  const overallPercent = overall.percent;
  const overallAvgScore = overall.avgScore !== null ? overall.avgScore.toFixed(1) : "-";

  overviewCardsEl.innerHTML =
    statCard(isAgeGroupMode ? "จำนวนรุ่นทั้งหมด" : "จำนวนทีมทั้งหมด", groups.size) +
    statCard("จำนวนนักกีฬาทั้งหมด", overall.players) +
    statCard("% เข้าร่วมฝึกซ้อมรวม", `${overallPercent}%`) +
    statCard("คะแนนเฉลี่ยรวม", overallAvgScore);

  playersPieTitleEl.textContent = isAgeGroupMode ? "สัดส่วนนักกีฬาต่อรุ่น" : "สัดส่วนนักกีฬาต่อทีม";
  attendanceBarsTitleEl.textContent = isAgeGroupMode ? "% เข้าร่วมฝึกซ้อมแต่ละรุ่น" : "% เข้าร่วมฝึกซ้อมแต่ละทีม";
  scoreBarsTitleEl.textContent = isAgeGroupMode ? "คะแนนเฉลี่ยแต่ละรุ่น (เต็ม 4)" : "คะแนนเฉลี่ยแต่ละทีม (เต็ม 4)";
  // โหมดดูภาพรวมทุกทีม (มีแท็บเลือกทีมอยู่แล้ว) ไม่ต้องมีคอลัมน์ "ทีม" ซ้ำในตาราง เพราะแถวทั้งหมดในแท็บที่เลือก
  // เป็นทีมเดียวกันอยู่แล้ว จึงซ่อนคอลัมน์นี้ไปเลยแทนที่จะโชว์ชื่อทีมซ้ำทุกแถว — โหมดดูทีมเดียวยังต้องมี "รุ่นอายุ"
  // เพราะแต่ละแถวเป็นคนละรุ่นอายุกัน ไม่ซ้ำกัน
  teamSummaryColGroupEl.classList.toggle("hidden", !isAgeGroupMode);
  if (isAgeGroupMode) teamSummaryColGroupEl.textContent = "รุ่นอายุ";
  const teamSummaryColCount = isAgeGroupMode ? 5 : 4;

  renderPlayersPie(groups);
  renderBarChart(
    "attendance-bars",
    Array.from(groupStats.entries()).map(([key, { totals }]) => ({
      label: key,
      value: totals.total > 0 ? Math.round((totals.attended / totals.total) * 100) : 0
    })),
    (v) => `${v}%`,
    100
  );
  renderBarChart(
    "score-bars",
    Array.from(groupStats.entries()).map(([key, { totals }]) => ({
      label: key,
      value: totals.scoreCount > 0 ? totals.scoreSum / totals.scoreCount : 0
    })),
    (v) => v.toFixed(1),
    4
  );

  if (groupStats.size === 0) {
    teamSummaryTable.setRows([], teamSummaryColCount, "ยังไม่มีข้อมูล");
    return;
  }

  if (isAgeGroupMode) {
    // ดูทีมเดียวอยู่แล้ว (มาจาก URL) ไม่ต้องมีปุ่มเลือกทีมซ้ำ
    teamSummaryTabsEl.classList.add("hidden");
    teamSummaryTabsEl.innerHTML = "";
    const rows = Array.from(groupStats.entries()).map(([key, { totals, playerCount }]) => {
      const percent = totals.total > 0 ? Math.round((totals.attended / totals.total) * 100) : 0;
      const avgScore = totals.scoreCount > 0 ? (totals.scoreSum / totals.scoreCount).toFixed(1) : "-";
      const coachName = coachLookup(key) || "-";
      return {
        nameCell: `<td class="emphasis">${escapeHtml(key)}</td>`,
        subCell: `<td>${escapeHtml(coachName)}</td>`,
        playerCount,
        percent,
        avgScore
      };
    });
    teamSummaryTable.setRows(rows, 5);
  } else if (coachLookup.length === 0) {
    teamSummaryTabsEl.classList.add("hidden");
    teamSummaryTabsEl.innerHTML = "";
    teamSummaryTable.setRows([], teamSummaryColCount, "ยังไม่มีข้อมูลโค้ช");
  } else {
    // ดูภาพรวมทุกทีม — เลือกดูทีละทีมผ่านปุ่มแทนการแสดงโค้ชทุกทีมพร้อมกัน (ไม่งั้นตารางยาวเกินไปเมื่อมีหลายทีม
    // หลายโค้ช) โดย default เลือกทีมแรกตามลำดับ TEAMS ให้อัตโนมัติ
    const teamsPresent = Array.from(new Set(coachLookup.map((row) => row.team)));
    teamSummaryTabsEl.classList.remove("hidden");
    teamSummaryTabsEl.innerHTML = "";

    function showTeamRows(team, btn) {
      for (const tabBtn of teamSummaryTabsEl.children) {
        tabBtn.classList.toggle("btn-primary", tabBtn === btn);
        tabBtn.classList.toggle("btn-secondary", tabBtn !== btn);
      }
      const rows = coachLookup
        .filter((row) => row.team === team)
        .map((row) => {
          const percent = row.totals.total > 0 ? Math.round((row.totals.attended / row.totals.total) * 100) : 0;
          const avgScore = row.totals.scoreCount > 0 ? (row.totals.scoreSum / row.totals.scoreCount).toFixed(1) : "-";
          return {
            // ไม่ต้องมีคอลัมน์ทีมซ้ำ (ดูอยู่ในแท็บทีมเดียวกันหมดแล้ว) เริ่มตารางจากคอลัมน์โค้ชเลย
            nameCell: "",
            subCell: `<td class="emphasis">${escapeHtml(row.coachName)} — ${coachPositionLabel(row.coachPosition)} (${row.ageGroups.join(", ") || "-"})</td>`,
            playerCount: row.playerCount,
            percent,
            avgScore
          };
        });
      teamSummaryTable.setRows(rows, 4);
    }

    for (const team of teamsPresent) {
      const tabBtn = document.createElement("button");
      tabBtn.type = "button";
      tabBtn.className = "btn btn-secondary btn-sm";
      tabBtn.innerHTML = `${teamLogoImg(team)}${team}`;
      tabBtn.addEventListener("click", () => showTeamRows(team, tabBtn));
      teamSummaryTabsEl.appendChild(tabBtn);
    }
    showTeamRows(teamsPresent[0], teamSummaryTabsEl.children[0]);
  }
}

// ---------- มุมมอง "ทุกทีม": การ์ดตัวเลขสำคัญ + การ์ดทีม + การแจ้งเตือน + แนวโน้มคะแนน ----------
// (เลือกแนวทางนี้หลังเทียบ 2 mockup กับผู้ใช้แล้ว — ดู memory/บทสนทนาการปรับดีไซน์) แสดงเฉพาะตอนดูภาพรวมทุกทีม
// (scopeTeam ว่าง) เท่านั้น ตอนดูทีมเดียวยังใช้กล่องสถิติ+พาย+กราฟแท่งแบบเดิมใน #legacy-team-overview
function kpiTile({ iconName, label, value, unit, sub, danger = false }) {
  const cardStyle = danger ? "background:#fcebea;border-color:#f1c6c2" : "";
  return `
    <div class="card card-pad flex flex-col gap-2.5" style="${cardStyle}">
      <div class="icon-badge" style="background:${danger ? "#f6d8d5" : "var(--accent-tint)"};color:${danger ? "#b3281d" : "var(--accent)"}">${icon(iconName)}</div>
      <span class="text-xs text-slate-500">${label}</span>
      <span class="text-[1.7rem] font-bold leading-none" style="font-family:'Mitr',sans-serif;color:${danger ? "#b3281d" : "var(--text-1)"}">${value}${unit ? `<span class="text-sm font-semibold text-slate-400 ml-1">${unit}</span>` : ""}</span>
      ${sub ? `<span class="text-xs font-semibold" style="color:${danger ? "#b3281d" : "#94a3b8"}">${sub}</span>` : ""}
    </div>`;
}

function renderKpiCards({ overallPercent, overallAvgScore, pendingCount, severeInjuryCount }) {
  kpiCardsEl.innerHTML =
    kpiTile({
      iconName: "trending-up",
      label: "อัตราเข้าร่วมซ้อมเฉลี่ย (เดือนนี้)",
      value: `${overallPercent}%`
    }) +
    kpiTile({
      iconName: "check-circle",
      label: "คะแนนประเมินเฉลี่ย (เดือนนี้)",
      value: overallAvgScore,
      unit: "/4"
    }) +
    kpiTile({
      iconName: "clipboard-list",
      label: "รออนุมัติบัญชีโค้ช",
      value: pendingCount,
      unit: "คน",
      sub: pendingCount > 0 ? "รอการตรวจสอบ" : "ไม่มีรายการค้าง"
    }) +
    kpiTile({
      iconName: "alert-triangle",
      label: "บาดเจ็บระดับรุนแรงที่ยังไม่หาย",
      value: severeInjuryCount,
      unit: "คน",
      danger: severeInjuryCount > 0,
      sub: severeInjuryCount > 0 ? "ต้องติดตามอาการด่วน" : undefined
    });
}

// การ์ดของแต่ละทีม — โลโก้จริง + จำนวนนักกีฬา + % เข้าร่วมฝึกซ้อม + คะแนนเฉลี่ย พร้อมแถบความคืบหน้าสีประจำทีม
// (แทนที่พาย/กราฟแท่งของกล่องเดิมด้วยหน่วยที่อ่านเร็วกว่าเมื่อมีแค่ 3 ทีม — ดูรายละเอียดรายโค้ชต่อได้ที่ตารางด้านล่าง)
function renderTeamCards(groupStats) {
  const entries = Array.from(groupStats.entries());
  if (entries.length === 0) {
    teamCardsGridEl.innerHTML = '<p class="text-slate-400 text-sm">ยังไม่มีข้อมูลทีม</p>';
    return;
  }
  teamCardsGridEl.innerHTML = entries
    .map(([team, { totals, playerCount }]) => {
      const percent = totals.total > 0 ? Math.round((totals.attended / totals.total) * 100) : 0;
      const avgScore = totals.scoreCount > 0 ? (totals.scoreSum / totals.scoreCount).toFixed(1) : "-";
      const color = TEAM_COLORS[team] || "#0f172a";
      return `
        <a href="/?team=${encodeURIComponent(team)}" class="card card-pad flex flex-col gap-3 hover:shadow-md hover:ring-2 hover:ring-slate-900 transition">
          <div class="flex items-center gap-2.5">
            ${teamIconBadge(team, { large: false })}
            <span class="font-semibold text-sm flex-grow" style="font-family:'Mitr',sans-serif">${escapeHtml(team)}</span>
            <span class="text-slate-300">${icon("chevron-right")}</span>
          </div>
          <div class="flex items-center justify-between text-sm">
            <div class="flex flex-col">
              <span class="text-[11px] text-slate-400">นักกีฬา</span>
              <span class="font-bold" style="font-family:'Mitr',sans-serif">${playerCount} คน</span>
            </div>
            <div class="flex flex-col items-end">
              <span class="text-[11px] text-slate-400">เข้าร่วมเฉลี่ย</span>
              <span class="font-bold" style="font-family:'Mitr',sans-serif">${percent}%</span>
            </div>
            <div class="flex flex-col items-end">
              <span class="text-[11px] text-slate-400">คะแนนเฉลี่ย</span>
              <span class="font-bold" style="font-family:'Mitr',sans-serif">${avgScore}</span>
            </div>
          </div>
          <div class="h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div class="h-full rounded-full" style="width:${percent}%;background:${color}"></div>
          </div>
        </a>`;
    })
    .join("");
}

// เรียกจาก loadDashboard เฉพาะตอนดูภาพรวมทุกทีม (ไม่ await เพราะไม่ใช่ข้อมูลหลักของหน้า — ถ้าพังไม่ควรบล็อกส่วนอื่น
// เหมือน loadTrainingPlanSummary/loadMatchAndInjuryReports ด้านล่าง) ใช้ attendanceRecordsAllTime ที่โหลดมาแล้ว
// (ไม่กรองเดือนปัจจุบัน) มาคำนวณแนวโน้ม 30 วันแทนการ query ซ้ำ ส่วนการแจ้งเตือนใช้ชุดเดียวกับกระดิ่งบนหัว
// (refreshNotifications เก็บผลไว้ที่ currentNotifications) จึงไม่ต้อง query ซ้ำอีกรอบ
// นับจากรายงานบาดเจ็บโดยตรง ไม่พึ่งกระดิ่ง (กระดิ่งแยกรายการตามทีม และของทีมหลังบ้านไม่มีเรื่องบาดเจ็บ)
// อ่านไม่สำเร็จคืน "-" ไม่ใช่ 0 กันเข้าใจผิดว่าตรวจแล้วไม่มีคนเจ็บ
async function fetchSevereInjuryCount() {
  try {
    const snap = await getDocs(query(collection(db, "injuryReports"), where("severity", "==", "รุนแรง")));
    return countActiveSevere(snap.docs.map((d) => d.data()));
  } catch (err) {
    console.error(err);
    return "-";
  }
}

async function renderAllTeamsPanels(groupStats, attendanceRecordsAllTime) {
  const overall = sumGroupStats(groupStats);
  renderTeamCards(groupStats);

  const dailyAvgScores = computeDailyAvgScores(attendanceRecordsAllTime, 30);
  scoreTrendSparklineEl.innerHTML = buildAvgScoreSparklineSvg(dailyAvgScores);
  scoreTrendValueEl.textContent = dailyAvgScores.length > 0 ? dailyAvgScores[dailyAvgScores.length - 1].avg.toFixed(1) : "-";

  const severeInjuryPromise = fetchSevereInjuryCount();
  try {
    await refreshNotifications();
    const pendingCount = currentNotifications.find((n) => n.key === "pending_accounts")?.count ?? 0;
    renderKpiCards({
      overallPercent: overall.percent,
      overallAvgScore: overall.avgScore !== null ? overall.avgScore.toFixed(1) : "-",
      pendingCount,
      severeInjuryCount: await severeInjuryPromise
    });
  } catch (err) {
    console.error(err);
    dashboardNotificationsListEl.innerHTML = `<p class="text-red-600 text-sm text-center py-6">โหลดการแจ้งเตือนไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
    // โหลดแจ้งเตือนไม่สำเร็จ — ยังแสดงการ์ด KPI 2 ใบแรกได้ตามปกติ (ไม่ต้องพึ่งการแจ้งเตือน) ส่วนการ์ดรออนุมัติที่ต้องใช้
    // ตัวเลขจากการแจ้งเตือนแสดงเป็น "-" แทนเลข 0 ที่อาจทำให้เข้าใจผิดว่าตรวจสอบแล้วไม่มีจริง
    renderKpiCards({
      overallPercent: overall.percent,
      overallAvgScore: overall.avgScore !== null ? overall.avgScore.toFixed(1) : "-",
      pendingCount: "-",
      severeInjuryCount: await severeInjuryPromise
    });
  }
}

// แสดงสถิติการเข้าฝึกซ้อมทีละรุ่นอายุแทนการรวมทั้งทีมไว้ในตารางเดียว (เหมือนรายชื่อผู้เล่นด้านบน) — คลิกปุ่ม
// รุ่นอายุเพื่อสลับดูทีละรุ่น โดย default เลือกรุ่นที่น้อยที่สุดของทีมนั้นให้อัตโนมัติ
function renderAttendanceGroups(playerGroups, attendanceRecords) {
  attendanceGroupsEl.innerHTML = "";
  if (playerGroups.size === 0) {
    attendanceGroupsEl.innerHTML = '<p class="text-slate-400 text-sm">ยังไม่มีข้อมูลผู้เล่นใน Firestore</p>';
    return;
  }
  for (const [team, teamPlayers] of playerGroups) {
    const ageGroupStats = computeAgeGroupStats(groupByAgeGroup(teamPlayers), attendanceRecords);
    const ageGroupKeys = Array.from(ageGroupStats.keys());

    const wrapper = document.createElement("div");
    wrapper.innerHTML = `
      <h3 class="section-title text-sm mb-2">${teamLogoImg(team)}${escapeHtml(team)}</h3>
      <div class="flex flex-wrap gap-2 mb-3"></div>
      <div class="card table-wrap">
        <table class="pro-table">
          <thead>
            <tr>
              <th>ชื่อเล่น</th>
              <th>จำนวนครั้งที่บันทึก</th>
              <th>มาซ้อม</th>
              <th>ขาด/บาดเจ็บ/ลา</th>
              <th>% เข้าร่วม</th>
              <th>คะแนนเฉลี่ย</th>
            </tr>
          </thead>
          <tbody></tbody>
        </table>
        <div class="pagination-controls hidden flex items-center justify-between gap-3 mt-3 text-sm"></div>
      </div>
    `;
    const tabsEl = wrapper.querySelector("div");
    const tbody = wrapper.querySelector("tbody");
    const table = createPaginatedTable({
      bodyEl: tbody,
      paginationEl: wrapper.querySelector(".pagination-controls"),
      colCount: 6,
      emptyText: "ไม่มีนักกีฬาในรุ่นนี้",
      noun: "คน",
      renderRow: (s) => {
        const percent = s.total > 0 ? Math.round((s.attended / s.total) * 100) : 0;
        const avgScore = s.scoreCount > 0 ? (s.scoreSum / s.scoreCount).toFixed(1) : "-";
        return `
        <tr>
          <td class="emphasis">${escapeHtml(s.nickname ?? "-")}</td>
          <td>${s.total}</td>
          <td class="text-emerald-600 font-medium">${s.attended}</td>
          <td class="text-red-500 font-medium">${s.missed}</td>
          <td>${percent}%</td>
          <td>${avgScore}</td>
        </tr>`;
      }
    });

    function showAgeGroup(ageGroup, btn) {
      for (const tabBtn of tabsEl.children) {
        tabBtn.classList.toggle("btn-primary", tabBtn === btn);
        tabBtn.classList.toggle("btn-secondary", tabBtn !== btn);
      }
      const stats = ageGroupStats.get(ageGroup)?.stats ?? [];
      table.setRows(stats);
    }

    for (const ageGroup of ageGroupKeys) {
      const tabBtn = document.createElement("button");
      tabBtn.type = "button";
      tabBtn.className = "btn btn-secondary btn-sm";
      tabBtn.textContent = `${ageGroup} (${ageGroupStats.get(ageGroup).playerCount})`;
      tabBtn.addEventListener("click", () => showAgeGroup(ageGroup, tabBtn));
      tabsEl.appendChild(tabBtn);
    }
    if (ageGroupKeys.length > 0) {
      showAgeGroup(ageGroupKeys[0], tabsEl.children[0]);
    }

    attendanceGroupsEl.appendChild(wrapper);
  }
}

// ---------- ความคืบหน้าการประเมินรายวัน แยกตามรุ่นอายุ (เฉพาะตอนดูข้อมูลทีมใดทีมหนึ่ง) ----------
const AGE_PROGRESS_COLORS = {
  complete: "#10b981",
  partial: "#f59e0b",
  not_started: "#ef4444",
  no_training: "#94a3b8"
};
const AGE_PROGRESS_LABELS = {
  complete: "ประเมินครบแล้ว",
  partial: "ประเมินบางส่วน",
  not_started: "ยังไม่เริ่มประเมิน",
  no_training: "ไม่มีฝึกซ้อม / Match Day"
};
const UNASSIGNED_AGE_GROUP = "ไม่ระบุรุ่นอายุ";

async function loadAgeGroupProgress(team, dateStr) {
  ageProgressTableBody.innerHTML =
    '<tr><td colspan="5" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';

  const ageGroups = new Map();
  for (const p of currentTeamPlayers) {
    const ag = p.ageGroup || UNASSIGNED_AGE_GROUP;
    if (!ageGroups.has(ag)) ageGroups.set(ag, []);
    ageGroups.get(ag).push(p);
  }

  if (ageGroups.size === 0) {
    ageProgressTableBody.innerHTML =
      '<tr><td colspan="5" class="px-4 py-6 text-center text-slate-400">ยังไม่มีนักกีฬาในทีมนี้</td></tr>';
    renderAgeProgressPie([]);
    return;
  }

  const sessionSnap = await getDocs(
    query(collection(db, "sessions"), where("date", "==", dateStr), where("team", "==", team))
  );

  let noTraining = false;
  let matchDayGroups = new Set(); // รุ่นอายุที่มี Match Day ในวันนั้น — ไม่นับเป็นวันเช็คชื่อซ้อมของรุ่นนั้น
  let attendanceRecords = [];
  if (!sessionSnap.empty) {
    const sessionDoc = sessionSnap.docs[0];
    noTraining = !!sessionDoc.data().noTraining;
    matchDayGroups = new Set(sessionDoc.data().matchDayAgeGroups || []);
    if (!noTraining) {
      const attSnap = await getDocs(
        query(
          collection(db, "attendance"),
          where("sessionId", "==", sessionDoc.id),
          where("team", "==", team)
        )
      );
      attSnap.forEach((d) => attendanceRecords.push(d.data()));
    }
  }

  const rows = [];
  for (const [ageGroup, groupPlayers] of ageGroups) {
    if (noTraining) {
      rows.push({ ageGroup, totalPlayers: groupPlayers.length, evaluated: 0, noTraining: true, completedAt: null });
      continue;
    }
    if (matchDayGroups.has(ageGroup)) {
      rows.push({ ageGroup, totalPlayers: groupPlayers.length, evaluated: 0, noTraining: true, matchDay: true, completedAt: null });
      continue;
    }
    const evaluatedRecords = attendanceRecords.filter(
      (a) => isPlayerFullyEvaluated(a) && groupPlayers.some((p) => p.id === a.playerId)
    );
    let completedAt = null;
    if (groupPlayers.length > 0 && evaluatedRecords.length >= groupPlayers.length) {
      for (const a of evaluatedRecords) {
        if (a.updatedAt && typeof a.updatedAt.toDate === "function") {
          const t = a.updatedAt.toDate();
          if (!completedAt || t > completedAt) completedAt = t;
        }
      }
    }
    rows.push({ ageGroup, totalPlayers: groupPlayers.length, evaluated: evaluatedRecords.length, noTraining: false, completedAt });
  }

  rows.sort((a, b) => a.ageGroup.localeCompare(b.ageGroup));

  ageProgressTableBody.innerHTML = rows
    .map((r) => {
      const notEvaluated = Math.max(r.totalPlayers - r.evaluated, 0);
      if (r.noTraining) {
        return `
          <tr>
            <td class="emphasis">${escapeHtml(r.ageGroup)}</td>
            <td>${r.totalPlayers}</td>
            <td class="text-slate-400" colspan="2">${r.matchDay ? "Match Day" : "ไม่มีฝึกซ้อม"}</td>
            <td>-</td>
          </tr>`;
      }
      const completedAtText = r.completedAt
        ? r.completedAt.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }) + " น."
        : "-";
      return `
        <tr>
          <td class="emphasis">${escapeHtml(r.ageGroup)}</td>
          <td>${r.totalPlayers}</td>
          <td class="text-emerald-600 font-medium">${r.evaluated}</td>
          <td class="text-red-500 font-medium">${notEvaluated}</td>
          <td>${completedAtText}</td>
        </tr>`;
    })
    .join("");
  applyDataLabels(ageProgressTableBody);

  renderAgeProgressPie(rows);
}

function categorizeAgeProgress(r) {
  if (r.noTraining) return "no_training";
  if (r.totalPlayers === 0) return null;
  if (r.evaluated >= r.totalPlayers) return "complete";
  if (r.evaluated > 0) return "partial";
  return "not_started";
}

function renderAgeProgressPie(rows) {
  const counts = { complete: 0, partial: 0, not_started: 0, no_training: 0 };
  for (const r of rows) {
    const cat = categorizeAgeProgress(r);
    if (cat) counts[cat] += 1;
  }
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  if (total === 0) {
    ageProgressPie.style.background = "conic-gradient(#e2e8f0 0% 100%)";
    ageProgressLegend.innerHTML = '<p class="text-slate-400 text-center">ไม่มีข้อมูล</p>';
    return;
  }

  let acc = 0;
  const segments = [];
  for (const key of Object.keys(counts)) {
    if (counts[key] === 0) continue;
    const percent = (counts[key] / total) * 100;
    const start = acc;
    acc += percent;
    segments.push(`${AGE_PROGRESS_COLORS[key]} ${start}% ${acc}%`);
  }
  ageProgressPie.style.background = `conic-gradient(${segments.join(", ")})`;

  ageProgressLegend.innerHTML = Object.keys(counts)
    .filter((key) => counts[key] > 0)
    .map(
      (key) => `
      <div class="flex items-center gap-2">
        <span class="w-3 h-3 rounded-full inline-block" style="background:${AGE_PROGRESS_COLORS[key]}"></span>
        <span class="text-slate-600">${AGE_PROGRESS_LABELS[key]}: ${counts[key]} รุ่น</span>
      </div>`
    )
    .join("");
}

ageProgressRefreshBtn.addEventListener("click", () => {
  if (!currentScopeTeam || !ageProgressDateInput.value) return;
  loadAgeGroupProgress(currentScopeTeam, ageProgressDateInput.value);
});

// ---------- รายงานสถานะการฝึกซ้อมประจำวัน ส่งโดยโค้ช (เฉพาะตอนดูข้อมูลทีมใดทีมหนึ่ง) ----------
const PERIOD_TYPE_LABELS = { morning: "ซ้อมเช้า", evening: "ซ้อมเย็น" };

function formatReportPeriod(r) {
  if (!r.periodType) return "-";
  const label = r.periodType === "other" ? r.periodOtherText || "อื่นๆ" : PERIOD_TYPE_LABELS[r.periodType] || r.periodType;
  const timeRange = r.periodStartTime && r.periodEndTime ? `${r.periodStartTime} - ${r.periodEndTime} น.` : "";
  // ผลลัพธ์นี้ถูกใส่ลง innerHTML ตรงๆ (บรรทัด <td>${formatReportPeriod(r)}</td>) และ periodOtherText เป็นข้อความอิสระที่โค้ชพิมพ์เอง
  const safeLabel = escapeHtml(label);
  return timeRange ? `${safeLabel} (${escapeHtml(timeRange)})` : safeLabel;
}

function formatReportAttended(r) {
  const autoTag = r.autoFromNoTraining
    ? ' <span class="text-xs text-slate-400">(ซิงก์จากวันไม่มีฝึกซ้อม)</span>'
    : "";
  if (r.attended === true) return `<span class="badge badge-success">มีการซ้อม</span>${autoTag}`;
  if (r.attended === false) return `<span class="badge badge-warning">ไม่มีการซ้อม</span>${autoTag}`;
  return '<span class="text-slate-400">-</span>';
}

// พิกัด GPS บันทึกไว้เบื้องหลังเพื่อให้ผู้ดูแลระบบ/ผู้บริหารทีมตรวจสอบเท่านั้น
// บัญชีโค้ชห้ามเห็นคอลัมน์นี้เด็ดขาด (ทั้งหัวตารางและลิงก์แผนที่ในแต่ละแถว)
async function loadTrainingReports(team) {
  const showLocation = currentViewerRole !== "coach";
  trainingReportsLocationHeader.classList.toggle("hidden", !showLocation);
  const colCount = showLocation ? 7 : 6;

  trainingReportsBody.innerHTML =
    `<tr><td colspan="${colCount}" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>`;

  // Dashboard แสดงเฉพาะเดือนปัจจุบัน จึงดึงเฉพาะเดือนนี้ที่ query เลย (ไม่ต้องดึงประวัติทุกเดือนมากรองทีหลัง)
  const snap = await getDocs(monthQuery("trainingReports", team, CURRENT_MONTH_STR));
  const allReports = [];
  snap.forEach((d) => allReports.push({ id: d.id, ...d.data() }));
  // Dashboard หลักแสดงเฉพาะเดือนปัจจุบัน — ดูข้อมูลย้อนหลังได้ที่เมนู "พิมพ์สรุป Dashboard" แทน
  const reports = allReports.filter((r) => isInCurrentMonth(r.date));
  reports.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  if (reports.length === 0) {
    trainingReportsBody.innerHTML =
      `<tr><td colspan="${colCount}" class="px-4 py-6 text-center text-slate-400">ยังไม่มีรายงานจากโค้ชในเดือนนี้</td></tr>`;
    return;
  }

  trainingReportsBody.innerHTML = reports
    .map((r) => {
      const postedAt =
        r.updatedAt && typeof r.updatedAt.toDate === "function"
          ? r.updatedAt.toDate().toLocaleString("th-TH", { dateStyle: "short", timeStyle: "short" })
          : "-";
      const mapCell = showLocation
        ? `<td>${
            r.location
              ? `<a href="https://www.google.com/maps?q=${r.location.lat},${r.location.lng}" target="_blank" rel="noopener" class="text-blue-600 underline">ดูแผนที่</a>`
              : "-"
          }</td>`
        : "";
      return `
        <tr>
          <td class="emphasis">${escapeHtml(r.date ?? "-")}</td>
          <td>${escapeHtml(r.coachName ?? "-")}</td>
          <td>${formatReportPeriod(r)}</td>
          <td>${formatReportAttended(r)}</td>
          <td>${escapeHtml(r.notes ?? "-")}</td>
          <td>${postedAt}</td>
          ${mapCell}
        </tr>`;
    })
    .join("");
  applyDataLabels(trainingReportsBody);
}

// ตัวช่วย pagination แบบใช้ซ้ำได้สำหรับตารางยาวในหน้า Dashboard (10 แถว/หน้า) — เก็บ rows เต็มไว้ภายใน,
// renderRow(row, absoluteIndex) รับ index สัมบูรณ์ (ไม่ใช่ index ในหน้านั้น) เผื่อผูกกับปุ่ม action ที่ต้องอ้างอิง
// แถวในอาร์เรย์เต็ม (เช่น data-send-coach-index ของสรุปแผนการฝึกซ้อม)
function createPaginatedTable({ bodyEl, paginationEl, pageSize = 10, colCount: initialColCount = 1, emptyText, renderRow, noun }) {
  let rows = [];
  let page = 1;
  let colCount = initialColCount;

  function render() {
    if (rows.length === 0) {
      bodyEl.innerHTML = `<tr><td colspan="${colCount}" class="px-4 py-6 text-center text-slate-400">${emptyText}</td></tr>`;
      paginationEl.classList.add("hidden");
      return;
    }

    const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
    page = Math.min(Math.max(page, 1), totalPages);
    const start = (page - 1) * pageSize;
    const pageRows = rows.slice(start, start + pageSize);

    bodyEl.innerHTML = pageRows.map((r, i) => renderRow(r, start + i)).join("");
    applyDataLabels(bodyEl);

    if (totalPages <= 1) {
      paginationEl.classList.add("hidden");
      return;
    }
    paginationEl.classList.remove("hidden");
    paginationEl.innerHTML = "";
    const prevBtn = document.createElement("button");
    prevBtn.type = "button";
    prevBtn.className = "btn btn-secondary btn-sm";
    prevBtn.textContent = "‹ ก่อนหน้า";
    prevBtn.disabled = page <= 1;
    prevBtn.addEventListener("click", () => {
      page -= 1;
      render();
    });
    const pageLabel = document.createElement("span");
    pageLabel.className = "text-slate-500";
    pageLabel.textContent = `หน้า ${page} จาก ${totalPages} (ทั้งหมด ${rows.length} ${noun})`;
    const nextBtn = document.createElement("button");
    nextBtn.type = "button";
    nextBtn.className = "btn btn-secondary btn-sm";
    nextBtn.textContent = "ถัดไป ›";
    nextBtn.disabled = page >= totalPages;
    nextBtn.addEventListener("click", () => {
      page += 1;
      render();
    });
    paginationEl.appendChild(prevBtn);
    paginationEl.appendChild(pageLabel);
    paginationEl.appendChild(nextBtn);
  }

  return {
    setRows(newRows, newColCount, newEmptyText) {
      rows = newRows;
      if (newColCount !== undefined) colCount = newColCount;
      if (newEmptyText !== undefined) emptyText = newEmptyText;
      page = 1;
      render();
    }
  };
}

// แถวที่ normalize แล้วจาก renderOverview ทั้ง 2 รูปแบบ (โหมดรุ่นอายุของทีมเดียว / โหมดโค้ชรายคนทุกทีม) ให้เข้า
// รูปเดียวกันก่อนส่งเข้า renderRow เพราะคอลัมน์แรก-สอง (ชื่อ/โค้ช) มีเนื้อหาต่างกันตามโหมด แต่ 3 คอลัมน์หลังเหมือนกัน
const teamSummaryTable = createPaginatedTable({
  bodyEl: teamSummaryBodyEl,
  paginationEl: teamSummaryPagination,
  colCount: 5,
  emptyText: "ยังไม่มีข้อมูล",
  noun: "รายการ",
  renderRow: (row) => `
        <tr>
          ${row.nameCell}
          ${row.subCell}
          <td>${row.playerCount}</td>
          <td>${row.percent}%</td>
          <td>${row.avgScore}</td>
        </tr>`
});

const trainingPlanSummaryTable = createPaginatedTable({
  bodyEl: trainingPlanSummaryBody,
  paginationEl: trainingPlanSummaryPagination,
  emptyText: "ยังไม่มีการส่งแผนการฝึกซ้อมในเดือนนี้",
  noun: "รายการ",
  renderRow: (r, i) => {
    const onTime = r.total - r.late;
    const needsImprovement = r.late > TRAINING_PLAN_LATE_WARNING_THRESHOLD;
    const statusBadge = needsImprovement
      ? '<span class="badge badge-danger">⚠️ ต้องปรับปรุง</span>'
      : '<span class="badge badge-success">ปกติ</span>';
    const actionCell = currentViewerRole === "admin"
      ? `<td><button type="button" class="btn btn-secondary btn-sm" data-send-coach-index="${i}">📤 แจ้ง</button></td>`
      : "";
    return `
        <tr>
          <td class="emphasis">${escapeHtml(r.coachName)}</td>
          <td>${r.total}</td>
          <td class="text-emerald-600 font-medium">${onTime}</td>
          <td class="text-red-500 font-medium">${r.late}</td>
          <td>${statusBadge}</td>
          ${actionCell}
        </tr>`;
  }
});

const dashboardMatchTable = createPaginatedTable({
  bodyEl: dashboardMatchBody,
  paginationEl: dashboardMatchPagination,
  colCount: 8,
  emptyText: "ยังไม่มีรายการแข่งขัน",
  noun: "รายการ",
  renderRow: (m) => `
        <tr>
          <td class="emphasis">${teamLogoImg(m.team)}${escapeHtml(m.team ?? "-")}</td>
          <td>${escapeHtml(m.date ?? "-")}</td>
          <td>${escapeHtml(m.opponent ?? "-")}</td>
          <td>${escapeHtml(m.competitionType ?? "-")}</td>
          <td>${escapeHtml(m.ageGroup ?? "-")}</td>
          <td>${matchResultBadge(m.result)}</td>
          <td class="emphasis">${m.scoreUs} - ${m.scoreThem}</td>
          <td>${escapeHtml(m.competition ?? "-")}</td>
        </tr>`
});

const dashboardInjuryTable = createPaginatedTable({
  bodyEl: dashboardInjuryBody,
  paginationEl: dashboardInjuryPagination,
  colCount: 8,
  emptyText: "ไม่มีรายงานอาการบาดเจ็บ",
  noun: "รายการ",
  renderRow: (inj) => `
        <tr>
          <td class="emphasis">${teamLogoImg(inj.team)}${escapeHtml(inj.team ?? "-")}</td>
          <td>${escapeHtml(inj.date ?? "-")}</td>
          <td class="emphasis">${escapeHtml(inj.playerName ?? "-")}</td>
          <td>${escapeHtml(inj.ageGroup ?? "-")}</td>
          <td>${escapeHtml(inj.description ?? "-")}</td>
          <td>${injurySeverityBadge(inj.severity)}</td>
          <td>${injuryStatusBadge(inj.status)}</td>
          <td>${escapeHtml(inj.expectedReturn ?? "-")}</td>
        </tr>`
});

// scopeTeam: null = ผู้ดูแลระบบ เห็นทุกทีม / string = โค้ช เห็นเฉพาะทีมตัวเอง
// ---------- สรุปการส่งแผนการฝึกซ้อมรายวัน (ภาพรวมทุกโค้ช เพื่อจับตาดูโค้ชที่ส่งสายบ่อย) ----------
async function loadTrainingPlanSummary(scopeTeam) {
  const isAdminViewer = currentViewerRole === "admin";
  trainingPlanSummaryActionHeader.classList.toggle("hidden", !isAdminViewer);
  const colCount = isAdminViewer ? 6 : 5;

  trainingPlanSummaryBody.innerHTML =
    `<tr><td colspan="${colCount}" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>`;

  const snap = await getDocs(monthQuery("trainingPlans", scopeTeam, thisMonthBangkok()));
  const plans = [];
  snap.forEach((d) => plans.push(d.data()));

  const thisMonth = thisMonthBangkok(); // "YYYY-MM"
  const monthPlans = plans.filter((p) => (p.date || "").startsWith(thisMonth));

  // จัดกลุ่มตามโค้ช+ทีม (กันชื่อโค้ชซ้ำกันคนละทีม) เพราะเป้าหมายคือดูมาตรฐานการส่งของโค้ชแต่ละคน ไม่ใช่ทีม
  const groups = new Map();
  for (const p of monthPlans) {
    const key = `${p.coachName ?? "-"}__${p.team ?? "-"}`;
    if (!groups.has(key)) {
      groups.set(key, { coachName: p.coachName ?? "-", team: p.team ?? "-", total: 0, late: 0 });
    }
    const g = groups.get(key);
    g.total += 1;
    if (isTrainingPlanLate(p)) g.late += 1;
  }
  const allRows = Array.from(groups.values());

  if (scopeTeam) {
    // ดูทีมเดียวอยู่แล้ว (มี scopeTeam) ไม่ต้องมีแท็บเลือกทีมซ้ำ
    trainingPlanSummaryTabs.classList.add("hidden");
    trainingPlanSummaryTabs.innerHTML = "";
    const rows = allRows.sort((a, b) => b.late - a.late);
    currentTrainingPlanRows = rows;
    trainingPlanSummaryTable.setRows(rows, colCount);
    return;
  }

  // ดูภาพรวมทุกทีม — เลือกดูทีละทีมผ่านแท็บแบบเดียวกับ "ภาพรวมทุกทีม" ด้านบน (ไม่รวมเป็นตารางเดียวปนกันอีกต่อไป)
  // ใช้ทีมจาก TEAMS ทั้งหมดเสมอ (ไม่ใช่แค่ทีมที่มีข้อมูล) เพื่อให้เห็นได้ว่าทีมไหน "ยังไม่ส่งอะไรเลยทั้งเดือน" ด้วย
  trainingPlanSummaryTabs.classList.remove("hidden");
  trainingPlanSummaryTabs.innerHTML = "";

  function showTeamRows(team, btn) {
    for (const tabBtn of trainingPlanSummaryTabs.children) {
      tabBtn.classList.toggle("btn-primary", tabBtn === btn);
      tabBtn.classList.toggle("btn-secondary", tabBtn !== btn);
    }
    const rows = allRows.filter((r) => r.team === team).sort((a, b) => b.late - a.late);
    currentTrainingPlanRows = rows;
    trainingPlanSummaryTable.setRows(rows, colCount);
  }

  for (const team of TEAMS) {
    const tabBtn = document.createElement("button");
    tabBtn.type = "button";
    tabBtn.className = "btn btn-secondary btn-sm";
    tabBtn.innerHTML = `${teamLogoImg(team)}${team}`;
    tabBtn.addEventListener("click", () => showTeamRows(team, tabBtn));
    trainingPlanSummaryTabs.appendChild(tabBtn);
  }
  showTeamRows(TEAMS[0], trainingPlanSummaryTabs.children[0]);
}

// แจ้งผู้บริหารทีมว่าโค้ชคนนี้ส่งแผนสายเกินเกณฑ์ (ปุ่มนี้แสดงเฉพาะผู้ดูแลระบบ) — ใช้ event delegation
// เพราะแถวถูกสร้างใหม่ทุกครั้งที่โหลดข้อมูล
trainingPlanSummaryBody.addEventListener("click", async (e) => {
  const btn = e.target.closest("[data-send-coach-index]");
  if (!btn) return;
  const r = currentTrainingPlanRows[Number(btn.dataset.sendCoachIndex)];
  if (!r) return;
  const onTime = r.total - r.late;
  const defaultMessage = `โค้ช ${r.coachName} (ทีม ${r.team}) ส่งแผนการฝึกซ้อมสาย ${r.late} ครั้งจากทั้งหมด ${r.total} ครั้งในเดือนนี้ (ตรงเวลา ${onTime} ครั้ง) ควรพูดคุยเรื่องมาตรฐานการส่งแผน`;
  const message = prompt("ข้อความที่จะส่งถึงผู้บริหารทีม:", defaultMessage);
  if (message === null || !message.trim()) return;
  try {
    await sendExecutiveNote({
      team: r.team,
      type: "coach",
      refId: null,
      refLabel: r.coachName,
      message: message.trim(),
      createdBy: currentAdminName
    });
    alert("ส่งข้อความถึงผู้บริหารทีมแล้ว ✓");
  } catch (err) {
    console.error(err);
    alert("ส่งไม่สำเร็จ: " + err.message);
  }
});

// ---------- รายงานผลการแข่งขัน + รายงานอาการบาดเจ็บ (ภาพรวมทุกทีม หรือทีมที่เลือก) ----------
async function loadMatchAndInjuryReports(scopeTeam) {
  matchReportsStatCardsEl.innerHTML = "";
  dashboardMatchBody.innerHTML =
    '<tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';
  const matchSnap = await getDocs(monthQuery("matchReports", scopeTeam, CURRENT_MONTH_STR));

  // ผลการแข่งขันแสดงเฉพาะเดือนปัจจุบัน — ดูข้อมูลย้อนหลังได้ที่เมนู "พิมพ์สรุป Dashboard" แทน (ส่วนอาการบาดเจ็บเลือกช่วงเวลาได้เอง ดู loadInjuryReports)
  const matches = [];
  matchSnap.forEach((d) => matches.push(d.data()));
  const monthMatches = matches.filter((m) => isInCurrentMonth(m.date));
  monthMatches.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  const winCount = monthMatches.filter((m) => m.result === "ชนะ").length;
  const loseCount = monthMatches.filter((m) => m.result === "แพ้").length;
  const drawCount = monthMatches.filter((m) => m.result === "เสมอ").length;

  matchReportsStatCardsEl.innerHTML =
    statCard("แข่งทั้งหมด", monthMatches.length) +
    statCard("ชนะ", winCount) +
    statCard("แพ้", loseCount) +
    statCard("เสมอ", drawCount);

  dashboardMatchTable.setRows(monthMatches);

  loadInjuryReports(scopeTeam);
}

// ---------- รายงานอาการบาดเจ็บ: เลือกช่วงเวลา เดือน/เทอม/ปีการศึกษา (ตรรกะล้วนอยู่ที่ injury-period.js) ----------
let injuryPeriodMode = "month";
let injuryPeriodKey = currentPeriodKey("month", todayBangkok());
let injuryScopeTeam = null;
let injuryLoadToken = 0; // กดเลื่อนช่วงรัวๆ — ใช้เฉพาะผลของการโหลดล่าสุด

const INJURY_DELTA_TONE_CLASS = { good: "text-emerald-600", bad: "text-red-600", neutral: "text-slate-400" };
const injuryDeltaHint = (current, previous) => {
  const d = formatDelta(current, previous, { lowerIsBetter: true });
  return `<p class="text-xs ${INJURY_DELTA_TONE_CLASS[d.tone]}">${d.text}</p>`;
};

function renderInjuryPeriodControls(period) {
  injuryPeriodModeEl.innerHTML = "";
  for (const m of PERIOD_MODES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = m.label;
    btn.className = "segmented-btn" + (m.key === injuryPeriodMode ? " active" : "");
    btn.addEventListener("click", () => {
      if (m.key === injuryPeriodMode) return;
      injuryPeriodMode = m.key;
      injuryPeriodKey = currentPeriodKey(m.key, todayBangkok());
      loadInjuryReports(injuryScopeTeam);
    });
    injuryPeriodModeEl.appendChild(btn);
  }
  const latest = injuryPeriodKey === currentPeriodKey(injuryPeriodMode, todayBangkok());
  injuryPeriodNextBtn.disabled = latest;
  injuryPeriodNextBtn.classList.toggle("opacity-40", latest);
  const range = period.months.length > 1 ? `${monthShortLabel(period.startMonth)} ${period.startMonth.slice(0, 4)} – ${monthShortLabel(period.endMonth)} ${period.endMonth.slice(0, 4)}` : "";
  const ongoing = latest && period.months.length > 1 ? " · ข้อมูลถึงวันนี้" : "";
  injuryPeriodLabelEl.textContent = `${period.label}${range ? ` (${range})` : ""}${ongoing} · เทียบกับช่วงก่อนหน้า`;
}

injuryPeriodPrevBtn.addEventListener("click", () => {
  injuryPeriodKey = shiftPeriodKey(injuryPeriodMode, injuryPeriodKey, -1);
  loadInjuryReports(injuryScopeTeam);
});
injuryPeriodNextBtn.addEventListener("click", () => {
  if (injuryPeriodNextBtn.disabled) return;
  injuryPeriodKey = shiftPeriodKey(injuryPeriodMode, injuryPeriodKey, 1);
  loadInjuryReports(injuryScopeTeam);
});

async function loadInjuryReports(scopeTeam) {
  injuryScopeTeam = scopeTeam;
  const token = ++injuryLoadToken;
  const period = periodFor(injuryPeriodMode, injuryPeriodKey);
  const previous = periodFor(injuryPeriodMode, shiftPeriodKey(injuryPeriodMode, injuryPeriodKey, -1));
  renderInjuryPeriodControls(period);
  injuryReportsStatCardsEl.innerHTML = "";
  injuryTrendEl.innerHTML = "";
  injuryStatsPanelEl.innerHTML = "";
  dashboardInjuryBody.innerHTML =
    '<tr><td colspan="8" class="px-4 py-6 text-center text-slate-400">กำลังโหลด...</td></tr>';

  // ดึงครั้งเดียวครอบทั้งช่วงที่เลือกและช่วงก่อนหน้า (ใช้เทียบ) แล้วแยกฝั่ง client
  let all;
  try {
    const snap = await getDocs(dateRangeQuery("injuryReports", scopeTeam, previous.start, period.end));
    all = [];
    snap.forEach((d) => all.push(d.data()));
  } catch (err) {
    console.error(err);
    if (token === injuryLoadToken) {
      dashboardInjuryBody.innerHTML = `<tr><td colspan="8" class="px-4 py-6 text-center text-red-600">โหลดรายงานบาดเจ็บไม่สำเร็จ: ${escapeHtml(err.message)}</td></tr>`;
    }
    return;
  }
  if (token !== injuryLoadToken) return;

  const rows = rowsInPeriod(all, period).sort((a, b) => (b.date || "").localeCompare(a.date || ""));
  const prevRows = rowsInPeriod(all, previous);
  const stats = buildInjuryStats(rows);
  const prevStats = buildInjuryStats(prevRows);
  const hasPrev = prevRows.length > 0;
  const severe = rows.filter((i) => i.severity === "รุนแรง").length;
  const prevSevere = prevRows.filter((i) => i.severity === "รุนแรง").length;
  const avgText = stats.avgDaysOut === null ? "-" : `${Math.round(stats.avgDaysOut * 10) / 10}<span class="text-sm font-normal text-slate-500"> วัน</span>`;

  injuryReportsStatCardsEl.innerHTML =
    statCard("รายการทั้งหมด", rows.length, injuryDeltaHint(rows.length, hasPrev ? prevRows.length : null)) +
    statCard("ยังไม่หาย", stats.active, '<p class="text-xs text-slate-400">ณ ตอนนี้</p>') +
    statCard("รุนแรง", severe, injuryDeltaHint(severe, hasPrev ? prevSevere : null)) +
    statCard("หยุดซ้อมเฉลี่ย", avgText, injuryDeltaHint(stats.avgDaysOut, prevStats.avgDaysOut));
  injuryTrendEl.innerHTML = period.months.length > 1 ? injuryTrendHtml(monthlyCounts(rows, period.months), monthShortLabel) : "";
  injuryStatsPanelEl.innerHTML = injuryStatsHtml(rows, { summaryCards: false });

  dashboardInjuryTable.setRows(rows);
}

// วาดภาพรวมของทีมที่เลือกอยู่ (การ์ดสรุป/พาย/กราฟแท่ง/ตาราง) เฉพาะตำแหน่งที่เลือก ("player" = ทุกตำแหน่ง
// ยกเว้น GK, "gk" = เฉพาะผู้รักษาประตู) เรียกซ้ำได้ทันทีตอนคลิกปุ่มสลับโดยไม่ต้องโหลดข้อมูลจาก Firestore ใหม่
function renderScopedTeamOverviewForPosition(position) {
  if (!scopedOverviewData) return;
  currentDashboardPosition = position;
  const { scopeTeam, players, attendanceRecords, coachNameByAgeGroup, gkCoachNameByAgeGroup } = scopedOverviewData;
  const filteredPlayers = players.filter((p) => (p.position === "GK") === (position === "gk"));
  const ageGroupGroups = groupByAgeGroup(filteredPlayers);
  const ageGroupStats = computeAgeGroupStats(ageGroupGroups, attendanceRecords);
  const lookup = position === "gk" ? gkCoachNameByAgeGroup : coachNameByAgeGroup;
  renderOverview(ageGroupGroups, ageGroupStats, "ageGroup", (ageGroup) => lookup.get(`${scopeTeam}||${ageGroup}`));

  playerPositionToggleBtn.classList.toggle("btn-primary", position === "player");
  playerPositionToggleBtn.classList.toggle("btn-secondary", position !== "player");
  gkPositionToggleBtn.classList.toggle("btn-primary", position === "gk");
  gkPositionToggleBtn.classList.toggle("btn-secondary", position !== "gk");
}

playerPositionToggleBtn.addEventListener("click", () => renderScopedTeamOverviewForPosition("player"));
gkPositionToggleBtn.addEventListener("click", () => renderScopedTeamOverviewForPosition("gk"));

// เลื่อนไปยัง section ที่ระบุใน URL hash โดยตรง (เช่น มาจากลิงก์แจ้งเตือน index.html?team=__ALL__#training-plan-summary-section)
// เพื่อให้ผู้ดูแลระบบดำเนินการต่อจากที่คลิกแจ้งเตือนได้เลย ไม่ต้องไล่หา section เอง — เรียกตอน dashboardContent
// ถูกเอา class hidden ออกแล้วเสมอ (ผู้เรียกทุกจุดเปิดให้เห็นก่อนค่อยเรียก loadDashboard) จึงเลื่อนได้ทันที
function scrollToHashTarget() {
  const targetId = window.location.hash.replace(/^#/, "");
  if (!targetId) return;
  const el = document.getElementById(targetId);
  if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
}

async function loadDashboard(scopeTeam) {
  try {
    setStatus("กำลังโหลดข้อมูล...");
    scrollToHashTarget();
    currentScopeTeam = scopeTeam;
    const [players, attendanceRecordsAllTime, coaches] = await Promise.all([
      scopeTeam ? loadCollectionForTeam("players", scopeTeam) : loadCollection("players"),
      scopeTeam ? loadCollectionForTeam("attendance", scopeTeam) : loadCollection("attendance"),
      // โค้ชอ่านบัญชีได้เฉพาะทีมตัวเอง (firestore.rules) จึงต้องกรอง team เมื่อดูทีมเดียว
      scopeTeam ? loadCollectionForTeam("coaches", scopeTeam) : loadCollection("coaches")
    ]);
    // Dashboard หลักแสดงเฉพาะเดือนปัจจุบัน — ดูข้อมูลย้อนหลังได้ที่เมนู "พิมพ์สรุป Dashboard" แทน
    const attendanceRecords = attendanceRecordsAllTime.filter((r) => isInCurrentMonth(r.date));
    currentTeamPlayers = scopeTeam ? players : [];
    const coachNameByAgeGroup = buildCoachNameByAgeGroup(coaches);
    const playerGroups = groupByTeam(players);
    const teamStats = computeTeamStats(playerGroups, attendanceRecords);

    // มุมมอง "ทุกทีม" ใช้การ์ด KPI/การ์ดทีมแบบใหม่ (#all-teams-overview) ส่วนดูทีมเดียวยังใช้กล่องสถิติ+พาย+
    // กราฟแท่งแบบเดิม (#legacy-team-overview) — สลับให้ตรงกับ branch ด้านล่างเสมอ
    allTeamsOverviewEl.classList.toggle("hidden", !!scopeTeam);
    legacyTeamOverviewEl.classList.toggle("hidden", !scopeTeam);

    if (scopeTeam) {
      // ดูข้อมูลทีมเดียวอยู่แล้ว (โค้ช/ผู้บริหารทีม/ผู้ดูแลระบบที่เลือกทีมเดียว) — ภาพรวมด้านบนแบ่งตาม
      // รุ่นอายุแทนทีม เพื่อให้เห็นข้อมูลที่ใช้ได้จริงมากกว่าการแยกตามทีมซึ่งมีทีมเดียวอยู่แล้ว พร้อมปุ่มสลับดู
      // "ผู้เล่น" กับ "GK" เพราะมีโค้ชดูแลคนละคน (GK Coach ดูแลผู้รักษาประตูแยกจาก Head/Assistant Coach)
      const gkCoachNameByAgeGroup = buildGkCoachNameByAgeGroup(coaches);
      positionToggleWrap.classList.remove("hidden");
      scopedOverviewData = { scopeTeam, players, attendanceRecords, coachNameByAgeGroup, gkCoachNameByAgeGroup };
      renderScopedTeamOverviewForPosition(currentDashboardPosition);
    } else {
      positionToggleWrap.classList.add("hidden");
      scopedOverviewData = null;
      const coachOverviewRows = buildCoachOverviewRows(coaches, playerGroups, attendanceRecords);
      renderOverview(playerGroups, teamStats, "team", coachOverviewRows);
      // ไม่ await: เป็นข้อมูลเสริม (การ์ดทีม/แจ้งเตือน/แนวโน้ม) ไม่ใช่ข้อมูลหลักของหน้า พังแล้วไม่ควรบล็อกส่วนอื่น
      // (เหมือน loadTrainingPlanSummary/loadMatchAndInjuryReports ด้านล่าง)
      renderAllTeamsPanels(teamStats, attendanceRecordsAllTime);
    }
    renderPlayersGroups(playerGroups);
    renderAttendanceGroups(playerGroups, attendanceRecords);
    setStatus(`โหลดข้อมูลสำเร็จ • ผู้เล่น ${players.length} คน • ${playerGroups.size} ทีม`);

    loadTrainingPlanSummary(scopeTeam);
    loadMatchAndInjuryReports(scopeTeam);

    ageProgressSection.classList.toggle("hidden", !scopeTeam);
    trainingReportsSection.classList.toggle("hidden", !scopeTeam);
    if (scopeTeam) {
      if (!ageProgressDateInput.value) {
        ageProgressDateInput.value = todayBangkok();
      }
      await loadAgeGroupProgress(scopeTeam, ageProgressDateInput.value);
      await loadTrainingReports(scopeTeam);
    }
  } catch (err) {
    console.error(err);
    setStatus(
      "โหลดข้อมูลไม่สำเร็จ: " + err.message + " (ตรวจสอบ firebase-config.js และ Firestore Rules)",
      true
    );
  }
}

// ---------- ผู้ดูแลระบบ: ค้นหาชื่อโค้ช/นักกีฬาแบบพิมพ์แล้วเห็นผลทันที (จากหน้าภาพรวมทุกทีม) ----------
// โหลด coaches/players ทั้งหมดครั้งเดียวตอนพิมพ์ครั้งแรก (cache ไว้ใน memory) แทนการ query ทุกครั้งที่พิมพ์
// เพราะ Firestore rules ให้ isAdmin() อ่านได้ไม่จำกัดอยู่แล้ว และจำนวนเอกสารทั้งระบบไม่มากพอจะโหลดทั้งก้อนได้สบาย
let adminSearchCoaches = null;
let adminSearchPlayers = null;

async function ensureAdminSearchData() {
  if (adminSearchCoaches && adminSearchPlayers) return;
  const [coachSnap, playerSnap] = await Promise.all([
    getDocs(collection(db, "coaches")),
    getDocs(collection(db, "players"))
  ]);
  adminSearchCoaches = [];
  coachSnap.forEach((d) => adminSearchCoaches.push({ id: d.id, ...d.data() }));
  adminSearchPlayers = [];
  playerSnap.forEach((d) => adminSearchPlayers.push({ id: d.id, ...d.data() }));
}

function adminSearchResultItem({ emoji, title, subtitle, href }) {
  const item = document.createElement("div");
  item.className = "block px-3 py-2 hover:bg-slate-50 cursor-pointer";
  item.innerHTML = `
    <p class="text-sm font-medium text-slate-900">${emoji} ${title}</p>
    <p class="text-xs text-slate-500">${subtitle}</p>
  `;
  // ใช้ mousedown แทน click เพื่อให้ทำงานก่อน blur ของช่องค้นหาซ่อน dropdown ทิ้ง (แบบเดียวกับ
  // match-lineup-search ในหน้าเช็คชื่อ)
  item.addEventListener("mousedown", (e) => {
    e.preventDefault();
    window.location.href = href;
  });
  return item;
}

function renderAdminSearchDropdown(searchText) {
  const keyword = searchText.trim().toLowerCase();
  if (!keyword) {
    adminSearchDropdown.classList.add("hidden");
    adminSearchDropdown.innerHTML = "";
    return;
  }

  const matchedCoaches = (adminSearchCoaches || [])
    .filter((c) => c.role !== "admin" && (c.name ?? "").toLowerCase().includes(keyword))
    .slice(0, 8);
  const matchedPlayers = (adminSearchPlayers || [])
    .filter(
      (p) => (p.nickname ?? "").toLowerCase().includes(keyword) || (p.fullName ?? "").toLowerCase().includes(keyword)
    )
    .slice(0, 8);

  adminSearchDropdown.innerHTML = "";
  if (matchedCoaches.length === 0 && matchedPlayers.length === 0) {
    adminSearchDropdown.innerHTML = '<p class="text-sm text-slate-400 px-3 py-3">ไม่พบผลลัพธ์</p>';
    adminSearchDropdown.classList.remove("hidden");
    return;
  }

  for (const c of matchedCoaches) {
    const roleLabel = c.role === "executive" ? "ผู้บริหารทีม" : "โค้ช";
    const ageGroupsText = c.ageGroups?.length ? ` • ${c.ageGroups.join(", ")}` : "";
    adminSearchDropdown.appendChild(
      adminSearchResultItem({
        emoji: "👤",
        title: c.name ?? "-",
        subtitle: `${roleLabel} • ${c.team ?? "ยังไม่ระบุทีม"}${ageGroupsText}`,
        href: `./attendance.html#admin=coach&id=${c.id}`
      })
    );
  }
  for (const p of matchedPlayers) {
    adminSearchDropdown.appendChild(
      adminSearchResultItem({
        emoji: "⚽",
        title: p.nickname ?? p.fullName ?? "-",
        subtitle: `นักกีฬา • ${p.team ?? "-"} • ${p.ageGroup ?? "-"}`,
        href: `./player.html#id=${p.id}`
      })
    );
  }
  adminSearchDropdown.classList.remove("hidden");
}

adminSearchInput.addEventListener("input", async () => {
  await ensureAdminSearchData();
  renderAdminSearchDropdown(adminSearchInput.value);
});

// ปุ่ม 🔍 ข้างกระดิ่ง เปิด/ปิด panel ค้นหาแบบเดียวกับ panel การแจ้งเตือน — โฟกัสช่องพิมพ์ให้อัตโนมัติตอนเปิด
adminSearchBtn.addEventListener("click", async () => {
  const opening = adminSearchPanel.classList.contains("hidden");
  adminSearchPanel.classList.toggle("hidden", !opening);
  if (opening) {
    await ensureAdminSearchData();
    renderAdminSearchDropdown(adminSearchInput.value);
    adminSearchInput.focus();
  }
});
document.addEventListener("click", (e) => {
  if (adminSearchPanel.classList.contains("hidden")) return;
  if (adminSearchPanel.contains(e.target) || adminSearchBtn.contains(e.target)) return;
  adminSearchPanel.classList.add("hidden");
});

// ---------- เมนูนำทางแบบเลื่อน (Hamburger Drawer) — เหมือนกับใน attendance.html ----------
function openDrawer() {
  navDrawerOverlay.classList.remove("hidden");
  navDrawer.classList.remove("nav-drawer-hidden");
}

function closeDrawer() {
  navDrawer.classList.add("nav-drawer-hidden");
  navDrawerOverlay.classList.add("hidden");
}

hamburgerBtn.addEventListener("click", openDrawer);
navDrawerCloseBtn.addEventListener("click", closeDrawer);
navDrawerOverlay.addEventListener("click", closeDrawer);

// ---------- การแจ้งเตือน (เฉพาะผู้ดูแลระบบ — โค้ช/ผู้บริหารทีมมีปุ่มกระดิ่งแต่ยังไม่เปิดใช้งาน) ----------
let currentNotifications = [];

// วาดผลลงทั้งกระดิ่งบนหัว (notificationList) และการ์ดแจ้งเตือนในภาพรวมทุกทีม (dashboardNotificationsListEl) เสมอ
// จากข้อมูลชุดเดียวกัน — วาดลง element ที่สองแบบไม่มีอันตรายแม้กำลังถูกซ่อนอยู่ (ดูทีมเดียว/ยังไม่โหลด Dashboard)
async function refreshNotifications() {
  if (currentViewerRole !== "admin" && currentViewerRole !== "staff") return;
  notificationList.innerHTML = '<p class="text-slate-400 text-sm text-center py-6">กำลังโหลด...</p>';
  try {
    currentNotifications = await (currentViewerRole === "staff" ? loadStaffNotifications() : loadAdminNotifications());
    renderAdminNotifications(notificationList, currentNotifications);
    renderAdminNotifications(dashboardNotificationsListEl, currentNotifications);
    const unreadCount = currentNotifications.filter((n) => !n.read).length;
    notificationBadge.classList.toggle("hidden", unreadCount === 0);
  } catch (err) {
    console.error(err);
    const message = `<p class="text-red-600 text-sm text-center py-6">โหลดการแจ้งเตือนไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
    notificationList.innerHTML = message;
    dashboardNotificationsListEl.innerHTML = message;
  }
}

// คลิกปุ่ม "ทำเครื่องหมายว่าอ่านแล้ว" ไม่ว่าจะคลิกจากกระดิ่งบนหัวหรือการ์ดแจ้งเตือนในภาพรวมทุกทีม (ทั้งสองจุดใช้
// currentNotifications ชุดเดียวกัน จึง index ตรงกัน) — ใช้ฟังก์ชันเดียวกันกันตรรกะเพี้ยนไปคนละทางถ้าแก้แยกกัน
async function handleMarkReadClick(e) {
  const btn = e.target.closest("[data-mark-read-index]");
  if (!btn) return;
  e.preventDefault();
  e.stopPropagation();
  const n = currentNotifications[Number(btn.dataset.markReadIndex)];
  if (!n) return;
  try {
    await markNotificationRead(n.key, n.detail, n.local);
    refreshNotifications();
  } catch (err) {
    console.error(err);
    alert("ทำเครื่องหมายว่าอ่านแล้วไม่สำเร็จ: " + err.message);
  }
}

notificationBellBtn.addEventListener("click", () => {
  const opening = notificationPanel.classList.contains("hidden");
  notificationPanel.classList.toggle("hidden", !opening);
  if (opening) refreshNotifications();
});
notificationRefreshBtn.addEventListener("click", refreshNotifications);

// "อ่านทั้งหมด" ในกระดิ่งบนหัวและการ์ดแจ้งเตือนในภาพรวมทุกทีม ใช้ currentNotifications ชุดเดียวกัน จึงทำเครื่องหมาย
// ตามชุดที่โหลดล่าสุดได้เลยไม่ว่ากดจากจุดไหน — ปิดปุ่มระหว่างเขียน กันกดซ้ำระหว่างที่ยังเขียน Firestore ไม่เสร็จ
async function handleMarkAllReadClick(btn) {
  if (currentNotifications.every((n) => n.read)) return;
  btn.disabled = true;
  try {
    await markAllNotificationsRead(currentNotifications);
    await refreshNotifications();
  } catch (err) {
    console.error(err);
    alert("ทำเครื่องหมายว่าอ่านทั้งหมดไม่สำเร็จ: " + err.message);
  } finally {
    btn.disabled = false;
  }
}
notificationMarkAllReadBtn.addEventListener("click", () => handleMarkAllReadClick(notificationMarkAllReadBtn));
dashboardNotificationMarkAllReadBtn.addEventListener("click", () => handleMarkAllReadClick(dashboardNotificationMarkAllReadBtn));

// คลิกปุ่ม "✓" ในรายการเพื่อทำเครื่องหมายว่าอ่านแล้วทีละรายการ (event delegation เพราะรายการถูกสร้างใหม่
// ทุกครั้งที่โหลดข้อมูล) กันไม่ให้คลิกไปโดนลิงก์ที่ห่ออยู่ด้วย (preventDefault + stopPropagation)
notificationList.addEventListener("click", handleMarkReadClick);
dashboardNotificationsListEl.addEventListener("click", handleMarkReadClick);
document.addEventListener("click", (e) => {
  if (notificationPanel.classList.contains("hidden")) return;
  if (notificationPanel.contains(e.target) || notificationBellBtn.contains(e.target)) return;
  notificationPanel.classList.add("hidden");
});
drawerLogoutBtn.addEventListener("click", () => {
  closeDrawer();
  signOut(auth);
});
headerLogoutBtn.addEventListener("click", () => signOut(auth));

function drawerItem(iconHtml, label, href) {
  const a = document.createElement("a");
  a.href = href;
  a.className = "drawer-item";
  a.innerHTML = `<span class="drawer-item-icon">${iconHtml}</span><span>${label}</span>`;
  return a;
}

function drawerSectionLabel(text) {
  const div = document.createElement("div");
  div.className = "drawer-section-label";
  div.textContent = text;
  return div;
}

function drawerDivider() {
  const div = document.createElement("div");
  div.className = "drawer-divider";
  return div;
}

// เนื้อหาเมนูปรับตามบทบาท — ผู้ดูแลระบบเห็นลิงก์ตรงไปยังเครื่องมือแต่ละอย่างในหน้าเช็คชื่อ (ผ่าน
// ?admin=... deep link กันไม่ให้วน redirect กลับมาหน้านี้) โค้ช/ผู้บริหารทีมเห็นแค่ทางกลับไปหน้าหลักของตัวเอง
function renderDrawerItems() {
  navDrawerItems.innerHTML = "";

  if (currentViewerRole === "admin" || currentViewerRole === "staff") {
    // เครื่องมือผู้ดูแลทั้งหมดอยู่ในเมนู Admin/Tools ของหน้าทีมแล้ว — ลิ้นชักนี้เหลือแค่ทางกลับหน้าทีม/เปลี่ยนทีม
    // (ใช้ URL hash เพราะเซิร์ฟเวอร์ทดสอบในเครื่อง redirect "attendance.html" แล้วตัด query string ทิ้งแต่ไม่ตัด hash)
    // ถ้าอยู่ที่หน้าเลือกทีม (ไม่มี ?team= ที่ตรงชื่อทีมจริง) ไม่ต้องมีปุ่มเหล่านี้ เพราะกดแล้วไม่มีประโยชน์
    const as = currentViewerRole === "admin" ? "admin" : "staff";
    const teamFromUrl = urlTeam();
    if (teamFromUrl && TEAMS.includes(teamFromUrl)) {
      navDrawerItems.appendChild(drawerSectionLabel(currentViewerRole === "admin" ? "ผู้ดูแลระบบ" : "ทีมหลังบ้าน"));
      navDrawerItems.appendChild(drawerItem(icon("users"), "กลับหน้าทีม", `./attendance.html#admin=team&team=${encodeURIComponent(teamFromUrl)}&as=${as}`));
      navDrawerItems.appendChild(drawerItem(icon("refresh"), "เปลี่ยนทีม", "/"));
    }  } else if (currentViewerRole === "coach") {
    navDrawerItems.appendChild(drawerSectionLabel("เมนู"));
    navDrawerItems.appendChild(drawerItem(icon("calendar"), "กลับหน้า Daily", "./attendance.html"));
    navDrawerItems.appendChild(drawerItem(icon("book"), "งานหลังประชุม", "./attendance.html#screen=meeting-tasks"));
  } else {
    navDrawerItems.appendChild(drawerSectionLabel("เมนู"));
    navDrawerItems.appendChild(drawerItem(icon("clipboard-list"), "กลับหน้าหลัก", "./attendance.html"));
  }
}

// ต้องล็อกอินด้วยบัญชีโค้ช/ผู้ดูแลระบบที่ได้รับอนุมัติแล้วเท่านั้น จึงจะเห็นข้อมูล Dashboard
// ผู้ดูแลระบบเลือกทีมจากหน้าเช็คชื่อเท่านั้น (ผ่านลิงก์ที่แนบ ?team= มา) ไม่มีตัวเลือกซ้ำในหน้านี้อีก
// ส่วนโค้ช/ผู้บริหารทีมเห็นเฉพาะทีมของตัวเองอัตโนมัติ
onAuthStateChanged(auth, async (user) => {
  const isCoachSession = !!user && !user.isAnonymous;
  hamburgerBtn.classList.add("hidden");
  headerLogoutBtn.classList.add("hidden");
  notificationBellBtn.classList.add("hidden");
  adminSearchBtn.classList.add("hidden");
  adminSearchPanel.classList.add("hidden");
  if (!isCoachSession) {
    dashboardBackLink.classList.add("hidden");
    closeDrawer();
    showLoginGate("ต้องเข้าสู่ระบบด้วยบัญชีโค้ชหรือผู้ดูแลระบบก่อน จึงจะดูข้อมูล Dashboard ได้");
    return;
  }

  try {
    const coachDoc = await getDoc(doc(db, "coaches", user.uid));
    const data = coachDoc.exists() ? coachDoc.data() : null;

    if (!data || data.status !== "approved") {
      dashboardBackLink.classList.add("hidden");
      showLoginGate("บัญชีนี้ยังไม่ได้รับการอนุมัติจากผู้ดูแลระบบ กรุณารอหรือติดต่อผู้ดูแลระบบ");
      return;
    }

    // ทีมหลังบ้านที่ไม่มีสิทธิ์ดู Dashboard → ส่งไปหน้าเครื่องมือที่มีสิทธิ์ (หน้าเช็คชื่อ/แผงจัดการเลือกหน้าแรกให้เอง)
    if (data.role === "staff" && !staffCan(data.permissions, "view")) {
      window.location.href = "./attendance.html";
      return;
    }
    loginGate.classList.add("hidden");
    currentViewerRole = data.role;
    currentStaffPerms = data.role === "staff" ? normalizePermissions(data.permissions) : null;
    if (currentViewerRole === "admin") {
      currentAdminName = data.name || user.email;
      refreshNotifications();
    }

    // เมนู ☰/🔔 แสดงให้ทุกบทบาทที่ได้รับอนุมัติแล้ว พร้อมสะท้อนชื่อ/อีเมล/บทบาทเข้าไปในลิ้นชัก
    hamburgerBtn.classList.remove("hidden");
    notificationBellBtn.classList.remove("hidden");
    navDrawerNameEl.textContent = data.name || user.email;
    navDrawerEmailEl.textContent = user.email;
    navDrawerRoleBadgeEl.innerHTML =
      data.role === "admin"
        ? '<span class="badge badge-info">ผู้ดูแลระบบ</span>'
        : data.role === "executive"
          ? '<span class="badge badge-neutral">ผู้บริหารทีม</span>'
          : data.role === "staff"
            ? '<span class="badge badge-warning">ทีมหลังบ้าน</span>'
            : '<span class="badge badge-success">โค้ช</span>';
    renderDrawerItems();

    const isAdmin = data.role === "admin";
    // Dashboard ของผู้บริหารทีม: ผู้บริหารตัวจริงเห็นแบบนี้เสมอ · แอดมิน/ทีมหลังบ้านที่เปิดมุมมองผู้บริหารจากหน้าทีม (#view=exec&team=) ก็เห็นแบบเดียวกัน
    const viewAsExec = (isAdmin || data.role === "staff") && hashParams.get("view") === "exec" && TEAMS.includes(urlTeam());
    if (data.role === "executive" || viewAsExec) {
      const execTeam = data.role === "executive" ? data.team : urlTeam();
      adminSearchBtn.classList.add("hidden");
      headerAttendanceLink.classList.remove("hidden");
      dashboardBackLink.classList.add("hidden");
      teamPickerSection.classList.add("hidden");
      dashboardContent.classList.add("hidden");
      applyTeamTheme(execTeam);
      execDashboardEl.classList.remove("hidden");
      setStatus("");
      showExecDashboard(execDashboardEl, execTeam).catch((err) => {
        console.error(err);
        setStatus("โหลดข้อมูลไม่สำเร็จ: " + err.message, true);
      });
      return;
    }
    // ทีมหลังบ้าน (ที่ผ่านด่านสิทธิ์ดูด้านบนแล้ว) เห็นภาพรวมทุกทีมเหมือนแอดมิน แต่ปุ่มส่งข้อความ/แจ้งเตือน/ค้นหาเป็นของแอดมินหลักเท่านั้น
    const seesAllTeams = isAdmin || data.role === "staff";
    if (data.role === "staff") refreshNotifications(); // ถึงตรงนี้ได้ = มีสิทธิ์ดูทุกทีมแล้ว
    // ปุ่มค้นหาโค้ช/นักกีฬาข้างกระดิ่ง แสดงเฉพาะผู้ดูแลระบบ (โค้ช/ผู้บริหารทีมมีทีมเดียวอยู่แล้ว ไม่จำเป็นต้องค้นข้ามทีม
    // และ Firestore rules ก็จำกัดให้เห็นผู้เล่นแค่ทีมตัวเองด้วย ค้นข้ามทีมจะได้ผลลัพธ์ไม่ครบ)
    adminSearchBtn.classList.toggle("hidden", !isAdmin);
    // ลิงก์ "← กลับเมนูหลัก" แบบเดิมไปหน้าเช็คชื่อตรงๆ ใช้ไม่ได้กับผู้ดูแลระบบอีกต่อไป (จะโดน redirect
    // กลับมาหน้านี้ทันที) จึงซ่อนไว้เฉพาะผู้ดูแลระบบ ให้ใช้เมนู ☰ แทน — โค้ช/ผู้บริหารทีมยังใช้ได้ตามปกติ
    headerAttendanceLink.classList.toggle("hidden", seesAllTeams);
    if (seesAllTeams) {
      // หน้าแรกสุดของผู้ดูแลระบบ/ทีมหลังบ้าน (ไม่มี ?team= หรือชื่อทีมไม่ตรง รวมลิงก์เก่า ?team=__ALL__) คือหน้าเลือกทีม — ไม่มีภาพรวม
      // หลายทีมรวมกันอีกแล้ว เลือกทีมก่อนแล้วจึงเห็นข้อมูลเฉพาะทีมนั้น (?team=ชื่อทีม) ปุ่ม "← เปลี่ยนทีม" กลับมาหน้าเลือกทีม
      const teamFromUrl = urlTeam();
      if (teamFromUrl && TEAMS.includes(teamFromUrl)) {
        teamPickerSection.classList.add("hidden");
        dashboardContent.classList.remove("hidden");
        dashboardBackLink.classList.remove("hidden");
        dashboardTeamHeading.innerHTML = `${teamLogoImg(teamFromUrl, "w-10 h-10 object-contain inline-block rounded")}<h2 class="text-xl font-bold tracking-tight">${escapeHtml(teamFromUrl)}</h2>`;
        dashboardTeamHeading.classList.remove("hidden");
        loadDashboard(teamFromUrl);
      } else {
        showTeamPicker(data.name || user.email);
      }
    } else {
      dashboardBackLink.classList.add("hidden");
      dashboardContent.classList.remove("hidden");
      // โค้ชเห็นโทนสีของทีมตัวเองทั้งระบบ (ผู้บริหารทีมและผู้ดูแลระบบใช้ธีมเริ่มต้น)
      if (data.role === "coach") applyTeamTheme(data.team);
      loadDashboard(data.team);
    }
  } catch (err) {
    console.error(err);
    setStatus("โหลดข้อมูลบัญชีไม่สำเร็จ: " + err.message, true);
  }
});
