// รายงานประจำเดือน (print.html): ตัวเลขและ HTML ของบทสรุป ผลงานโค้ช นักกีฬาดีเด่น การประชุม และ Event เดือนถัดไป
// ตรรกะล้วนๆ (ไม่พึ่ง DOM/Firebase) เทสต์ใน Node ได้ — print.js โหลดข้อมูลแล้วส่งเข้ามา
import { SCORE_CATEGORIES, ageGroupNumber, coachDayStats, computeAvgScore, escapeHtml, trainingDatesForMonth } from "./ui-utils.js";
import { mergeCoachRows, teamKpis } from "./print-coach-summary.js";
import { isTalkMeeting, recapDocId, recapStatus } from "./coach-meetings.js";
import { eventMonthStats, eventRowsHtml, teamEventsModel, typeLabel } from "./team-events.js";

// ---------- ผลงานโค้ช ----------
// data = { sessions, attendance, plans, reports, matchReports, eventDocs } ของทีมในเดือนนั้น
// โค้ชที่ยังไม่ระบุรุ่นอายุไม่มีเกณฑ์ต้องส่งของตัวเอง จึงไม่นับในผลงานโค้ชของรายงาน (ผู้ใช้กำหนด 31 ธ.ค. 2026)
export const reportedCoaches = (coaches) => coaches.filter((c) => (c.ageGroups || []).length > 0);

export function coachMonth({ team, month, coaches, players, data, today }) {
  const stats = coaches.map((coach) => {
    const dates = trainingDatesForMonth(team, month, { ageGroups: coach.ageGroups || [], sessions: data.sessions, eventDocs: data.eventDocs, matchReports: data.matchReports, today });
    return { coach, ...coachDayStats({ dates, coach, sessions: data.sessions, attendance: data.attendance, plans: data.plans, reports: data.reports, players }) };
  });
  const rows = mergeCoachRows({
    coaches,
    planRows: stats.map((s) => ({ coach: s.coach, ...s.plan })),
    checkinRows: stats.map((s) => ({ coach: s.coach, ...s.checkin, checkinDays: s.checkin.days })),
    reportRows: stats.map((s) => ({ coach: s.coach, ...s.report, matchDays: s.report.days })),
    consistencyRows: stats.map((s) => ({ coach: s.coach, completePercent: s.quota ? Math.round((s.complete / s.quota) * 100) : null }))
  }).map((row, i) => ({ ...row, quota: stats[i].quota }));

  const byDate = new Map();
  for (const s of stats) {
    for (const d of s.byDate) {
      if (!byDate.has(d.date)) byDate.set(d.date, []);
      byDate.get(d.date).push(d);
    }
  }
  const trend = (key) =>
    [...byDate.keys()].sort().map((date) => {
      const list = byDate.get(date);
      const n = (state) => list.filter((d) => d[key] === state).length;
      return { date, onTime: n("onTime"), late: n("late"), none: n("none") };
    });

  const quota = stats.reduce((sum, s) => sum + s.quota, 0);
  const complete = stats.reduce((sum, s) => sum + s.complete, 0);
  return {
    rows,
    kpi: teamKpis(rows),
    completePct: quota ? Math.round((complete / quota) * 100) : null,
    daily: { plan: trend("plan"), checkin: trend("checkin"), report: trend("report") }
  };
}

