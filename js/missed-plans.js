// ทีมไหนไม่ส่งแผนการฝึกซ้อมเกิน 3 วันซ้อมติดต่อกัน — ตรรกะล้วนๆ (ไม่พึ่ง DOM/Firebase) เทสต์ใน Node ได้
//
// วันซ้อม = วันซ้อมประจำทีม (weekdays) + วันที่เลื่อนมาจาก Monthly Event
//           − วันที่กด "ไม่มีฝึกซ้อม" − วันที่ทุกรุ่นของทีมไม่ได้ซ้อม (Match Day / Monthly Event งดซ้อม / วันซ้อมที่ย้ายออก)
// ไม่นับเอกสาร sessions เป็นวันซ้อมเพิ่ม เพราะระบบสร้าง session ทันทีที่เปิดหน้าเช็คชื่อของวันใดก็ได้
export const MISSED_PLAN_LIMIT = 3; // ขาดเกินเท่านี้ (ตั้งแต่วันที่ 4) จึงเตือน
export const MISSED_PLAN_WINDOW_DAYS = 60;

const DAY_MS = 86400000;
const toMs = (date) => Date.parse(`${date}T00:00:00Z`);
const fromMs = (ms) => {
  const d = new Date(ms);
  const two = (n) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}-${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}`;
};
const isDate = (s) => typeof s === "string" && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function datesBetween(from, to) {
  const out = [];
  for (let ms = toMs(from); ms <= toMs(to); ms += DAY_MS) out.push(fromMs(ms));
  return out;
}

export function monthsBetween(from, to) {
  return [...new Set(datesBetween(from, to).map((d) => d.slice(0, 7)))];
}

// รุ่นอายุของทีม = รุ่นที่โค้ชที่อนุมัติแล้วของทีมดูแลรวมกัน
export function teamAgeGroups(coaches, team) {
  return [...new Set(coaches.filter((c) => c.team === team && c.role === "coach" && c.status === "approved").flatMap((c) => c.ageGroups || []))];
}

export function trainingDates(team, { from, to, weekdays = [], sessions = [], eventDocs = [], matchReports = [], ageGroups = [] }) {
  const days = new Set(datesBetween(from, to).filter((d) => weekdays.includes(new Date(toMs(d)).getUTCDay())));
  const off = new Map(); // date -> Set(รุ่นที่ไม่ได้ซ้อมวันนั้น)
  const markOff = (date, groups) => {
    if (!off.has(date)) off.set(date, new Set());
    for (const g of groups) off.get(date).add(g);
  };
  // ครบทุกรุ่นของทีมไหม (ไม่รู้รุ่นของทีม = มีรายการเดียวก็ถือว่าทั้งทีม)
  const coversTeam = (groups) => (ageGroups.length === 0 ? groups.size > 0 : ageGroups.every((g) => groups.has(g)));

  const moved = [];
  for (const doc of eventDocs) {
    if (doc.team !== team) continue;
    for (const e of doc.events || []) {
      const groups = e.ageGroups || [];
      if (e.type === "change-day") {
        if (isDate(e.oldDate)) markOff(e.oldDate, groups);
        if (isDate(e.newDate) && e.newDate >= from && e.newDate <= to) moved.push(e.newDate);
        continue;
      }
      const cancelled = e.impact === "no-training" || (e.type === "coach-leave" && (e.changes || []).includes("งดซ้อม"));
      if (!cancelled || !isDate(e.start)) continue;
      const end = isDate(e.end) && e.end >= e.start ? e.end : e.start;
      for (const d of datesBetween(e.start < from ? from : e.start, end > to ? to : end)) markOff(d, groups);
    }
  }
  const closed = new Set();
  for (const s of sessions) {
    if (s.team !== team) continue;
    if (s.noTraining) closed.add(s.date);
    if (s.matchDayAgeGroups?.length) markOff(s.date, s.matchDayAgeGroups);
  }
  for (const m of matchReports) {
    if (m.team === team && m.matchDay === true && m.ageGroup) markOff(m.date, [m.ageGroup]);
  }

  for (const [date, groups] of off) if (coversTeam(groups)) days.delete(date);
  for (const d of moved) days.add(d);
  for (const d of closed) days.delete(d);
  return [...days].sort();
}

// วันซ้อมที่ขาดติดต่อกันนับจากแผนล่าสุด (วันนี้นับเมื่อเลยเวลาส่งแล้วเท่านั้น)
export function missedStreak(team, { today, currentHour, deadlineHour, from, plans = [], ...calendar }) {
  const planned = plans.filter((p) => p.team === team && isDate(p.date) && p.date >= from && p.date <= today).map((p) => p.date);
  const lastDate = planned.sort().at(-1) ?? null;
  const start = lastDate ? fromMs(toMs(lastDate) + DAY_MS) : from;
  const end = currentHour < deadlineHour ? fromMs(toMs(today) - DAY_MS) : today;
  const missedDates = start <= end ? trainingDates(team, { ...calendar, from: start, to: end }) : [];
  return { team, lastDate, missedDates };
}

export function missedPlanStreaks({ weekdaysByTeam, coaches = [], ...input }) {
  return Object.entries(weekdaysByTeam)
    .map(([team, weekdays]) => missedStreak(team, { ...input, weekdays, ageGroups: teamAgeGroups(coaches, team) }))
    .filter((s) => s.missedDates.length > MISSED_PLAN_LIMIT);
}

const shortDate = (date) => new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(toMs(date)));

// ข้อความใต้หัวข้อแจ้งเตือน: วันที่ส่งล่าสุด + จำนวนวันซ้อมที่ขาด (แสดงวันที่ล่าสุดไม่เกิน 5 วัน)
export function missedStreakDetail({ lastDate, missedDates }) {
  const last = lastDate ? `ส่งล่าสุด: แผนวันที่ ${shortDate(lastDate)}` : `ไม่พบแผนใน ${MISSED_PLAN_WINDOW_DAYS} วันที่ผ่านมา`;
  const shown = missedDates.slice(-5).map(shortDate).join(", ");
  return `${last} · ขาด ${missedDates.length} วันซ้อม (${missedDates.length > 5 ? "ล่าสุด " : ""}${shown})`;
}
