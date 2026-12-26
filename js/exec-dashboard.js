// Dashboard ของผู้บริหารทีม: ภาพรวมเดือนนี้ของทีมตัวเอง (ตรรกะล้วนๆ + HTML เป็นสตริง ไม่พึ่ง DOM/Firebase เพื่อเทสต์ใน Node ได้)
// เห็นทันทีโดยไม่ต้องกด: การ์ดตัวเลข 6 ใบ (มีสีสถานะ + เทียบเดือนก่อน) · กราฟมาซ้อม/บาดเจ็บ 6 เดือน · การเข้าซ้อมรายรุ่น · ประโยคสรุป 3 บรรทัด
// ส่วนรายละเอียด (แนวโน้ม 30 วัน · เทียบรุ่นอายุ · ควรจับตา · ผลแข่งล่าสุด) พับไว้ใต้ลงมา — เกณฑ์สี/วันเริ่ม Phase แก้ที่ exec-config.js
import { computeAvgScore, escapeHtml, isReportLate, isTrainingPlanLate, todayBangkok } from "./ui-utils.js";
import { ageGroupsOf } from "./player-gallery.js";
import { addDaysToDate, addMonthsToMonth } from "./coach-meetings.js";
import { ATTENDED_CODES, isInjuryActive } from "./admin-home.js";
import { icon } from "./icons.js";
import { matchReview, matchReviewHtml } from "./exec-matches.js";
import { monthShortLabel } from "./injury-period.js";
import { completion, roundLabel, roundState, testsForRound } from "./fitness-calc.js";
import { CURRICULUM_PHASES, CURRICULUM_WEEKS_PER_PHASE, EXEC_THRESHOLDS, PHASE_START_DATES } from "./exec-config.js";

export const TREND_DAYS = 30;
export const TREND_MONTHS = 6;
export const WATCH_ATTENDANCE_PCT = 85; // รุ่นที่ % เข้าซ้อมเดือนนี้ต่ำกว่านี้ขึ้นในรายการควรจับตา
export const WATCH_LATE_PLANS = 2; // โค้ชที่ส่งแผนสายตั้งแต่กี่ครั้งขึ้นในรายการควรจับตา

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const round1 = (v) => Math.round(v * 10) / 10;
const pctOf = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : null);
const monthOf = (date) => String(date ?? "").slice(0, 7);

// % มาซ้อมจากแถวเช็คชื่อที่มีสถานะแล้ว (สูตรเดียวกับ Dashboard เดิม: A หรือค่าประเมิน 1-4 = มา)
function attendanceStats(records) {
  const withStatus = records.filter((r) => r.status);
  const attended = withStatus.filter((r) => ATTENDED_CODES.has(String(r.status))).length;
  const score = mean(withStatus.map((r) => computeAvgScore(r.scores)).filter((v) => v !== null));
  return { pct: pctOf(attended, withStatus.length), score: score === null ? null : round1(score), records: withStatus.length };
}

function planStats(plans) {
  const late = plans.filter(isTrainingPlanLate).length;
  return { total: plans.length, late, onTimePct: pctOf(plans.length - late, plans.length) };
}

const tally = (matches) => ({
  win: matches.filter((m) => m.result === "ชนะ").length,
  draw: matches.filter((m) => m.result === "เสมอ").length,
  lose: matches.filter((m) => m.result === "แพ้").length
});

// ---------- สถานะสี / หลักสูตร / บาดเจ็บย้อนหลัง / สมรรถภาพ ----------
const HEALED = "หายแล้ว";

// "ok" | "warn" | "bad" (null = ไม่มีข้อมูลให้ตัดสิน) — เปอร์เซ็นต์ยิ่งสูงยิ่งดี
export function statusByPercent(value, rule) {
  if (value === null || value === undefined) return null;
  return value >= rule.good ? "ok" : value >= rule.warn ? "warn" : "bad";
}
// จำนวนคนบาดเจ็บ ยิ่งน้อยยิ่งดี
export function statusByCount(value, rule) {
  if (value === null || value === undefined) return null;
  return value <= rule.good ? "ok" : value <= rule.warn ? "warn" : "bad";
}

// Phase/สัปดาห์ของหลักสูตร ณ วันนี้จากวันเริ่มแต่ละ Phase (null = ยังไม่ได้ตั้งวันเริ่มเลย ไม่เดาให้)
// running = อยู่ในสัปดาห์ 1..13 · gap = เกิน 13 สัปดาห์แล้วแต่ Phase ถัดไปยังไม่เริ่ม · before = ยังไม่ถึง Phase แรก
export function curriculumProgress(today, startDates = PHASE_START_DATES, phases = CURRICULUM_PHASES, weeks = CURRICULUM_WEEKS_PER_PHASE) {
  const starts = phases
    .map((p) => ({ ...p, start: startDates?.[p.phase] }))
    .filter((p) => /^\d{4}-\d{2}-\d{2}$/.test(p.start || ""))
    .sort((a, b) => a.start.localeCompare(b.start));
  if (starts.length === 0) return null;
  const current = [...starts].reverse().find((p) => p.start <= today);
  if (!current) return { state: "before", phase: starts[0].phase, name: starts[0].name, start: starts[0].start };
  const week = Math.floor(Math.round((Date.parse(today) - Date.parse(current.start)) / 86400000) / 7) + 1;
  return week > weeks
    ? { state: "gap", phase: current.phase, name: current.name, week: weeks, weeks }
    : { state: "running", phase: current.phase, name: current.name, week, weeks };
}