// ---------- วันที่หักจากเกณฑ์ ----------
// แยกตามชุดรุ่นของโค้ช: วันในปฏิทินที่ไม่นับ พร้อมเหตุผล — ให้ผู้อ่านตรวจได้ว่าตัวเลขของรุ่นไหนลดเพราะอะไร
export function quotaDeductions({ team, month, coaches, data, today }) {
  const calendar = trainingDatesForMonth(team, month, { today });
  const reasonOf = (date, groups) => {
    const hit = (list) => (list || []).some((g) => groups.includes(g));
    if (data.matchReports.some((m) => m.date === date && groups.includes(m.ageGroup)) || data.sessions.some((s) => s.date === date && hit(s.matchDayAgeGroups))) return "แข่ง";
    for (const e of data.eventDocs.flatMap((d) => d.events || [])) {
      if (!hit(e.ageGroups)) continue;
      if (e.type === "change-day") {
        if (e.oldDate === date) return "เลื่อนวันซ้อม";
      } else if ((e.impact === "no-training" || (e.type === "coach-leave" && (e.changes || []).includes("งดซ้อม"))) && e.start <= date && date <= (e.end || e.start)) {
        return typeLabel(e.type);
      }
    }
    return "Event งดซ้อม";
  };
  const byGroups = new Map();
  for (const coach of coaches) {
    const groups = [...(coach.ageGroups || [])].sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b));
    const label = groups.join(", ");
    if (!label || byGroups.has(label)) continue;
    const kept = new Set(trainingDatesForMonth(team, month, { ageGroups: groups, sessions: data.sessions, eventDocs: data.eventDocs, matchReports: data.matchReports, today }));
    // เรียงเป็นช่วง: วันที่ติดกันในปฏิทินวันซ้อมและเหตุผลเดียวกันรวมเป็นช่วงเดียว
    const spans = [];
    calendar.forEach((date, i) => {
      if (kept.has(date)) return;
      const reason = reasonOf(date, groups);
      const last = spans.at(-1);
      if (last && last.reason === reason && last.index === i - 1) Object.assign(last, { end: date, index: i });
      else spans.push({ reason, start: date, end: date, index: i });
    });
    const count = calendar.filter((d) => !kept.has(d)).length;
    byGroups.set(label, { label, count, spans: spans.map(({ reason, start, end }) => ({ reason, start, end })) });
  }
  return { calendarDays: calendar.length, groups: [...byGroups.values()].filter((g) => g.count > 0).sort((a, b) => ageGroupNumber(a.label) - ageGroupNumber(b.label)) };
}

export function quotaDeductionsHtml({ groups }) {
  if (!groups.length) return "<p>ไม่มีรุ่นที่ถูกหักวัน</p>";
  const day = (d) => Number(d.slice(8, 10));
  return groups
    .map((g) => {
      const byReason = new Map();
      for (const s of g.spans) {
        if (!byReason.has(s.reason)) byReason.set(s.reason, []);
        byReason.get(s.reason).push(s.start === s.end ? `${day(s.start)}` : `${day(s.start)}–${day(s.end)}`);
      }
      const detail = [...byReason].map(([reason, days]) => `${reason} วันที่ ${days.join(", ")}`).join(" · ");
      return `<p><strong>${escapeHtml(g.label)}</strong> หัก ${g.count} วัน: ${escapeHtml(detail)}</p>`;
    })
    .join("");
}

// ---------- เทียบกับเดือนก่อน ----------
export function deltaHtml(current, previous, prevLabel, { neutral = false } = {}) {
  if (current === null || current === undefined || previous === null || previous === undefined) return '<span class="report-delta">ไม่มีข้อมูลเดือนก่อน</span>';
  const diff = current - previous;
  if (diff === 0) return `<span class="report-delta">เท่ากับ ${escapeHtml(prevLabel)}</span>`;
  const tone = neutral ? "report-delta" : diff > 0 ? "report-delta report-delta-up" : "report-delta report-delta-down";
  return `<span class="${tone}">${diff > 0 ? "▲" : "▼"} ${Math.abs(diff)} จาก ${escapeHtml(prevLabel)}</span>`;
}

// บทสรุป 3 ข้อ: ผลงานเดือนนี้ · เรื่องที่ต้องติดตาม · เดือนหน้า
export function summaryLines({ completePct, prevCompletePct, planPct, prevLabel, attention, injuriesOpen, next }) {
  let work = "ยังไม่มีวันซ้อมให้สรุปในเดือนนี้";
  if (completePct !== null) {
    const diff = prevCompletePct === null ? 0 : completePct - prevCompletePct;
    const change = prevCompletePct === null ? "" : diff === 0 ? ` (เท่ากับ ${prevLabel})` : ` (${diff > 0 ? "ดีขึ้น" : "ลดลง"} ${Math.abs(diff)} จาก ${prevLabel})`;
    work = `ส่งงานครบทั้ง 3 อย่าง ${completePct}% ของวันซ้อม${change}${planPct === null ? "" : ` · แผนการฝึกซ้อมตรงเวลา ${planPct}%`}`;
  }

  const watch = [];
  if (attention.length) watch.push(`${attention[0].coach.name ?? "-"} ${attention[0].flags[0]?.text ?? ""}`.trim() + (attention.length > 1 ? ` และโค้ชอีก ${attention.length - 1} คน` : ""));
  if (injuriesOpen > 0) watch.push(`นักกีฬาบาดเจ็บยังไม่หาย ${injuriesOpen} ราย`);

  let ahead = "โหลดข้อมูล Event ไม่สำเร็จ";
  if (next) {
    const parts = [];
    if (next.stats.matches) parts.push(`นัดแข่ง ${next.stats.matches} นัด`);
    if (next.stats.noTrainingDays) parts.push(`งดซ้อม ${next.stats.noTrainingDays} วัน`);
    if (next.stats.leaves) parts.push(`โค้ชลา ${next.stats.leaves} ครั้ง`);
    if (!parts.length) parts.push(next.stats.total ? `มี Event ${next.stats.total} รายการ` : "ยังไม่มี Event ที่แจ้ง");
    if (next.missing) parts.push(`โค้ช ${next.missing} คนยังไม่แจ้ง Event`);
    ahead = parts.join(" · ");
  }
  return [
    ["ผลงานเดือนนี้", work],
    ["ต้องติดตาม", watch.join(" · ") || "ไม่มีเรื่องค้าง โค้ชส่งงานครบและตรงเวลา"],
    ["เดือนหน้า", ahead]
  ];
}

