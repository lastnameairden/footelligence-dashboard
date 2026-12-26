// หน้า "รอบการประเมิน MASC" (แอดมิน) — ตรรกะล้วนและ HTML · การอ่าน/เขียน Firestore อยู่ที่ attendance.js
// รอบที่ label เดียวกัน (รอบแรก + รอบแก้ไข) ใช้ผลประเมินชุดเดียวกัน (playerEvaluations ผูกกับ label) จึงรวมแสดงเป็น "ช่วง" เดียว
import { escapeHtml, ageGroupNumber } from "./ui-utils.js";
import { mascPeriodName } from "./masc-period.js";
import { icon } from "./icons.js";

const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

// "2026-12-03", "2026-12-07" → "3–7 ธ.ค. 2569" · คนละเดือน/ปีแสดงให้ครบ · รูปแบบอื่นคืนตามที่เก็บ
export function thaiDateRange(start, end) {
  const parse = (s) => /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(s ?? ""));
  const a = parse(start);
  const b = parse(end);
  if (!a || !b) return `${start ?? "-"} – ${end ?? "-"}`;
  const [day1, day2] = [Number(a[3]), Number(b[3])];
  const [month1, month2] = [MONTHS[a[2] - 1], MONTHS[b[2] - 1]];
  const [year1, year2] = [Number(a[1]) + 543, Number(b[1]) + 543];
  if (year1 !== year2) return `${day1} ${month1} ${year1} – ${day2} ${month2} ${year2}`;
  if (month1 !== month2) return `${day1} ${month1} – ${day2} ${month2} ${year2}`;
  return `${day1 === day2 ? day1 : `${day1}–${day2}`} ${month2} ${year2}`;
}

export function mascRoundState(round, todayStr) {
  if (todayStr < round.startDate) return "upcoming";
  if (todayStr > round.endDate) return "ended";
  return "active";
}

const STATE_BADGE = {
  active: ["badge badge-success", "กำลังดำเนินการ"],
  upcoming: ["badge badge-info", "ยังไม่เริ่ม"],
  ended: ["badge badge-neutral", "สิ้นสุดแล้ว"]
};

// รวมรอบตาม label — ช่วงที่เปิดล่าสุดอยู่ก่อน · สถานะของช่วง: มีรอบกำลังดำเนินการ > มีรอบรอเริ่ม > สิ้นสุดแล้ว
export function groupRoundsByPeriod(rounds, todayStr) {
  const byLabel = new Map();
  for (const r of [...rounds].sort((a, b) => String(b.startDate).localeCompare(String(a.startDate)))) {
    if (!byLabel.has(r.label)) byLabel.set(r.label, []);
    byLabel.get(r.label).push(r);
  }
  return [...byLabel].map(([label, list]) => {
    const states = list.map((r) => mascRoundState(r, todayStr));
    const state = states.includes("active") ? "active" : states.includes("upcoming") ? "upcoming" : "ended";
    const shown = list[states.indexOf(state)] ?? list[0];
    return { label, rounds: list, latest: list[0], shown, state };
  });
}

export const defaultMascPeriod = (groups) => (groups.find((g) => g.state === "active") ?? groups[0])?.label ?? null;

export function mascTally(players, statusByPlayerId) {
  return { done: players.filter((p) => statusByPlayerId.get(p.id) === "complete").length, total: players.length };
}

export function periodTilesHtml(groups, selected, tallies) {
  return groups
    .map((g) => {
      const tally = tallies.get(g.label);
      const pending = tally ? tally.total - tally.done : null;
      let count = "";
      if (tally && tally.total > 0) count = pending > 0 ? `<span class="badge badge-warning">ค้าง ${pending} คน</span>` : '<span class="badge badge-success">ครบทุกคน</span>';
      const tileClass = g.label === selected ? "meet-week is-on" : "meet-week";
      return `<button type="button" class="${tileClass}" data-masc-action="period" data-label="${escapeHtml(g.label)}" aria-pressed="${g.label === selected}">
          <span class="meet-week-date">${escapeHtml(mascPeriodName(g.label))}</span>
          <span class="meet-sub">${escapeHtml(thaiDateRange(g.shown.startDate, g.shown.endDate))}</span>
          <span class="masc-tile-badges"><span class="${STATE_BADGE[g.state][0]}">${STATE_BADGE[g.state][1]}</span>${count}</span>
        </button>`;
    })
    .join("");
}

const nameOf = (p) => p.nickname || p.fullName || "-";