const endOfMonth = (month) => addDaysToDate(`${addMonthsToMonth(month, 1)}-01`, -1);
const dateOfTimestamp = (ts) => (ts && typeof ts.toDate === "function" ? todayBangkok(ts.toDate()) : "");
const resolvedOn = (r) => r.actualReturnDate || (r.status === HEALED ? dateOfTimestamp(r.updatedAt) : "");
// รายงานบาดเจ็บที่ยังค้าง ณ สิ้นวันที่กำหนด (ใช้ดูย้อนหลังรายเดือน) — เกิดก่อนหรือวันนั้น และยังไม่กลับมาซ้อม/หายก่อนหรือวันนั้น
const injuriesOn = (injuries, date) => injuries.filter((r) => r.date && r.date <= date && !(resolvedOn(r) && resolvedOn(r) <= date));
export const injuredOn = (injuries, date) => injuriesOn(injuries, date).length;

const SEVERITY_KEY = { รุนแรง: "severe", ปานกลาง: "moderate", เล็กน้อย: "minor" };
function severityTally(list) {
  const tallyBy = { severe: 0, moderate: 0, minor: 0, unknown: 0 };
  for (const r of list) tallyBy[SEVERITY_KEY[r.severity] ?? "unknown"] += 1;
  return tallyBy;
}

// ตรงเวลา = แผนซ้อมก่อน 14:00 และรายงานการฝึกซ้อมก่อน 23:59 ของวันนั้น (รวมกันนับเป็นก้อนเดียว)
function onTimeStats(plans, reports) {
  const late = plans.filter(isTrainingPlanLate).length + reports.filter(isReportLate).length;
  const total = plans.length + reports.length;
  return { total, late, pct: pctOf(total - late, total) };
}

// รอบทดสอบสมรรถภาพล่าสุดที่เปิดแล้ว: กี่ % ของนักกีฬา (ที่มีรายการต้องทดสอบ) ทดสอบครบทุกรายการ — คนที่ระบุว่าไม่ได้ทดสอบยังนับเป็นยังไม่ครบ
export function fitnessProgress({ today, rounds = [], results = [], players = [] }) {
  const round = rounds.filter((r) => r.openDate && r.openDate <= today).sort((a, b) => b.openDate.localeCompare(a.openDate))[0];
  if (!round) return null;
  const byPlayer = new Map(results.filter((r) => r.roundId === round.id).map((r) => [r.playerId, r]));
  let total = 0;
  let done = 0;
  for (const p of players) {
    const tests = testsForRound(round, p.ageGroup);
    if (tests.length === 0) continue;
    total += 1;
    if (completion(byPlayer.get(p.id), tests).state === "complete") done += 1;
  }
  const state = roundState(round, today);
  return { roundId: round.id, label: roundLabel(round), state, inProgress: state === "open" || state === "makeup", done, total, pct: pctOf(done, total) };
}