export const summaryHtml = (lines) => lines.map(([label, text]) => `<div class="report-summary-row"><span>${escapeHtml(label)}</span><p>${escapeHtml(text)}</p></div>`).join("");

// ---------- นักกีฬาซ้อมดีเด่น ----------
export const TOP_ATHLETE_MIN_ATTENDANCE = 0.75;
const millis = (r) => (r?.updatedAt && typeof r.updatedAt.toDate === "function" ? r.updatedAt.toDate().getTime() : 0);
const mean = (list) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);
const athleteName = (p) => {
  const full = String(p.fullName || "").trim();
  const nick = String(p.nickname || "").trim();
  return full && nick ? `${full} (${nick})` : full || nick || "-";
};

// รุ่นละ 1 คน จากคะแนนที่โค้ชให้ตอนเช็คชื่อ: มาซ้อม (A) อย่างน้อย 75% ของวันที่รุ่นนั้นเช็คชื่อ
// คะแนนเฉลี่ยสูงสุด → เท่ากันดูจำนวนวันที่มา → ยังเท่ากันแสดงทุกคน
export function topAthletes({ players, attendance, sessions = [], month }) {
  const sessionDate = new Map(sessions.map((s) => [s.id, s.date]));
  const latest = new Map(); // `${playerId}|${date}` -> บันทึกล่าสุดของวันนั้น
  for (const r of attendance) {
    const date = r.date || sessionDate.get(r.sessionId);
    if (!r.playerId || !date || !date.startsWith(month)) continue;
    const key = `${r.playerId}|${date}`;
    const prev = latest.get(key);
    if (!prev || millis(r) >= millis(prev)) latest.set(key, { ...r, date });
  }
  const byPlayer = new Map();
  for (const r of latest.values()) {
    if (!byPlayer.has(r.playerId)) byPlayer.set(r.playerId, []);
    byPlayer.get(r.playerId).push(r);
  }

  const ageGroups = [...new Set(players.map((p) => p.ageGroup).filter(Boolean))].sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b));
  return ageGroups.map((ageGroup) => {
    const group = players.filter((p) => p.ageGroup === ageGroup);
    const checkedDays = new Set(group.flatMap((p) => (byPlayer.get(p.id) || []).map((r) => r.date))).size;
    const ranked = group
      .map((p) => {
        const present = (byPlayer.get(p.id) || []).filter((r) => r.status === "A");
        const scored = present.filter((r) => computeAvgScore(r.scores) !== null);
        return {
          name: athleteName(p),
          attended: present.length,
          avg: mean(scored.map((r) => computeAvgScore(r.scores))),
          categories: SCORE_CATEGORIES.map((c) => mean(scored.map((r) => r.scores?.[c.key]).filter((v) => typeof v === "number")))
        };
      })
      .filter((a) => a.avg !== null && a.attended >= checkedDays * TOP_ATHLETE_MIN_ATTENDANCE)
      .sort((a, b) => b.avg - a.avg || b.attended - a.attended || a.name.localeCompare(b.name, "th"));
    const first = ranked[0];
    const winners = first ? ranked.filter((a) => a.avg.toFixed(2) === first.avg.toFixed(2) && a.attended === first.attended) : [];
    return { ageGroup, checkedDays, winners };
  });
}

