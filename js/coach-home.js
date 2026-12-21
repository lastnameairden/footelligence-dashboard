// หน้า Home ของโค้ช: แถบทีม + งานวันนี้เป็นขั้น + ตัวเลขของเดือนนี้ + ปุ่มลัด
// (ตรรกะล้วนๆ + HTML เป็นสตริง ไม่แตะ DOM/Firestore — การดึงข้อมูลและผูกปุ่มอยู่ที่ attendance.js)
import { ATTENDED_CODES, isInjuryActive } from "./admin-home.js";
import { thaiLongDate } from "./exec-home.js";
import { icon } from "./icons.js";
import { escapeHtml, isPlayerFullyEvaluated, isTrainingPlanLate } from "./ui-utils.js";

// งานของ "วันนี้" ของโค้ชคนนี้ — คืนเฉพาะขั้นที่เกี่ยวกับวันนี้ [{ key, state: "done"|"todo", title, detail }]
// roster = นักกีฬาที่โค้ชคนนี้ดูแล, attendance = Map(playerId → { status, scores }) ของการซ้อมวันนี้
export function todaySteps({ trainsToday = false, session = null, roster = [], attendance = new Map(), hasMyPlan = false, hasMyReport = false }) {
  const noTraining = !!session?.noTraining;
  const steps = [];

  const records = roster.map((p) => attendance.get(p.id)).filter((r) => r?.status);
  if (noTraining) {
    steps.push({ key: "checkin", state: "done", title: "วันนี้ไม่มีการซ้อม", detail: "บันทึกไว้แล้ว" });
  } else if (roster.length > 0 ? records.length === roster.length : !!session) {
    const attended = records.filter((r) => ATTENDED_CODES.has(String(r.status))).length;
    const unscored = records.filter((r) => !isPlayerFullyEvaluated(r)).length;
    const detail = roster.length === 0 ? "" : `มา ${attended} จาก ${roster.length} คน${unscored > 0 ? ` · ยังให้คะแนนไม่ครบ ${unscored} คน` : ""}`;
    steps.push({ key: "checkin", state: "done", title: "เช็คชื่อแล้ว", detail });
  } else {
    const detail = records.length > 0 ? `เช็คแล้ว ${records.length} จาก ${roster.length} คน` : "ยังไม่ได้เช็คชื่อ";
    steps.push({ key: "checkin", state: "todo", title: "เช็คชื่อและให้คะแนน", detail });
  }

  // แผนฝึกเตือนเฉพาะวันซ้อมปกติของทีมที่ไม่ได้กดว่าไม่มีซ้อม (ส่งไว้แล้วก็ขึ้นว่าส่งแล้วเสมอ)
  if (hasMyPlan) steps.push({ key: "plan", state: "done", title: "ส่งแผนฝึกซ้อมแล้ว", detail: "" });
  else if (trainsToday && !noTraining) steps.push({ key: "plan", state: "todo", title: "ส่งแผนฝึกซ้อม", detail: "ยังไม่ได้ส่ง" });

  if (hasMyReport) steps.push({ key: "report", state: "done", title: "ส่งรายงานการซ้อมแล้ว", detail: "" });
  else if (!noTraining) steps.push({ key: "report", state: "todo", title: "ส่งรายงานการซ้อม", detail: "ส่งหลังซ้อมเสร็จ" });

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

export function coachHeroHtml({ name, team, logoHtml = "", ageGroups = [], today, dayLabel = "", steps = null }) {
  const done = steps?.filter((s) => s.state === "done").length ?? 0;
  const progress = steps?.length
    ? `<div class="coach-progress"><span>${done === steps.length ? "งานวันนี้ครบแล้ว" : `งานวันนี้เสร็จ ${done} จาก ${steps.length}`}</span><span class="coach-progress-track"><span style="width:${Math.round((done / steps.length) * 100)}%"></span></span></div>`
    : "";
  const line = [team, ageGroups.length ? `รุ่น ${ageGroups.join(", ")}` : "", thaiLongDate(today)].filter(Boolean).join(" · ");
  return `<div class="exec-hero coach-hero">
    ${logoHtml ? `<span class="exec-hero-logo">${logoHtml}</span>` : ""}
    <div class="exec-hero-text"><p class="exec-hero-team">สวัสดี ${escapeHtml(name || "โค้ช")}</p><p class="exec-hero-date">${escapeHtml(line)}</p></div>
    <span class="exec-hero-badge">${escapeHtml(dayLabel)}</span>
    ${progress}
  </div>`;
}

export function coachStepsHtml(steps) {
  if (!steps) return '<p class="card card-pad text-sm text-slate-500">โหลดสถานะงานวันนี้ไม่สำเร็จ ลองเปิดหน้านี้ใหม่</p>';
  return `<div class="coach-steps">${steps
    .map(
      (s, i) => `<div class="coach-step coach-step-${s.state}">
      <span class="coach-step-no">${s.state === "done" ? icon("check") : i + 1}</span>
      <p class="coach-step-title">${escapeHtml(s.title)}</p>
      ${s.detail ? `<p class="coach-step-detail">${escapeHtml(s.detail)}</p>` : ""}
      ${s.state === "todo" ? `<button type="button" class="btn btn-secondary btn-sm" data-todo-go="${s.key}">ไปทำเลย →</button>` : ""}
    </div>`
    )
    .join("")}</div>`;
}

const tile = (label, value, sub = "") =>
  `<div class="admin-home-tile"><span class="admin-home-tile-label">${escapeHtml(label)}</span><span class="admin-home-tile-value">${escapeHtml(value)}</span>${sub ? `<span class="admin-home-tile-sub">${escapeHtml(sub)}</span>` : ""}</div>`;

export function coachMonthHtml(month) {
  const m = month.lastMatch;
  const score = m && Number.isFinite(m.scoreUs) && Number.isFinite(m.scoreThem) ? ` ${m.scoreUs}–${m.scoreThem}` : "";
  const tiles = [
    tile("ส่งแผนแล้ว", month.plans ? `${month.plans.total} ครั้ง` : "-", month.plans ? `ตรงเวลา ${month.plans.onTime}` : ""),
    tile("ส่งรายงานแล้ว", month.reports === null ? "-" : `${month.reports} ครั้ง`),
    tile("บาดเจ็บอยู่", month.injured === null ? "-" : `${month.injured} คน`),
    tile("นัดล่าสุด", m ? `${m.result ?? ""}${score}`.trim() || "-" : "-", m ? `พบ ${m.opponent ?? "-"}` : month.matchesLoaded ? "ยังไม่มีผลแข่ง" : "")
  ];
  return `<div class="card card-pad"><h3 class="section-title">ทีมของฉันเดือนนี้</h3><div class="admin-home-tiles">${tiles.join("")}</div></div>`;
}

const SHORTCUTS = [
  { go: "players", icon: "users", label: "นักกีฬา" },
  { go: "training-plan", icon: "clipboard-list", label: "แผนฝึก" },
  { go: "match-data", icon: "football", label: "ผลแข่ง" },
  { go: "injury-menu", icon: "heart-pulse", label: "บาดเจ็บ" }
];

export const coachShortcutsHtml = () =>
  `<div class="exec-shortcuts">${SHORTCUTS.map((s) => `<button type="button" class="btn btn-secondary exec-shortcut" data-coach-go="${s.go}">${icon(s.icon)} ${s.label}</button>`).join("")}</div>`;