// input: today ("YYYY-MM-DD"), players ของทีม, attendance (ย้อนหลังถึง 6 เดือน — ถ้ามาแค่ 2 เดือนกราฟก็แสดงเท่าที่มี), plans/reports (เดือนก่อน+เดือนนี้),
// matches (6 เดือนล่าสุด), injuries (ทั้งหมดของทีม), rounds/fitnessResults (สมรรถภาพ), config สำหรับเทสต์ (เกณฑ์สี/วันเริ่ม Phase)
export function execDashboardModel({ today, players = [], attendance = [], plans = [], reports = [], matches = [], injuries = [], rounds = [], fitnessResults = [], thresholds = EXEC_THRESHOLDS, phaseStarts = PHASE_START_DATES }) {
  const month = monthOf(today);
  const prevMonth = addMonthsToMonth(month, -1);
  const groupOf = new Map(players.map((p) => [p.id, p.ageGroup]));
  const records = attendance.filter((r) => groupOf.has(r.playerId));
  const monthRecords = records.filter((r) => monthOf(r.date) === month);
  const prevRecords = records.filter((r) => monthOf(r.date) === prevMonth);
  const monthPlans = plans.filter((p) => monthOf(p.date) === month);
  const monthMatches = matches.filter((m) => monthOf(m.date) === month);

  const att = attendanceStats(monthRecords);
  const prevAtt = attendanceStats(prevRecords);
  const planAll = planStats(monthPlans);
  const onTime = onTimeStats(monthPlans, reports.filter((r) => monthOf(r.date) === month));
  const prevOnTime = onTimeStats(plans.filter((p) => monthOf(p.date) === prevMonth), reports.filter((r) => monthOf(r.date) === prevMonth));
  const active = injuries.filter(isInjuryActive);
  const severeActive = active.filter((r) => r.severity === "รุนแรง");
  const prevInjured = injuredOn(injuries, endOfMonth(prevMonth));
  const fitness = fitnessProgress({ today, rounds, results: fitnessResults, players });
  const curriculum = curriculumProgress(today, phaseStarts);

  // แนวโน้ม 6 เดือน (เดือนนี้อยู่ขวาสุด): % มาซ้อมของเดือน + ผู้เล่นที่บาดเจ็บค้าง ณ สิ้นเดือน แยกความรุนแรง (เดือนนี้นับ ณ วันนี้)
  const trend6 = Array.from({ length: TREND_MONTHS }, (_, i) => {
    const m = addMonthsToMonth(month, i - (TREND_MONTHS - 1));
    const hurt = m === month ? active : injuriesOn(injuries, endOfMonth(m));
    return { month: m, label: monthShortLabel(m), pct: attendanceStats(records.filter((r) => monthOf(r.date) === m)).pct, injured: hurt.length, severity: severityTally(hurt) };
  });

  const groups = ageGroupsOf(players).map((g) => {
    const a = attendanceStats(monthRecords.filter((r) => groupOf.get(r.playerId) === g));
    return {
      ageGroup: g,
      players: players.filter((p) => p.ageGroup === g).length,
      pct: a.pct,
      prevPct: attendanceStats(prevRecords.filter((r) => groupOf.get(r.playerId) === g)).pct,
      score: a.score,
      plan: planStats(monthPlans.filter((p) => (p.ageGroups || []).includes(g))),
      match: tally(monthMatches.filter((m) => m.ageGroup === g)),
      injured: active.filter((r) => r.ageGroup === g).length
    };
  });

  // แนวโน้ม 30 วัน: ต่อวันมี % เข้าซ้อม และคะแนนเฉลี่ย (แปลงเป็น % ของเต็ม 4 ให้ใช้แกนเดียวกัน)
  const start = addDaysToDate(today, -(TREND_DAYS - 1));
  const byDate = new Map();
  for (const r of records) {
    if (!r.status || r.date < start || r.date > today) continue;
    byDate.set(r.date, [...(byDate.get(r.date) || []), r]);
  }
  const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);
  const trend = [...byDate]
    .map(([date, rs]) => {
      const s = attendanceStats(rs);
      return { date, day: days(start, date), pct: s.pct, scorePct: s.score === null ? null : (s.score / 4) * 100 };
    })
    .sort((x, y) => x.day - y.day);

  const coachLate = new Map();
  for (const p of monthPlans) {
    const name = p.coachName ?? "-";
    const c = coachLate.get(name) || { name, total: 0, late: 0 };
    c.total += 1;
    if (isTrainingPlanLate(p)) c.late += 1;
    coachLate.set(name, c);
  }

  const watch = [
    ...severeActive.length ? [{ tone: "bad", tag: "บาดเจ็บ", kind: "injury", count: severeActive.length, text: `นักกีฬาบาดเจ็บรุนแรง ${severeActive.length} ราย` }] : [],
    ...groups.filter((g) => g.pct !== null && g.pct < WATCH_ATTENDANCE_PCT).map((g) => ({ tone: "warn", tag: "รุ่น", kind: "group", text: `${g.ageGroup} เข้าซ้อมเดือนนี้ ${g.pct}% (ต่ำกว่า ${WATCH_ATTENDANCE_PCT}%)` })),
    ...[...coachLate.values()].filter((c) => c.late >= WATCH_LATE_PLANS).sort((a, b) => b.late - a.late).map((c) => ({ tone: "warn", tag: "โค้ช", kind: "coach", name: c.name, late: c.late, total: c.total, text: `${c.name} ส่งแผนสาย ${c.late} ครั้งจาก ${c.total}` }))
  ];

  const kpis = {
    players: players.length,
    groupCount: groups.length,
    attendance: { pct: att.pct, delta: att.pct !== null && prevAtt.pct !== null ? att.pct - prevAtt.pct : null },
    score: { value: att.score, delta: att.score !== null && prevAtt.score !== null ? round1(att.score - prevAtt.score) : null },
    plan: planAll,
    onTime: { ...onTime, delta: onTime.pct !== null && prevOnTime.pct !== null ? onTime.pct - prevOnTime.pct : null },
    match: { ...tally(monthMatches), total: monthMatches.length },
    injured: { active: active.length, severe: severeActive.length, delta: active.length - prevInjured },
    fitness,
    curriculum
  };
  const status = {
    attendance: statusByPercent(kpis.attendance.pct, thresholds.attendance),
    injured: statusByCount(kpis.injured.active, thresholds.injured),
    onTime: statusByPercent(kpis.onTime.pct, thresholds.onTime),
    // รอบที่ยังกรอกอยู่ (เปิด/ทดสอบซ่อม) ยังไม่ตัดสินด้วยสี เพราะยังไม่ครบเป็นเรื่องปกติ
    fitness: fitness && !fitness.inProgress ? statusByPercent(fitness.pct, thresholds.fitness) : null
  };

  return {
    today,
    month,
    kpis,
    status,
    trend6,
    summary: summarySentences({ kpis, groups, threshold: thresholds.attendance.good }),
    trend,
    groups,
    watch,
    // ผลแข่งย้อนหลังเท่ากราฟแนวโน้ม (เดือนนี้ + 5 เดือนก่อน) — การ์ดตัวเลข "ผลแข่งเดือนนี้" ยังนับเฉพาะเดือนนี้
    matchReview: matchReview(matches.filter((m) => monthOf(m.date) >= addMonthsToMonth(month, -(TREND_MONTHS - 1)) && monthOf(m.date) <= month))
  };
}