const score = (v) => (v === null ? "-" : v.toFixed(1));

export function topAthletesHtml(groups) {
  if (!groups.some((g) => g.checkedDays > 0)) return '<p class="text-sm text-slate-500">ยังไม่มีคะแนนเช็คชื่อในเดือนนี้</p>';
  const rows = groups
    .flatMap((g) =>
      g.winners.map(
        (a) => `<tr><td class="emphasis">${escapeHtml(g.ageGroup)}</td><td>${escapeHtml(a.name)}</td><td class="emphasis">${score(a.avg)}</td><td>${a.attended} / ${g.checkedDays}</td>${a.categories.map((v) => `<td>${score(v)}</td>`).join("")}</tr>`
      )
    )
    .join("");
  const table = rows
    ? `<div class="card table-wrap"><table class="pro-table"><thead><tr><th>รุ่น</th><th>นักกีฬา</th><th>เฉลี่ย (เต็ม 4)</th><th>มาซ้อม</th><th>ร่างกาย</th><th>ทักษะบอล</th><th>อ่านเกม</th><th>ทัศนคติ</th></tr></thead><tbody>${rows}</tbody></table></div>`
    : "";
  // รุ่นที่ไม่มีรายชื่อรวมเป็นบรรทัดเดียว ไม่กินแถวในตาราง
  const without = (checked) => groups.filter((g) => !g.winners.length && g.checkedDays > 0 === checked).map((g) => g.ageGroup);
  const notes = [
    ["ไม่มีผู้เข้าเกณฑ์", without(true)],
    ["ยังไม่มีคะแนนเช็คชื่อ", without(false)]
  ]
    .filter(([, list]) => list.length)
    .map(([label, list]) => `${label}: ${list.join(", ")}`)
    .join(" · ");
  return table + (notes ? `<p class="text-xs text-slate-500 mt-2">${escapeHtml(notes)}</p>` : "");
}

