// หน้า Home ของโค้ช: แถบทีม + งานวันนี้เป็นขั้น + ตัวเลขของเดือนนี้ + ปุ่มลัด
// (ตรรกะล้วนๆ + HTML เป็นสตริง ไม่แตะ DOM/Firestore — การดึงข้อมูลและผูกปุ่มอยู่ที่ attendance.js)
import { ATTENDED_CODES, isInjuryActive } from "./admin-home.js";
import { thaiLongDate } from "./exec-home.js";
import { icon } from "./icons.js";
import { escapeHtml, isPlayerFullyEvaluated, isTrainingPlanLate } from "./ui-utils.js";

// งานของ "วันนี้" ของโค้ชคนนี้ เรียง แผน → เช็คชื่อ → รายงาน — คืนเฉพาะขั้นที่เกี่ยวกับวันนี้ [{ key, state: "done"|"todo", title, detail }]
// roster = นักกีฬาที่โค้ชคนนี้ดูแล, attendance = Map(playerId → { status, scores }) ของการซ้อมวันนี้
export function todaySteps({ trainsToday = false, session = null, roster = [], attendance = new Map(), hasMyPlan = false, hasMyReport = false }) {
  const noTraining = !!session?.noTraining;
  const steps = [];

  // แผนฝึกเตือนเฉพาะวันซ้อมปกติของทีมที่ไม่ได้กดว่าไม่มีซ้อม (ส่งไว้แล้วก็ขึ้นว่าส่งแล้วเสมอ)
  if (hasMyPlan) steps.push({ key: "plan", state: "done", title: "แผนฝึกซ้อม", detail: "ส่งแล้ว" });
  else if (trainsToday && !noTraining) steps.push({ key: "plan", state: "todo", title: "แผนฝึกซ้อม", detail: "ยังไม่ได้ส่ง" });

  const records = roster.map((p) => attendance.get(p.id)).filter((r) => r?.status);
  if (noTraining) {
    steps.push({ key: "checkin", state: "done", title: "ไม่มีการซ้อม", detail: "บันทึกไว้แล้ว" });
  } else if (roster.length > 0 ? records.length === roster.length : !!session) {
    const attended = records.filter((r) => ATTENDED_CODES.has(String(r.status))).length;
    const unscored = records.filter((r) => !isPlayerFullyEvaluated(r)).length;
    const detail = roster.length === 0 ? "" : `มา ${attended} จาก ${roster.length} คน${unscored > 0 ? ` · ยังให้คะแนนไม่ครบ ${unscored} คน` : ""}`;
    steps.push({ key: "checkin", state: "done", title: "เช็คชื่อ", detail: detail || "เช็คแล้ว" });
  } else {
    const detail = records.length > 0 ? `เช็คแล้ว ${records.length} จาก ${roster.length} คน` : "ยังไม่ได้เช็คชื่อ";
    steps.push({ key: "checkin", state: "todo", title: "เช็คชื่อ", detail });
  }

  if (hasMyReport) steps.push({ key: "report", state: "done", title: "รายงานการซ้อม", detail: "ส่งแล้ว" });
  else if (!noTraining) steps.push({ key: "report", state: "todo", title: "รายงานการซ้อม", detail: "ส่งหลังซ้อมเสร็จ" });

  return steps;
}

// ตัวเลขของเดือนนี้ — plans/reports = ของโค้ชคนนี้ในเดือนนี้ · injuries = ทั้งทีม · matches = ของรุ่นที่ดูแล
// ค่าใดโหลดไม่สำเร็จให้ส่ง null มา จะขึ้น "-"
export function coachMonth({ plans = null, reports = null, injuries = null, roster = [], matches = null }) {
  const rosterIds = new Set(roster.map((p) => p.id));
  const lastMatch = matches ? [...matches].sort((a, b) => String(b.date).localeCompare(String(a.date)))[0] ?? null : null;
  return {
    plans: plans ? { total: plans.length, onTime: plans.filter((p) => !isTrainingPlanLate(p)).length } : null,
    reports: reports ? reports.filter((r) => !r.autoFromNoTraining).length : null,
    injured: injuries ? injuries.filter((r) => rosterIds.has(r.playerId) && isInjuryActive(r)).length : null,
    matchesLoaded: !!matches,
    lastMatch
  };
}

const RING = 175.93; // เส้นรอบวงของวงแหวน r=28

function ringHtml(done, total) {
  const label = done === total ? "งานวันนี้ครบแล้ว" : `งานวันนี้เสร็จ ${done} จาก ${total}`;
  return `<svg class="coach-ring" width="68" height="68" viewBox="0 0 68 68" role="img" aria-label="${label}">
    <circle class="coach-ring-track" cx="34" cy="34" r="28"/>
    <circle class="coach-ring-fill" cx="34" cy="34" r="28" stroke-dasharray="${RING}" stroke-dashoffset="${(RING * (1 - done / total)).toFixed(2)}" transform="rotate(-90 34 34)"/>
    <text x="34" y="39" text-anchor="middle">${done}/${total}</text>
  </svg>`;
}