function namesHtml(title, players, chip) {
  if (players.length === 0) return "";
  return `<p class="meet-sub">${title} ${players.length} คน</p>
    <div class="masc-progress-names">${players.map(chip).join("")}</div>`;
}

// แถวละรุ่นอายุ: แถบความคืบหน้า กดกางดูชื่อ — รุ่นแรกที่ยังค้างกางไว้ให้
function ageRowsHtml(players, statusByPlayerId) {
  const ageGroups = [...new Set(players.map((p) => p.ageGroup).filter(Boolean))].sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b));
  if (ageGroups.length === 0) return '<p class="meet-sub">ทีมนี้ยังไม่มีนักกีฬา</p>';
  let opened = false;
  return ageGroups
    .map((ageGroup) => {
      const list = players.filter((p) => p.ageGroup === ageGroup).sort((a, b) => nameOf(a).localeCompare(nameOf(b)));
      const statusOf = (p) => statusByPlayerId.get(p.id) ?? "none";
      const done = list.filter((p) => statusOf(p) === "complete");
      const waiting = [...list.filter((p) => statusOf(p) === "partial"), ...list.filter((p) => statusOf(p) === "none")];
      const open = !opened && waiting.length > 0;
      if (open) opened = true;
      const waitingChip = (p) =>
        statusOf(p) === "partial"
          ? `<span class="badge badge-warning">${escapeHtml(nameOf(p))} (ทำค้าง)</span>`
          : `<span class="badge badge-neutral">${escapeHtml(nameOf(p))}</span>`;
      return `<details class="masc-age"${open ? " open" : ""}>
          <summary>
            <span class="masc-age-name">${escapeHtml(ageGroup)}</span>
            <progress class="masc-age-bar" max="${list.length}" value="${done.length}"></progress>
            <span class="meet-sub">${done.length}/${list.length} คน</span>
          </summary>
          <div class="masc-age-body">
            ${namesHtml("ยังไม่ครบ", waiting, waitingChip)}
            ${namesHtml("ครบแล้ว", done, (p) => `<span class="badge badge-success">${escapeHtml(nameOf(p))}</span>`)}
          </div>
        </details>`;
    })
    .join("");
}

// byTeam: Map ทีม → นักกีฬา (เฉพาะทีมที่มีนักกีฬา) · fixLabel: ช่วงที่สร้างรอบแก้ไขได้ (ว่าง = ไม่แสดงปุ่ม)
export function progressHtml({ byTeam, team, statusByPlayerId, logo, fixLabel }) {
  if (byTeam.size === 0) return '<p class="meet-sub">ยังไม่มีนักกีฬาในระบบ</p>';
  const tabs = [...byTeam].map(([name, players]) => {
    const { done, total } = mascTally(players, statusByPlayerId);
    const tabClass = name === team ? "meet-tab is-on" : "meet-tab";
    const badgeClass = done === total ? "badge badge-success" : "badge badge-warning";
    return `<button type="button" class="${tabClass}" data-masc-action="team" data-team="${escapeHtml(name)}" aria-pressed="${name === team}">${logo(name)}${escapeHtml(name)} <span class="${badgeClass}">${done}/${total}</span></button>`;
  });
  const fix = fixLabel
    ? `<div><button type="button" class="btn btn-secondary btn-sm" data-masc-action="fix">${icon("refresh")} สร้างรอบแก้ไข ${escapeHtml(mascPeriodName(fixLabel))}</button></div>`
    : "";
  return `<div class="meet-tabs">${tabs.join("")}</div>
    <div>${ageRowsHtml(byTeam.get(team) ?? [], statusByPlayerId)}</div>
    ${fix}`;
}

export function historyHtml(group, todayStr) {
  return group.rounds
    .map((r) => {
      const [badgeClass, text] = STATE_BADGE[mascRoundState(r, todayStr)];
      const range = thaiDateRange(r.startDate, r.endDate);
      return `<div class="masc-history-row">
          <span>${escapeHtml(range)}</span>
          ${r.isCorrectionRound ? '<span class="badge badge-warning">รอบแก้ไข</span>' : ""}
          <span class="${badgeClass}">${text}</span>
          <button type="button" class="btn btn-ghost-danger btn-sm" data-masc-action="delete" data-id="${escapeHtml(r.id)}" aria-label="ลบรอบ ${escapeHtml(range)}">${icon("trash")} ลบ</button>
        </div>`;
    })
    .join("");
}