// ---------- การส่งงานรายวัน (แถบสี) ----------
// ช่องละหนึ่งวันซ้อม ยิ่งเข้ม = สัดส่วนโค้ชที่ทำตรงเวลามาก · ตัวเลขท้ายแถว = % จากจำนวนที่ต้องส่งทั้งเดือน
const HEAT = ["#E1F5EE", "#9FE1CB", "#5DCAA5", "#1D9E75", "#085041"];
const heatColor = (onTime, total) => (total ? HEAT[onTime === total ? 4 : Math.floor((onTime / total) * 4)] : "#f1f5f9");
const weekdayFromMonday = (date) => (new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7;

export function trendStripsHtml(daily) {
  const dates = daily.plan.map((d) => d.date);
  if (!dates.length) return '<p class="text-sm text-slate-500">ยังไม่มีวันซ้อมให้แสดง</p>';
  const rows = [
    ["plan", "แผน", "ไม่ส่ง"],
    ["checkin", "เช็คชื่อ", "ไม่เช็ค"],
    ["report", "รายงาน", "ไม่ส่ง"]
  ]
    .map(([key, label, noneLabel]) => {
      const sum = (f) => daily[key].reduce((a, d) => a + d[f], 0);
      const [onTime, late, none] = [sum("onTime"), sum("late"), sum("none")];
      const total = onTime + late + none;
      const pct = (n) => (total ? Math.round((n / total) * 100) : 0);
      const cells = daily[key]
        .map((d) => {
          const all = d.onTime + d.late + d.none;
          return `<i style="background:${heatColor(d.onTime, all)}" title="${escapeHtml(dayLabel(d.date))} · ตรงเวลา ${d.onTime} จาก ${all}"></i>`;
        })
        .join("");
      return `<div class="report-heat-row"><span>${label}</span><div class="report-heat-strip">${cells}</div><span class="report-heat-total"><strong>${pct(onTime)}%</strong>สาย ${pct(late)} · ${noneLabel} ${pct(none)}</span></div>`;
    })
    .join("");
  // ป้ายวันที่เฉพาะวันซ้อมแรกของแต่ละสัปดาห์
  const axis = dates
    .map((date, i) => `<span>${i === 0 || weekdayFromMonday(date) <= weekdayFromMonday(dates[i - 1]) ? Number(date.slice(8, 10)) : ""}</span>`)
    .join("");
  const key = (color) => `<span class="report-heat-key" style="background:${color}"></span>`;
  return `<div class="card card-pad">${rows}<div class="report-heat-row report-heat-axis"><span></span><div class="report-heat-strip">${axis}</div><span></span></div>
    <p class="text-xs text-slate-500">ช่องยิ่งเข้ม = โค้ชทำตรงเวลามาก ${key(HEAT[0])}น้อย ${key(HEAT[4])}ครบทุกคน · % ท้ายแถวคิดจากจำนวนที่ต้องส่งทั้งหมด (การ์ดหน้าแรกคิดจากงานที่ส่งแล้ว)</p></div>`;
}

// ---------- หัวข้อการฝึกซ้อม (แยกรุ่นอายุ) ----------
// หมวดของหัวข้อหลัก (การจัดหมวดที่ผู้ใช้เห็นชอบ 31 ธ.ค. 2026) — หัวข้อใหม่ใน MAIN_PART_BY_BRACKET ต้องใส่ที่นี่ด้วย (มีเทสต์ตรวจ)
export const TOPIC_GROUPS = [
  { key: "attack", label: "เกมรุก", color: "#D85A30", topics: ["Structure & Switching play", "Build up vs Mid block", "Build up vs High pressing", "Build up (Playing through high press)", "Adapting Build-up to Opponent's Shape", "Switching play", "Support", "Positioning (Width&Depth)", "Playing between the line", "Line breaking & Third man run", "Verticality & Direct Penetration", "Attacking movement & Final third", "Attacking in movement & Final third", "Finishing"] },
  { key: "defend", label: "เกมรับ", color: "#378ADD", topics: ["Pressing", "Pressing (Trap & Trigger)", "Pressing (Trap & Trigger & Intensity)", "Covering & Marking", "Zonal defense", "Mid block compactness & Shifting", "Low block & Box defending", "Forcing wide & Box defending"] },
  { key: "transition", label: "เปลี่ยนจังหวะ", color: "#7F77DD", topics: ["Offensive transition", "Defensive transition"] },
  { key: "technique", label: "เทคนิคพื้นฐาน", color: "#1D9E75", topics: ["First touch & Control", "Directional first touch", "Passing", "Dribbling", "Driving", "Dribbling & Driving"] },
  { key: "physical", label: "ฟิสิคอล", color: "#94a3b8", topics: [] }, // แผนประเภท Circuit training ทั้งหมด
  { key: "other", label: "อื่น ๆ", color: "#cbd5e1", topics: [] }
];
const GROUP_OF_TOPIC = new Map(TOPIC_GROUPS.flatMap((g) => g.topics.map((t) => [t, g.key])));
const topicOf = (plan) => {
  const topic = (plan.mainPart || "").trim();
  return topic === "-" ? "" : topic;
};
const groupOfPlan = (plan) => (plan.trainingType === "Circuit training" ? "physical" : topicOf(plan) ? GROUP_OF_TOPIC.get(topicOf(plan)) ?? "other" : null);

// "หัวข้อ A 9 · หัวข้อ B 4 · อีก 2 หัวข้อ" (ใช้บ่อยก่อน)
function topTopics(plans, limit = 3) {
  const counts = new Map();
  for (const p of plans) if (topicOf(p)) counts.set(topicOf(p), (counts.get(topicOf(p)) || 0) + 1);
  if (!counts.size) return "-";
  const sorted = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  const rest = sorted.length - limit;
  return sorted.slice(0, limit).map(([topic, n]) => `${escapeHtml(topic)} ${n}`).join(" · ") + (rest > 0 ? ` · อีก ${rest} หัวข้อ` : "");
}

// แผนที่เลือกหลายรุ่นนับให้ทุกรุ่นที่เลือก · ผู้รักษาประตูสรุปเป็นบรรทัดเดียวใต้ตาราง
export function trainingTopicsHtml(plans, { ageGroup = "__ALL__" } = {}) {
  const byAge = new Map();
  const keepers = plans.filter((p) => p.trainingType === "Goalkeeper");
  for (const p of plans) {
    if (p.trainingType === "Goalkeeper") continue;
    const ages = ageGroup !== "__ALL__" ? [ageGroup] : p.ageGroups?.length ? p.ageGroups : ["ไม่ระบุ"];
    for (const age of ages) byAge.set(age, [...(byAge.get(age) || []), p]);
  }
  if (!byAge.size && !keepers.length) return '<p class="text-sm text-slate-500">ไม่มีข้อมูลหัวข้อการฝึกซ้อม</p>';
  const used = new Set();
  const order = (age) => (/^U\d+$/.test(age) ? ageGroupNumber(age) : 999);
  const rows = [...byAge]
    .sort((a, b) => order(a[0]) - order(b[0]))
    .map(([age, list]) => {
      const counts = new Map();
      for (const p of list) {
        const key = groupOfPlan(p);
        if (key) counts.set(key, (counts.get(key) || 0) + 1);
      }
      const total = [...counts.values()].reduce((a, n) => a + n, 0);
      const bar = TOPIC_GROUPS.filter((g) => counts.has(g.key))
        .map((g) => {
          used.add(g.key);
          return `<i style="flex:${counts.get(g.key)} 1 0;background:${g.color}" title="${g.label} ${Math.round((counts.get(g.key) / total) * 100)}%"></i>`;
        })
        .join("");
      return `<tr><td class="emphasis">${escapeHtml(age)}</td><td><div class="report-topic-bar">${bar}</div></td><td>${topTopics(list)}</td><td>${list.length}</td></tr>`;
    })
    .join("");
  const legend = TOPIC_GROUPS.filter((g) => used.has(g.key))
    .map((g) => `<span><i style="background:${g.color}"></i>${g.label}</span>`)
    .join("");
  const table = rows
    ? `<div class="report-topic-key">${legend}</div><div class="card table-wrap"><table class="pro-table report-topic-table"><thead><tr><th>รุ่น</th><th>สัดส่วนการฝึก</th><th>หัวข้อที่ฝึกบ่อย</th><th>แผน</th></tr></thead><tbody>${rows}</tbody></table></div>`
    : "";
  const keeperLine = keepers.length ? `<p class="text-xs text-slate-500 mt-2">ผู้รักษาประตู ${keepers.length} แผน: ${topTopics(keepers)}</p>` : "";
  return table + keeperLine;
}

// ---------- ประชุมโค้ชและงานหลังประชุม / นัดคุยกับนักกีฬา ----------
const dayLabel = (date) => new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));