export function coachHeroHtml({ name, team, logoHtml = "", ageGroups = [], today, dayLabel = "", steps = null }) {
  const dateLine = [thaiLongDate(today), dayLabel].filter(Boolean).join(" · ");
  const teamLine = [team, ageGroups.length ? `รุ่น ${ageGroups.join(", ")}` : ""].filter(Boolean).join(" · ");
  return `<div class="coach-hero">
    ${logoHtml ? `<span class="exec-hero-logo">${logoHtml}</span>` : ""}
    <div class="coach-hero-text">
      <p class="coach-hero-line">${escapeHtml(dateLine)}</p>
      <p class="coach-hero-name">สวัสดี ${escapeHtml(name || "โค้ช")}</p>
      <p class="coach-hero-line">${escapeHtml(teamLine)}</p>
    </div>
    ${steps?.length ? ringHtml(steps.filter((s) => s.state === "done").length, steps.length) : ""}
  </div>`;
}

const STEP_ICONS = { checkin: "users", plan: "clipboard-list", report: "file-text" };
const STEP_ACTIONS = { checkin: "เช็คชื่อเลย", plan: "ส่งแผนเลย", report: "ส่งรายงานเลย" };

// เส้นขั้นตอนในการ์ดเดียว: ขั้นที่ยังไม่ทำกดได้ทั้งก้อน · ขั้นแรกที่ค้างเป็นขั้น "ทำต่อ" มีปุ่มสีทีม
export function coachStepsHtml(steps) {
  if (!steps) return '<p class="card card-pad home-card text-sm text-slate-500">โหลดสถานะงานวันนี้ไม่สำเร็จ ลองเปิดหน้านี้ใหม่</p>';
  const next = steps.find((s) => s.state === "todo");
  const items = steps.map((s) => {
    const state = s.state === "done" ? "done" : s === next ? "next" : "todo";
    const body = `<span class="coach-step-dot">${icon(s.state === "done" ? "check" : STEP_ICONS[s.key])}</span>
      <span class="coach-step-text"><span class="coach-step-title">${escapeHtml(s.title)}</span><span class="coach-step-detail">${escapeHtml(s.detail)}</span></span>
      ${state === "next" ? `<span class="coach-step-go">${STEP_ACTIONS[s.key]}</span>` : ""}`;
    return state === "done"
      ? `<div class="coach-step coach-step-done">${body}</div>`
      : `<button type="button" class="coach-step coach-step-${state}" data-todo-go="${s.key}">${body}</button>`;
  });
  return `<div class="card card-pad home-card"><h3 class="section-title">วันนี้ของฉัน</h3><div class="coach-steps">${items.join('<span class="coach-step-line" aria-hidden="true"></span>')}</div></div>`;
}

const stat = (iconName, value, label) =>
  `<div class="coach-stat">${icon(iconName)}<span class="coach-stat-value">${escapeHtml(value)}</span><span class="coach-stat-label">${escapeHtml(label)}</span></div>`;

export function coachMonthHtml(month) {
  const m = month.lastMatch;
  const score = m && Number.isFinite(m.scoreUs) && Number.isFinite(m.scoreThem) ? `${m.scoreUs}–${m.scoreThem}` : "";
  const matchLabel = m ? ["นัดล่าสุด", m.result, `พบ ${m.opponent ?? "-"}`].filter(Boolean).join(" · ") : month.matchesLoaded ? "ยังไม่มีผลแข่ง" : "นัดล่าสุด";
  return `<div class="coach-stats">${[
    stat("clipboard-list", month.plans ? String(month.plans.total) : "-", month.plans ? `แผนที่ส่งเดือนนี้ · ตรงเวลา ${month.plans.onTime}` : "แผนที่ส่งเดือนนี้"),
    stat("file-text", month.reports === null ? "-" : String(month.reports), "รายงานเดือนนี้"),
    stat("heart-pulse", month.injured === null ? "-" : String(month.injured), "บาดเจ็บอยู่"),
    stat("football", score || "-", matchLabel)
  ].join("")}</div>`;
}

const SHORTCUTS = [
  { go: "players", icon: "users", label: "นักกีฬา" },
  { go: "training-plan", icon: "clipboard-list", label: "แผนฝึก" },
  { go: "match-data", icon: "football", label: "ผลแข่ง" },
  { go: "injury-menu", icon: "heart-pulse", label: "บาดเจ็บ" }
];

export const coachShortcutsHtml = () =>
  `<div class="coach-shortcuts">${SHORTCUTS.map((s) => `<button type="button" class="coach-shortcut" data-coach-go="${s.go}"><span class="coach-shortcut-icon">${icon(s.icon)}</span>${s.label}</button>`).join("")}</div>`;
