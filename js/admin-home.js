// Home ของแอดมินในหน้าทีม: ภาพรวมของทีมที่เลือก "วันนี้" (ตรรกะล้วนๆ + HTML เป็นสตริง ไม่พึ่ง DOM/Firebase เพื่อเทสต์ใน Node ได้)
// ต่อรุ่นอายุ: เช็คชื่อวันนี้ครบไหม · ส่งแผนฝึกซ้อมแล้วไหม · โค้ชของรุ่นนั้นส่งรายงานแล้วไหม · นักกีฬาบาดเจ็บอยู่กี่คน
// กติกาเดียวกับเตือนในหน้า Home ของโค้ช (checkTodayReminders): แผนต้องส่งเฉพาะวันซ้อมของทีมที่ไม่ได้กดวันไม่มีซ้อม
import { buildAvgScoreSparklineSvg, buildProgressRingSvg, computeAvgScore, escapeHtml, isRecordOfCoach } from "./ui-utils.js";
import { icon } from "./icons.js";
import { thaiLongDate } from "./exec-home.js";
import { ageGroupsOf } from "./player-gallery.js";
import { addDaysToDate } from "./coach-meetings.js";

const HEALED = "หายแล้ว";

// รายงานบาดเจ็บที่ยังค้างอยู่ = ยังไม่หายและยังไม่มีวันกลับมาซ้อมจริง
export const isInjuryActive = (r) => !!r && r.status !== HEALED && !r.actualReturnDate;

// วันนี้เป็นวันแบบไหน: training = วันซ้อม (มีรอบเช็คชื่อที่ไม่ใช่วันไม่มีซ้อม หรือเป็นวันซ้อมของทีม) · no_training = กดวันไม่มีซ้อมแล้ว · rest = ไม่ใช่วันซ้อมของทีม
export function dayKind({ session, trainsToday }) {
  if (session?.noTraining) return "no_training";
  return session || trainsToday ? "training" : "rest";
}

export const DAY_KIND_LABEL = { training: "วันซ้อม", no_training: "วันไม่มีซ้อม", rest: "ไม่ใช่วันซ้อมของทีม" };

// input: { today, trainsToday, players, coaches (เฉพาะโค้ชที่อนุมัติแล้วของทีม), sessions (วันนี้), attendance (วันนี้), plans (วันนี้), reports (วันนี้), injuries (ทั้งหมดของทีม), pendingApprovals }
export function adminHomeModel({ today, trainsToday = false, players: allPlayers = [], coaches = [], sessions = [], attendance = [], plans = [], reports = [], injuries: allInjuries = [], pendingApprovals = 0, ageGroup = "" }) {
  // ตัวกรองรุ่นอายุ (ว่าง = ทุกรุ่น): แถวรายรุ่น/จำนวนบาดเจ็บ/สรุปนับเฉพาะรุ่นที่เลือก — คำขอลงทะเบียนเป็นของทั้งระบบ ไม่กรอง
  const players = ageGroup ? allPlayers.filter((p) => p.ageGroup === ageGroup) : allPlayers;
  const injuries = ageGroup ? allInjuries.filter((r) => r.ageGroup === ageGroup) : allInjuries;
  const kind = dayKind({ session: sessions[0], trainsToday });
  const sessionIds = new Set(sessions.map((s) => s.id));
  const statusByPlayer = new Map();
  for (const a of attendance) if (sessionIds.has(a.sessionId) && a.status) statusByPlayer.set(a.playerId, a.status);
  const active = injuries.filter(isInjuryActive);
  const injuredByGroup = new Map();
  for (const r of active) injuredByGroup.set(r.ageGroup, (injuredByGroup.get(r.ageGroup) || 0) + 1);

  const rows = ageGroupsOf(players).map((ageGroup) => {
    const roster = players.filter((p) => p.ageGroup === ageGroup);
    const groupCoaches = coaches.filter((c) => (c.ageGroups || []).includes(ageGroup));
    const checked = roster.filter((p) => statusByPlayer.has(p.id)).length;
    const required = kind === "training";
    const checkin = !required ? "off" : checked >= roster.length && roster.length > 0 ? "done" : checked > 0 ? "partial" : "none";
    const plan = !required ? "off" : plans.some((p) => (p.ageGroups || []).includes(ageGroup)) ? "ok" : "missing";
    const report = !required ? "off" : groupCoaches.length === 0 ? "nocoach" : reports.some((r) => groupCoaches.some((c) => isRecordOfCoach(r, c))) ? "ok" : "missing";
    return {
      ageGroup,
      coaches: groupCoaches.map((c) => c.name ?? "-"),
      playerCount: roster.length,
      checkedCount: checked,
      attendedCount: roster.filter((p) => ATTENDED_CODES.has(String(statusByPlayer.get(p.id)))).length,
      checkin,
      plan,
      report,
      injured: injuredByGroup.get(ageGroup) || 0
    };
  });

  return {
    today,
    kind,
    rows,
    summary: {
      notChecked: rows.filter((r) => r.checkin === "none" || r.checkin === "partial").length,
      plansMissing: rows.filter((r) => r.plan === "missing").length,
      reportsMissing: rows.filter((r) => r.report === "missing").length,
      injured: active.length,
      pendingApprovals
    }
  };
}