// recaps = Map `${meetingId}_${coachId}` → งานที่ส่ง (null = บัญชีนี้อ่านไม่ได้) · coachIds = โค้ชในขอบเขตรายงาน · ageGroup = "__ALL__" หรือรุ่นเดียว
export function meetingsHtml({ meetings, recaps, today, coachIds, ageGroup }) {
  if (meetings === null) return '<p class="text-sm text-amber-700">บัญชีนี้โหลดข้อมูลการประชุมไม่ได้</p>';
  const sorted = [...meetings].sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const blocks = [];

  const coachMeetingList = sorted.filter((x) => !isTalkMeeting(x));
  // อ่านงานหลังประชุมไม่ได้ ห้ามแสดงเป็น "ยังไม่ส่ง"
  if (recaps === null && coachMeetingList.length) blocks.push('<p class="text-sm text-amber-700">บัญชีนี้ดูงานหลังประชุมของโค้ชไม่ได้</p>');

  // ตารางเดียวทั้งเดือน: แถวคั่นต่อการประชุม แสดงเนื้อหาเฉพาะคนที่ส่งแล้ว ที่เหลือเป็นรายชื่อบรรทัดเดียว
  const rows = [];
  for (const m of recaps === null ? [] : coachMeetingList) {
    const list = (m.coachIds || []).map((id, i) => ({ id, name: (m.coachNames || [])[i] ?? "-" })).filter((c) => coachIds.has(c.id));
    if (!list.length) continue;
    const entries = list.map((c) => {
      const recap = recaps.get(recapDocId(m.id, c.id)) || null;
      return { ...c, recap, state: recapStatus(m, c.id, recap, today).state };
    });
    const sent = entries.filter((e) => e.recap);
    const need = entries.filter((e) => e.state !== "excused").length;
    rows.push(`<tr class="report-group-row"><td colspan="3">ประชุมโค้ช ${escapeHtml(dayLabel(m.date))} · ส่งงานแล้ว ${sent.length} จาก ${need} คน</td></tr>`);
    for (const e of sent) {
      const late = e.state === "late" ? ' <span class="badge badge-warning">ส่งเลยกำหนด</span>' : "";
      rows.push(`<tr><td class="emphasis">${escapeHtml(e.name)}${late}</td><td><div class="report-clamp">${escapeHtml(e.recap.know || "-")}</div></td><td><div class="report-clamp">${escapeHtml(e.recap.use || "-")}</div></td></tr>`);
    }
    const names = [
      ["overdue", "ยังไม่ส่ง (เลยกำหนด)", "text-red-600"],
      ["pending", "ยังไม่ส่ง (ยังไม่ครบกำหนด)", ""],
      ["upcoming", "ยังไม่ถึงวันประชุม", ""],
      ["excused", "ลา/ขาด", ""]
    ]
      .map(([state, label, cls]) => {
        const who = entries.filter((e) => !e.recap && e.state === state).map((e) => e.name);
        return who.length ? `<span class="${cls}">${label}: ${escapeHtml(who.join(", "))}</span>` : "";
      })
      .filter(Boolean);
    if (names.length) rows.push(`<tr class="report-names-row"><td colspan="3"><div>${names.join(" · ")}</div></td></tr>`);
  }
  if (rows.length) {
    blocks.push(`<div class="card table-wrap"><table class="pro-table report-recap-table"><colgroup><col style="width:18%"><col style="width:41%"><col style="width:41%"></colgroup><thead><tr><th>โค้ช</th><th>ความรู้ที่ได้</th><th>นำไปใช้ในสนาม</th></tr></thead><tbody>${rows.join("")}</tbody></table></div>`);
  }

  const talks = sorted.filter((m) => isTalkMeeting(m) && (ageGroup === "__ALL__" || m.talk?.ageGroup === ageGroup));
  if (talks.length) {
    const rows = talks
      .map(
        (m) => `<tr><td class="emphasis">${escapeHtml(dayLabel(m.date))}</td><td>${m.talk?.playerId ? escapeHtml(m.talk.name ?? "-") : '<span class="text-slate-500">ยังไม่ได้เลือกนักกีฬา</span>'}</td><td>${escapeHtml(m.talk?.ageGroup || "-")}</td><td>${escapeHtml(m.talk?.coachName || "-")}</td></tr>`
      )
      .join("");
    blocks.push(`<p class="report-subhead">นัดคุยกับนักกีฬา</p>
      <div class="card table-wrap"><table class="pro-table"><thead><tr><th>วันที่</th><th>นักกีฬา</th><th>รุ่น</th><th>โค้ชที่เข้าร่วม</th></tr></thead><tbody>${rows}</tbody></table></div>`);
  }
  return blocks.join("") || '<p class="text-sm text-slate-500">ไม่มีการประชุมในเดือนนี้</p>';
}