// ประโยคสรุป 3 บรรทัดสร้างจากตัวเลขโดยตรง (ไม่ใช้ AI) เพื่อให้ตรงกับการ์ดเสมอ: การมาซ้อม · แผน/รายงาน+บาดเจ็บ · รุ่นที่ควรติดตาม+ผลแข่ง
export function summarySentences({ kpis, groups, threshold }) {
  const { attendance, onTime, injured, match } = kpis;
  let s1 = "ยังไม่มีข้อมูลเช็คชื่อของเดือนนี้";
  if (attendance.pct !== null) {
    const d = attendance.delta;
    const compare = d === null ? "" : d > 0 ? ` เพิ่มขึ้น ${d} จุดจากเดือนก่อน` : d < 0 ? ` ลดลง ${-d} จุดจากเดือนก่อน` : " เท่ากับเดือนก่อน";
    s1 = `เดือนนี้มาซ้อม ${attendance.pct}%${compare}`;
  }
  const planPart = onTime.pct === null ? "ยังไม่มีแผนหรือรายงานของเดือนนี้" : `ส่งแผนและรายงานตรงเวลา ${onTime.pct}%`;
  const injuryPart = injured.active === 0 ? "ไม่มีผู้เล่นบาดเจ็บ" : `มีผู้เล่นบาดเจ็บ ${injured.active} คน${injured.severe > 0 ? ` (รุนแรง ${injured.severe} คน)` : ""}`;
  const s2 = `${planPart} และ${injuryPart}`;
  const low = groups.filter((g) => g.pct !== null && g.pct < threshold).sort((a, b) => a.pct - b.pct)[0];
  let s3 = low ? `ควรติดตามรุ่น ${low.ageGroup} ที่มาซ้อม ${low.pct}%` : "ไม่มีรุ่นที่มาซ้อมต่ำกว่าเกณฑ์";
  if (match.total > 0) s3 += ` · ผลแข่งเดือนนี้ ชนะ ${match.win} เสมอ ${match.draw} แพ้ ${match.lose}`;
  return [s1, s2, s3];
}

const sub =(text, tone = "") => `<span class="admin-home-tile-sub${tone ? ` exec-delta-${tone}` : ""}">${text}</span>`;
const pctText = (v) => (v === null ? "-" : `${v}%`);

function pointsDelta(delta, unit, suffix) {
  if (delta === null) return sub("ยังไม่มีข้อมูลเดือนก่อนเทียบ");
  if (delta === 0) return sub(`คงที่${suffix}`);
  return sub(`${delta > 0 ? "↑ เพิ่ม " : "↓ ลด "}${Math.abs(delta)}${unit}${suffix}`, delta > 0 ? "good" : "bad");
}

// จำนวนที่ยิ่งน้อยยิ่งดี (ผู้เล่นบาดเจ็บ): ลดลง = เขียว เพิ่มขึ้น = แดง
function countDelta(delta, unit, suffix) {
  if (delta === null) return sub("ยังไม่มีข้อมูลเดือนก่อนเทียบ");
  if (delta === 0) return sub(`เท่าเดือนก่อน`);
  return sub(`${delta > 0 ? "↑ เพิ่ม " : "↓ ลด "}${Math.abs(delta)}${unit}${suffix}`, delta > 0 ? "bad" : "good");
}

// สีสถานะบอกด้วยคำควบคู่เสมอ (อ่านออกแม้แยกสีไม่ได้/พิมพ์ขาวดำ)
const STATUS_WORD = { ok: "ดี", warn: "ควรติดตาม", bad: "ต้องแก้ไข" };
function execCard(label, value, subHtml, status, note = "") {
  const pill = status ? `<span class="exec-pill exec-pill-${status}">${STATUS_WORD[status]}</span>` : note ? `<span class="exec-pill exec-pill-none">${escapeHtml(note)}</span>` : "";
  return `<div class="exec-card"><span class="exec-card-label">${escapeHtml(label)}</span><span class="exec-card-value">${value}</span>${subHtml}${pill}</div>`;
}

function curriculumCard(c) {
  const label = "ความคืบหน้าหลักสูตร";
  if (!c) return execCard(label, "-", sub("ยังไม่ได้ตั้งวันเริ่ม Phase"), null);
  if (c.state === "before") return execCard(label, "ยังไม่เริ่ม", sub(`Phase ${c.phase} (${escapeHtml(c.name)}) เริ่ม ${escapeHtml(c.start)}`), null);
  const weekText = `สัปดาห์ ${c.week}/${c.weeks} · ${escapeHtml(c.name)}`;
  return execCard(label, `Phase ${c.phase}`, sub(c.state === "gap" ? `${weekText} · ครบแล้ว รอ Phase ถัดไป` : weekText), null);
}

function fitnessCard(f, status) {
  const label = "ทดสอบสมรรถภาพ";
  if (!f) return execCard(label, "-", sub("ยังไม่มีรอบทดสอบ"), null);
  const subText = f.total > 0 ? `${escapeHtml(f.label)} · ครบ ${f.done}/${f.total} คน` : `${escapeHtml(f.label)} · ไม่มีรายการทดสอบ`;
  return execCard(label, pctText(f.pct), sub(subText), status, f.inProgress ? "กำลังทดสอบ" : f.pct === null ? "ยังไม่มีข้อมูล" : "");
}