const CHIP = { done: "ok", ok: "ok", partial: "warn", missing: "warn", none: "bad", nocoach: "off", off: "off" };
const CHECKIN_TEXT = { done: "เช็คชื่อแล้ว", partial: "เช็คบางส่วน", none: "ยังไม่เช็คชื่อ", off: "-" };
const PLAN_TEXT = { ok: "ส่งแผนแล้ว", missing: "ยังไม่ส่งแผน", off: "-" };
const REPORT_TEXT = { ok: "ส่งรายงานแล้ว", missing: "ยังไม่ส่งรายงาน", nocoach: "ไม่มีโค้ช", off: "-" };
const SENT_SHORT = { ok: "✓ ส่งแล้ว", missing: "ยังไม่ส่ง", nocoach: "ไม่มีโค้ช", off: "-" };

export const statTile = (iconName, label, value, tone, go = "") => {
  const cls = `coach-stat${tone ? ` coach-stat-${tone}` : ""}${go ? " coach-stat-link" : ""}`;
  const body = `${icon(iconName)}<span class="coach-stat-value">${value}</span><span class="coach-stat-label">${escapeHtml(label)}${go ? " ›" : ""}</span>`;
  return go ? `<button type="button" class="${cls}" data-home-go="${escapeHtml(go)}">${body}</button>` : `<div class="${cls}">${body}</div>`;
};

// ความคืบหน้าของวันนี้รวมทุกรุ่น: เช็คชื่อครบ + ส่งแผน + ส่งรายงาน (นับเฉพาะช่องที่ต้องทำ)
export function dayProgress(rows) {
  const states = rows.flatMap((r) => [r.checkin, r.plan, r.report]).filter((s) => s !== "off" && s !== "nocoach");
  return { done: states.filter((s) => s === "done" || s === "ok").length, total: states.length };
}

// แถบทีมด้านบน (โลโก้ วันที่ ชนิดของวัน ชื่อทีม ความคืบหน้าวันนี้) — ใช้ร่วมกับ Home ของผู้บริหาร (exec-home.js)
export function adminHeroHtml(model, team, logoHtml) {
  const { done, total } = dayProgress(model.rows);
  const percent = total ? Math.round((done / total) * 100) : 0;
  return `<div class="coach-hero">
    ${logoHtml ? `<span class="exec-hero-logo">${logoHtml}</span>` : ""}
    <div class="coach-hero-text">
      <p class="coach-hero-line">${escapeHtml([thaiLongDate(model.today), DAY_KIND_LABEL[model.kind]].join(" · "))}</p>
      <p class="coach-hero-name">${escapeHtml(team)}</p>
      ${total ? `<p class="coach-hero-line">งานวันนี้ของทุกรุ่น ครบแล้ว ${done} จาก ${total}</p>` : ""}
    </div>
    ${total ? buildProgressRingSvg(done, total, `${percent}%`, `งานวันนี้ครบแล้ว ${percent} เปอร์เซ็นต์`) : ""}
  </div>`;
}

const cell = (label, state, text, title) =>
  `<span class="admin-cell"><span class="admin-cell-label">${label}</span><span class="coach-chip coach-chip-${CHIP[state]}" title="${escapeHtml(title)}">${escapeHtml(text)}</span></span>`;