// ---------- Event ของเดือนถัดไป ----------
// docs = monthlyEvents ของทีมในเดือน month (null = โหลดไม่สำเร็จ) · กรองตามรุ่นที่เลือก
export function nextMonthEvents({ team, month, docs, coaches, ageGroup }) {
  if (docs === null) return null;
  const scoped = ageGroup === "__ALL__" ? docs : docs.map((d) => ({ ...d, events: (d.events || []).filter((e) => (e.ageGroups || []).includes(ageGroup)) }));
  const model = teamEventsModel({ team, month, docs: scoped, coaches: coaches.map((c) => ({ id: c.id, name: c.name, ageGroups: c.ageGroups })) });
  return { events: model.allEvents, stats: eventMonthStats(model.allEvents), missing: model.summary.missing, missingNames: model.rows.filter((r) => r.status === "none").map((r) => r.name) };
}

export function nextMonthHtml(next) {
  if (!next) return '<p class="text-sm text-amber-700">โหลดข้อมูล Event ไม่สำเร็จ</p>';
  const { stats } = next;
  const list = next.events.length
    ? `<p class="text-xs text-slate-500">${stats.total} Event · นัดแข่ง ${stats.matches} นัด · งดซ้อม ${stats.noTrainingDays} วัน · โค้ชลา ${stats.leaves} ครั้ง</p><div class="card table-wrap">${eventRowsHtml(next.events, { showCoach: true })}</div>`
    : '<p class="text-sm text-slate-500">ยังไม่มี Event ที่โค้ชแจ้งไว้</p>';
  return `${list}${next.missingNames.length ? `<p class="text-sm text-amber-700">ยังไม่แจ้ง Event: ${next.missingNames.map(escapeHtml).join(", ")}</p>` : ""}`;
}