function kpiHtml(k, status) {
  const m = k.match;
  const noData = (value) => (value === null ? "ยังไม่มีข้อมูล" : "");
  return `<div class="exec-cards">
    ${execCard("การมาซ้อม", pctText(k.attendance.pct), pointsDelta(k.attendance.delta, " จุด", " จากเดือนก่อน"), status.attendance, noData(k.attendance.pct))}
    ${execCard("ผู้เล่นบาดเจ็บตอนนี้", `${k.injured.active}<small> คน</small>`, countDelta(k.injured.delta, " คน", " จากสิ้นเดือนก่อน"), status.injured)}
    ${execCard("ผลแข่งเดือนนี้", m.total ? `${m.win}-${m.draw}-${m.lose}` : "-", sub(m.total ? `ชนะ-เสมอ-แพ้ (${m.total} นัด)` : "ยังไม่มีการแข่งขัน"), null)}
    ${execCard("ส่งแผน/รายงานตรงเวลา", pctText(k.onTime.pct), pointsDelta(k.onTime.delta, " จุด", " จากเดือนก่อน"), status.onTime, noData(k.onTime.pct))}
    ${curriculumCard(k.curriculum)}
    ${fitnessCard(k.fitness, status.fitness)}
  </div>`;
}

// ---------- กราฟ 6 เดือน: มาซ้อมเทียบเป้า และบาดเจ็บแยกความรุนแรง (คนละกราฟ) ----------
const BAR_REM = 8; // ความสูงของแท่งที่ค่าเต็ม (rem) — เส้นเป้าวางจากฐานด้วยหน่วยเดียวกัน
const rem = (v) => `${(v * BAR_REM).toFixed(2)}rem`;
// ลำดับจากบนลงล่างของแท่งซ้อน
const SEVERITY_PARTS = [
  { key: "severe", label: "รุนแรง", bar: "exec-col-bar exec-sev-severe", dot: "exec-key exec-key-severe" },
  { key: "moderate", label: "ปานกลาง", bar: "exec-col-bar exec-sev-moderate", dot: "exec-key exec-key-moderate" },
  { key: "minor", label: "เล็กน้อย", bar: "exec-col-bar exec-sev-minor", dot: "exec-key exec-key-minor" },
  { key: "unknown", label: "ไม่ระบุ", bar: "exec-col-bar exec-sev-unknown", dot: "exec-key exec-key-unknown" }
];
const severityOf = (p) => p.severity ?? { severe: 0, moderate: 0, minor: 0, unknown: p.injured };

const chartCard = (label, headline, note, body) => `<div class="card card-pad admin-chart-card exec-keep">
    <p class="admin-chart-sub">${label}</p>
    <h4 class="exec-chart-headline">${headline}</h4>
    <p class="admin-chart-sub">${note}</p>
    ${body}
  </div>`;
const monthsRow = (trend6, rowClass = "exec-months") => `<div class="${rowClass}">${trend6.map((p) => `<span>${escapeHtml(p.label)}</span>`).join("")}</div>`;

function attendanceChartHtml(trend6, { loading, target }) {
  const now = trend6.at(-1);
  const prev = trend6.at(-2);
  const known = trend6.filter((p) => p.pct !== null);
  let headline = `ยังไม่มีข้อมูลเช็คชื่อเดือน ${escapeHtml(now.label)}`;
  if (now.pct !== null) headline = now.pct >= target ? `${escapeHtml(now.label)} ${now.pct}% ถึงเป้า ${target}%` : `${escapeHtml(now.label)} ${now.pct}% ต่ำกว่าเป้า ${target - now.pct} จุด`;
  const notes = [];
  if (now.pct !== null && prev && prev.pct !== null) {
    const d = now.pct - prev.pct;
    notes.push(d === 0 ? `เท่ากับ ${escapeHtml(prev.label)}` : `${d > 0 ? "เพิ่ม" : "ลด"}จาก ${escapeHtml(prev.label)} ${Math.abs(d)} จุด`);
  }
  // ตัวเลขที่สรุปจากหลายเดือนรอจนข้อมูลย้อนหลังมาครบก่อน กันสรุปผิดจากข้อมูลแค่ 2 เดือน
  const hit = known.filter((p) => p.pct >= target).length;
  if (!loading && known.length > 1) notes.push(hit === 0 ? "ยังไม่มีเดือนไหนถึงเป้า" : `ถึงเป้า ${hit} จาก ${known.length} เดือน`);
  const cols = trend6
    .map((p) => {
      const barClass = p === now ? "exec-col-bar exec-col-now" : "exec-col-bar exec-col-past";
      const value = p.pct === null ? "-" : p.pct;
      const bar = p.pct === null ? "" : `<span class="${barClass}" style="height:${rem(p.pct / 100)}"></span>`;
      return `<div class="exec-col"><span class="exec-col-value">${value}</span>${bar}</div>`;
    })
    .join("");
  let footer = "";
  if (!loading && known.length > 1) {
    const average = Math.round(mean(known.map((p) => p.pct)));
    const top = known.reduce((a, b) => (b.pct > a.pct ? b : a));
    const low = known.reduce((a, b) => (b.pct < a.pct ? b : a));
    footer = `<p class="admin-chart-sub">เฉลี่ย ${known.length} เดือน ${average}% · สูงสุด ${escapeHtml(top.label)} ${top.pct}% · ต่ำสุด ${escapeHtml(low.label)} ${low.pct}%</p>`;
  }
  const spoken = known.map((p) => `${p.label} ${p.pct}%`).join(", ");
  return chartCard(
    `การมาซ้อม ${trend6.length} เดือน`,
    headline,
    notes.join(" · "),
    `<div class="exec-plot exec-plot-target" role="img" aria-label="การมาซ้อมรายเดือนเทียบเป้า ${target}%: ${escapeHtml(spoken)}">
      <span class="exec-target" style="bottom:${rem(target / 100)}"><span>เป้า ${target}%</span></span>${cols}
    </div>${monthsRow(trend6, "exec-months exec-plot-target")}${footer}`
  );
}