function rowHtml(r) {
  const who = r.coaches.length ? escapeHtml(r.coaches.join(", ")) : '<span class="text-slate-400">ยังไม่มีโค้ช</span>';
  const injured = r.injured > 0 ? ` <span class="coach-chip coach-chip-warn">บาดเจ็บ ${r.injured}</span>` : "";
  const count = r.checkin === "off" ? "-" : `${r.checkin === "done" ? "✓ " : ""}${r.checkedCount}/${r.playerCount}`;
  return `<div class="admin-day-row">
    <div class="admin-day-who"><span class="admin-day-age">${escapeHtml(r.ageGroup)}</span><span class="admin-day-coaches">${who}${injured}</span></div>
    ${cell("เช็คชื่อ", r.checkin, count, CHECKIN_TEXT[r.checkin])}
    ${cell("แผนฝึก", r.plan, SENT_SHORT[r.plan], PLAN_TEXT[r.plan])}
    ${cell("รายงาน", r.report, SENT_SHORT[r.report], REPORT_TEXT[r.report])}
  </div>`;
}

// tilesHtml = การ์ดตัวเลขชุดอื่นแทนชุดมาตรฐาน (Home ของทีมหลังบ้าน) · afterTilesHtml = ส่วนที่แทรกระหว่างการ์ดตัวเลขกับตารางรายรุ่น
export function adminHomeHtml(model, { team = "", logoHtml = "", showApprovals = true, tilesHtml = "", afterTilesHtml = "" } = {}) {
  const { summary: s, rows, kind } = model;
  const off = kind !== "training";
  const tone = (n) => (off ? "" : n > 0 ? "warn" : "ok");
  const tiles = [
    statTile("users", "รุ่นที่เช็คชื่อไม่ครบ", off ? "-" : s.notChecked, off ? "" : s.notChecked > 0 ? "bad" : "ok"),
    statTile("clipboard-list", "รุ่นที่ยังไม่ส่งแผน", off ? "-" : s.plansMissing, tone(s.plansMissing)),
    statTile("file-text", "รุ่นที่ยังไม่ส่งรายงาน", off ? "-" : s.reportsMissing, tone(s.reportsMissing)),
    statTile("heart-pulse", "นักกีฬาบาดเจ็บอยู่", s.injured, s.injured > 0 ? "warn" : "ok", "injury"),
    showApprovals ? statTile("user-plus", "คำขอลงทะเบียนรออนุมัติ", s.pendingApprovals, s.pendingApprovals > 0 ? "warn" : "ok", "approvals") : ""
  ].join("");
  const body =
    rows.length === 0
      ? '<p class="text-sm text-slate-400">ยังไม่มีนักกีฬาในทีมนี้</p>'
      : `<div class="admin-day-row admin-day-head"><span>รุ่น · โค้ช</span><span>เช็คชื่อ</span><span>แผนฝึก</span><span>รายงาน</span></div>${rows.map(rowHtml).join("")}`;
  return `${adminHeroHtml(model, team, logoHtml)}
    <div class="coach-stats">${tilesHtml || tiles}</div>
    ${afterTilesHtml}
    <div class="card card-pad home-card"><h3 class="section-title">สถานะวันนี้รายรุ่น</h3><div>${body}</div></div>`;
}

// ---------- กราฟที่ย้ายมาจาก Dashboard (ตามตัวกรองรุ่นอายุ) ----------
// สถานะที่นับว่า "มาซ้อม" ตามสูตรของ Dashboard (A หรือค่าประเมิน 1-4) — ลา/บาดเจ็บ/พักฟื้นนับเป็นไม่มา
export const ATTENDED_CODES = new Set(["A", "1", "2", "3", "4"]);
export const TREND_DAYS = 30;

const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const round1 = (v) => Math.round(v * 10) / 10;