function injuryChartHtml(trend6) {
  const now = trend6.at(-1);
  const prev = trend6.at(-2);
  const severe = severityOf(now).severe;
  const headline = now.injured === 0 ? "ตอนนี้ไม่มีผู้เล่นบาดเจ็บ" : `ตอนนี้ ${now.injured} คน${severe > 0 ? ` รุนแรง ${severe}` : ""}`;
  let note = "";
  if (prev) {
    const d = now.injured - prev.injured;
    note = d === 0 ? `เท่ากับสิ้น ${escapeHtml(prev.label)}` : `${d > 0 ? "เพิ่ม" : "ลด"}จากสิ้น ${escapeHtml(prev.label)} ${Math.abs(d)} คน`;
  }
  const max = Math.max(5, ...trend6.map((p) => p.injured));
  const cols = trend6
    .map((p) => {
      const s = severityOf(p);
      const parts = SEVERITY_PARTS.filter((x) => s[x.key] > 0);
      const title = `${p.label}: ${parts.map((x) => `${x.label} ${s[x.key]}`).join(" · ") || "ไม่มี"}`;
      return `<div class="exec-col" title="${escapeHtml(title)}"><span class="exec-col-value">${p.injured}</span>${parts.map((x) => `<span class="${x.bar}" style="height:${rem(s[x.key] / max)}"></span>`).join("")}</div>`;
    })
    .join("");
  const shown = SEVERITY_PARTS.filter((x) => x.key !== "unknown" || trend6.some((p) => severityOf(p).unknown > 0));
  const spoken = trend6.map((p) => `${p.label} ${p.injured} คน`).join(", ");
  return chartCard(
    "ผู้เล่นบาดเจ็บ ณ สิ้นเดือน",
    headline,
    note,
    `<div class="exec-plot" role="img" aria-label="ผู้เล่นบาดเจ็บรายเดือน: ${escapeHtml(spoken)}">${cols}</div>${monthsRow(trend6)}
    <p class="exec-keys">${[...shown].reverse().map((x) => `<span><i class="${x.dot}"></i>${x.label}</span>`).join("")}</p>`
  );
}

export function execTrendSixHtml(trend6, { loading = false, target = EXEC_THRESHOLDS.attendance.good } = {}) {
  const hasData = trend6.some((p) => p.pct !== null || p.injured > 0);
  if (!hasData) return `<div class="card card-pad admin-chart-card"><p class="admin-chart-sub">${loading ? "กำลังโหลดข้อมูลย้อนหลัง..." : "ยังไม่มีข้อมูลเพียงพอสำหรับแสดงแนวโน้ม"}</p></div>`;
  return `<div class="exec-charts">${attendanceChartHtml(trend6, { loading, target })}${injuryChartHtml(trend6)}</div>${loading ? '<p class="admin-chart-sub">กำลังโหลดข้อมูลย้อนหลัง...</p>' : ""}`;
}

// ---------- การเข้าซ้อมรายรุ่น (เดือนนี้): ต่ำสุดอยู่บน เห็นก่อนว่าต้องตามรุ่นไหน ----------
export const AGE_ROWS_SHOWN = 5;
const AGE_FILL = { bad: "exec-age-fill exec-age-bad", warn: "exec-age-fill exec-age-warn", ok: "exec-age-fill exec-age-ok" };
const groupDelta = (g) => (g.pct === null || g.prevPct === null || g.prevPct === undefined ? null : g.pct - g.prevPct);

function ageRowHtml(g) {
  const tone = g.pct === null ? null : g.pct < EXEC_THRESHOLDS.attendance.warn ? "bad" : g.pct < WATCH_ATTENDANCE_PCT ? "warn" : "ok";
  const d = groupDelta(g);
  let change = '<span class="exec-age-change">-</span>';
  if (d === 0) change = '<span class="exec-age-change">เท่าเดิม</span>';
  else if (d > 0) change = `<span class="exec-age-change exec-delta-good">▲ ${d}</span>`;
  else if (d < 0) change = `<span class="exec-age-change exec-delta-bad">▼ ${-d}</span>`;
  const fill = tone ? `<span class="${AGE_FILL[tone]}" style="width:${g.pct}%"></span>` : "";
  return `<div class="exec-age-row">
    <span class="exec-age-name">${escapeHtml(g.ageGroup)}</span>
    <span class="exec-age-track">${fill}<span class="exec-age-target" style="left:${WATCH_ATTENDANCE_PCT}%"></span></span>
    <span class="exec-age-pct">${pctText(g.pct)}</span>${change}
  </div>`;
}

export function ageAttendanceHtml(groups) {
  if (groups.length === 0) return "";
  const sorted = [...groups].sort((a, b) => (a.pct ?? 101) - (b.pct ?? 101));
  const low = sorted[0];
  let headline = "ยังไม่มีข้อมูลเช็คชื่อเดือนนี้";
  if (low.pct !== null && low.pct >= WATCH_ATTENDANCE_PCT) headline = `ทุกรุ่นที่มีข้อมูลถึงเป้า ${WATCH_ATTENDANCE_PCT}%`;
  else if (low.pct !== null) {
    const d = groupDelta(low);
    const worstDrop = d !== null && d < 0 && groups.every((g) => groupDelta(g) === null || groupDelta(g) >= d);
    headline = `${escapeHtml(low.ageGroup)} ต่ำสุด ${low.pct}%${worstDrop && groups.length > 1 ? " และลดลงมากที่สุด" : ""}`;
  }
  const rest = sorted.slice(AGE_ROWS_SHOWN);
  const more = rest.length ? `<details class="exec-age-more"><summary>ดูอีก ${rest.length} รุ่น</summary>${rest.map(ageRowHtml).join("")}</details>` : "";
  return chartCard(
    "การเข้าซ้อมรายรุ่น เดือนนี้",
    headline,
    `เรียงจากต่ำไปสูง · เส้นประ = เป้า ${WATCH_ATTENDANCE_PCT}% · ▲▼ เทียบเดือนก่อน`,
    `<div>${sorted.slice(0, AGE_ROWS_SHOWN).map(ageRowHtml).join("")}${more}</div>
    <p class="admin-chart-sub">สีแถบ: แดง ต่ำกว่า ${EXEC_THRESHOLDS.attendance.warn}% · เหลือง ${EXEC_THRESHOLDS.attendance.warn}–${WATCH_ATTENDANCE_PCT - 1}% · เขียว ${WATCH_ATTENDANCE_PCT}% ขึ้นไป</p>`
  );
}

const WIDTH = 640;
const HEIGHT = 110;
const PAD = 6; // กันจุดปลายเส้นโดนตัดขอบ
function trendHtml(trend) {
  const pts = (key) => trend.filter((p) => p[key] !== null);
  if (pts("pct").length < 2) return '<p class="admin-chart-sub">ยังไม่มีข้อมูลเพียงพอสำหรับแสดงแนวโน้ม</p>';
  const x = (p) => (PAD + (p.day / (TREND_DAYS - 1)) * (WIDTH - PAD * 2)).toFixed(1);
  const y = (v) => (HEIGHT - 10 - (Math.max(0, Math.min(v, 100)) / 100) * (HEIGHT - 20)).toFixed(1);
  const line = (key) => pts(key).map((p, i) => `${i === 0 ? "M" : "L"}${x(p)},${y(p[key])}`).join(" ");
  const last = (key) => pts(key).at(-1);
  const dot = (key, cls) => (last(key) ? `<circle cx="${x(last(key))}" cy="${y(last(key)[key])}" r="4" class="${cls}"/>` : "");
  const grid = [0, 50, 100].map((v) => `<line x1="0" y1="${y(v)}" x2="${WIDTH}" y2="${y(v)}" class="exec-trend-grid"/>`).join("");
  return `<svg viewBox="0 0 ${WIDTH} ${HEIGHT}" width="100%" height="${HEIGHT}" preserveAspectRatio="none" role="img" aria-label="แนวโน้มเข้าซ้อมและคะแนนเฉลี่ย 30 วัน">
    ${grid}<path d="${line("pct")}" class="exec-trend-att"/>${pts("scorePct").length > 1 ? `<path d="${line("scorePct")}" class="exec-trend-score"/>` : ""}${dot("pct", "exec-trend-dot-att")}${dot("scorePct", "exec-trend-dot-score")}
  </svg>`;
}

const barCell = (pct) =>
  pct === null ? "-" : `<div class="admin-bar"><span class="admin-bar-track"><span class="admin-bar-fill" style="width:${Math.max(0, Math.min(100, pct))}%"></span></span><span class="admin-bar-value">${pct}%</span></div>`;

function groupsHtml(groups) {
  if (groups.length === 0) return '<p class="text-sm text-slate-400">ยังไม่มีนักกีฬาในทีมนี้</p>';
  const rows = groups
    .map((g) => {
      const m = g.match;
      return `<tr>
        <td class="emphasis">${escapeHtml(g.ageGroup)}</td>
        <td>${g.players}</td>
        <td class="exec-bar-cell">${barCell(g.pct)}</td>
        <td>${g.score === null ? "-" : g.score}</td>
        <td>${pctText(g.plan.onTimePct)}</td>
        <td>${m.win + m.draw + m.lose ? `${m.win}-${m.draw}-${m.lose}` : "-"}</td>
        <td>${g.injured}</td>
      </tr>`;
    })
    .join("");
  return `<div class="table-wrap"><table class="pro-table">
    <thead><tr><th>รุ่น</th><th>นักกีฬา</th><th>เข้าซ้อม</th><th>คะแนน</th><th>แผนตรงเวลา</th><th>ผลแข่ง</th><th>บาดเจ็บ</th></tr></thead>
    <tbody>${rows}</tbody></table></div>`;
}