// input: players ของทีม, attendance (อย่างน้อย 60 วันล่าสุด รวมเดือนนี้), today, ageGroup ("" = ทุกรุ่น)
// คืน { trend: { points[{date,avg}], current, previous, delta }, groups[{ageGroup, pct, avgScore, records}] }
//   trend = คะแนนเฉลี่ยรายวัน 30 วันล่าสุด เทียบค่าเฉลี่ย 30 วันก่อนหน้า · groups = เดือนนี้ แยกตามรุ่น (% มาซ้อม, คะแนนเฉลี่ย)
export function adminChartsModel({ players = [], attendance = [], today, ageGroup = "" }) {
  const scoped = ageGroup ? players.filter((p) => p.ageGroup === ageGroup) : players;
  const groupOf = new Map(scoped.map((p) => [p.id, p.ageGroup]));
  const records = attendance.filter((r) => groupOf.has(r.playerId));

  const curStart = addDaysToDate(today, -(TREND_DAYS - 1));
  const prevStart = addDaysToDate(curStart, -TREND_DAYS);
  const inRange = (r, from, to) => r.date >= from && r.date <= to;
  const scoreOf = (list) => list.map((r) => computeAvgScore(r.scores)).filter((v) => v !== null);

  const cur = records.filter((r) => inRange(r, curStart, today));
  const byDate = new Map();
  for (const r of cur) {
    const v = computeAvgScore(r.scores);
    if (v !== null) byDate.set(r.date, [...(byDate.get(r.date) || []), v]);
  }
  const points = [...byDate].map(([date, v]) => ({ date, avg: mean(v) })).sort((a, b) => a.date.localeCompare(b.date));
  const current = mean(scoreOf(cur));
  const previous = mean(scoreOf(records.filter((r) => inRange(r, prevStart, addDaysToDate(curStart, -1)))));

  const month = today.slice(0, 7);
  const monthRecords = records.filter((r) => String(r.date).startsWith(month) && r.status);
  const groups = ageGroupsOf(scoped).map((g) => {
    const rs = monthRecords.filter((r) => groupOf.get(r.playerId) === g);
    const attended = rs.filter((r) => ATTENDED_CODES.has(String(r.status))).length;
    const score = mean(scoreOf(rs));
    return { ageGroup: g, pct: rs.length ? Math.round((attended / rs.length) * 100) : null, avgScore: score === null ? null : round1(score), records: rs.length };
  });

  return { trend: { points, current, previous, delta: current !== null && previous !== null ? current - previous : null }, groups };
}

const barRow = (label, pct, text) =>
  `<div class="admin-bar"><span class="admin-bar-label">${escapeHtml(label)}</span><span class="admin-bar-track"><span class="admin-bar-fill" style="width:${Math.max(0, Math.min(100, pct))}%"></span></span><span class="admin-bar-value">${escapeHtml(text)}</span></div>`;

export function adminChartsHtml(model) {
  const { trend, groups } = model;
  const arrow = trend.delta === null ? "" : trend.delta >= 0.05 ? ` · เทียบ 30 วันก่อนหน้า ↑ +${round1(trend.delta)}` : trend.delta <= -0.05 ? ` · เทียบ 30 วันก่อนหน้า ↓ ${round1(trend.delta)}` : " · เทียบ 30 วันก่อนหน้า → คงที่";
  const trendSub = trend.current === null ? "ยังไม่มีคะแนนใน 30 วันล่าสุด" : `เฉลี่ย ${round1(trend.current)} / 4${arrow}`;
  const empty = '<p class="admin-chart-sub">ยังไม่มีข้อมูลเดือนนี้</p>';
  const pctRows = groups.filter((g) => g.pct !== null).map((g) => barRow(g.ageGroup, g.pct, `${g.pct}%`)).join("");
  const scoreRows = groups.filter((g) => g.avgScore !== null).map((g) => barRow(g.ageGroup, (g.avgScore / 4) * 100, String(g.avgScore))).join("");
  return `<div class="admin-chart-grid admin-home-charts">
    <div class="card card-pad home-card admin-chart-card">
      <h4 class="admin-chart-title">คะแนนประเมินเฉลี่ย 30 วัน</h4>
      <div class="admin-chart-line">${buildAvgScoreSparklineSvg(trend.points)}</div>
      <p class="admin-chart-sub">${escapeHtml(trendSub)}</p>
    </div>
    <div class="card card-pad home-card admin-chart-card">
      <h4 class="admin-chart-title">% เข้าร่วมฝึกซ้อมแต่ละรุ่น (เดือนนี้)</h4>
      ${pctRows || empty}
    </div>
    <div class="card card-pad home-card admin-chart-card">
      <h4 class="admin-chart-title">คะแนนเฉลี่ยแต่ละรุ่น (เต็ม 4 · เดือนนี้)</h4>
      ${scoreRows || empty}
    </div>
  </div>`;
}