const WATCH_BADGE = { bad: "badge-danger", warn: "badge-warning" };
// แถบสัดส่วน: ส่วนสี = ครั้งที่ส่งแผนสาย จากแผนที่ส่งทั้งหมดของเดือน — เรียงจากสัดส่วนมากไปน้อย
function lateCoachesHtml(items) {
  return [...items]
    .sort((a, b) => b.late / b.total - a.late / a.total || b.late - a.late)
    .map(
      (c) => `<div class="watch-coach"><span class="watch-coach-name">${escapeHtml(c.name)}</span>
        <span class="watch-track"><span class="watch-fill" style="width:${Math.round((c.late / c.total) * 100)}%"></span></span>
        <span class="watch-coach-count">สาย ${c.late}/${c.total}</span></div>`
    )
    .join("");
}

function watchHtml(watch) {
  const injury = watch.find((w) => w.kind === "injury");
  const coaches = watch.filter((w) => w.kind === "coach");
  const others = watch.filter((w) => !["injury", "group", "coach"].includes(w.kind));
  const parts = [];
  // รุ่นที่เข้าซ้อมต่ำอยู่ในการ์ดรายรุ่นด้านบนแล้ว ไม่ซ้ำที่นี่
  if (!injury && coaches.length === 0 && others.length === 0) parts.push('<p class="text-sm text-slate-500">ไม่มีเรื่องบาดเจ็บรุนแรงหรือแผนส่งสายที่ต้องจับตา</p>');
  if (injury) {
    parts.push(`<div class="watch-alert"><span class="watch-alert-icon">${icon("heart-pulse")}</span><span class="watch-alert-count">${injury.count}</span><span>นักกีฬาบาดเจ็บรุนแรง</span></div>`);
  }
  if (coaches.length > 0) {
    parts.push(`<p class="watch-heading">โค้ชที่ส่งแผนสาย</p>${lateCoachesHtml(coaches)}<p class="watch-note">ส่วนสี = ครั้งที่สาย · ทั้งแถบ = แผนที่ส่งทั้งหมด</p>`);
  }
  parts.push(...others.map((w) => `<div class="exec-row"><span>${escapeHtml(w.text)}</span><span class="badge ${WATCH_BADGE[w.tone]}">${escapeHtml(w.tag)}</span></div>`));
  return parts.join("");
}

const THAI_MONTHS_FULL = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
// "2026-12-18" -> "18 ธันวาคม 2569"
function thaiFullDate(dateStr) {
  const [y, m, d] = dateStr.split("-").map(Number);
  return `${d} ${THAI_MONTHS_FULL[m - 1]} ${y + 543}`;
}

// trendLoading = ข้อมูลย้อนหลังเกิน 2 เดือนกำลังโหลดตามมา (ส่วนบนขึ้นก่อน แล้ว UI ค่อยแทนกราฟด้วย execTrendSixHtml)
export function execDashboardHtml(model, { team = "", teamLogo = "", monthLabel = "", trendLoading = false } = {}) {
  const k = model.kpis;
  return `<div class="exec-dash space-y-4">
    <div class="exec-dash-head">${teamLogo}<div class="exec-dash-title"><h2 class="section-title">${escapeHtml(team)}</h2><p class="admin-chart-sub">ภาพรวมเดือน${escapeHtml(monthLabel)} · นักกีฬา ${k.players} คน ${k.groupCount} รุ่นอายุ · ข้อมูล ณ ${escapeHtml(thaiFullDate(model.today))}</p></div><button type="button" id="exec-pdf-btn" class="btn btn-secondary btn-sm no-print">ดาวน์โหลดรายงาน PDF</button></div>
    ${kpiHtml(k, model.status)}
    <div id="exec-trend6">${execTrendSixHtml(model.trend6, { loading: trendLoading })}</div>
    ${ageAttendanceHtml(model.groups)}
    <div class="card card-pad admin-chart-card exec-keep">
      <h4 class="admin-chart-title">สรุปเดือนนี้</h4>
      <ul class="exec-summary">${model.summary.map((s) => `<li>${escapeHtml(s)}</li>`).join("")}</ul>
    </div>
    <details class="exec-more no-print">
      <summary>ดูรายละเอียดเพิ่มเติม (แนวโน้ม 30 วัน · เทียบรุ่นอายุ · ควรจับตา · ผลแข่ง)</summary>
      <div class="space-y-4 exec-more-body">
        <div class="card card-pad admin-chart-card">
          <h4 class="admin-chart-title">แนวโน้ม 30 วัน</h4>
          ${trendHtml(model.trend)}
          <p class="exec-legend"><span class="exec-legend-att">เข้าซ้อม ${pctText(k.attendance.pct)}</span><span class="exec-legend-score">คะแนนเฉลี่ย ${k.score.value === null ? "-" : `${k.score.value} / 4`} (แสดงเป็น % ของเต็ม)</span></p>
        </div>
        <div class="card card-pad admin-chart-card"><h4 class="admin-chart-title">เปรียบเทียบรุ่นอายุ (เดือนนี้)</h4>${groupsHtml(model.groups)}</div>
        <div class="card card-pad admin-chart-card"><h4 class="admin-chart-title">ควรจับตา</h4>${watchHtml(model.watch)}</div>
        <div class="card card-pad admin-chart-card"><h4 class="admin-chart-title">ผลการแข่งขัน · ${TREND_MONTHS} เดือนล่าสุด</h4>${matchReviewHtml(model.matchReview)}</div>
      </div>
    </details>
  </div>`;
}
