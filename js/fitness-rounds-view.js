// หน้า "รอบทดสอบสมรรถภาพ" (แอดมิน) — ตรรกะล้วนและ HTML · การอ่าน/เขียน Firestore อยู่ที่ fitness-rounds-ui.js
import { escapeHtml, ageGroupNumber } from "./ui-utils.js";
import {
  FITNESS_TESTS,
  ROUND_MODES,
  ROUND_TYPES,
  completion,
  currentEntryRound,
  defaultRoundDates,
  roundLabel,
  roundState,
  seasonLabelFor,
  seasonStartYear,
  testsForRound,
  thaiDateShort
} from "./fitness-calc.js";

// ปีการศึกษาเริ่ม พ.ค.
export function seasonOfDate(dateStr) {
  const [y, m] = String(dateStr).split("-").map(Number);
  return seasonLabelFor(m >= 5 ? y : y - 1);
}
export const seasonOfRound = (round) => (seasonStartYear(round.season) === null ? seasonOfDate(round.openDate) : round.season);

// รอบที่เปิดให้ดูก่อน: รอบที่กรอกได้ตอนนี้ → รอบล่าสุดที่ถึงวันเปิดแล้ว → รอบล่าสุด
export function defaultFitnessRound(rounds, todayStr) {
  const byOpen = [...rounds].sort((a, b) => b.openDate.localeCompare(a.openDate));
  return currentEntryRound(rounds, todayStr) ?? byOpen.find((r) => r.openDate <= todayStr) ?? byOpen[0] ?? null;
}

// การ์ดของปีการศึกษา เรียงตามชนิดรอบ: รอบที่เปิดแล้ว (อาจมีมากกว่าหนึ่ง) หรือช่องว่างของรอบที่ยังไม่ได้เปิด
export function seasonTiles(rounds, season, todayStr) {
  return ROUND_TYPES.flatMap((type) => {
    const list = rounds.filter((r) => r.roundType === type.key && seasonOfRound(r) === season).sort((a, b) => a.openDate.localeCompare(b.openDate));
    if (list.length > 0) return list.map((round) => ({ type, round }));
    const dates = defaultRoundDates(type.key, season);
    return [{ type, round: null, dates, past: todayStr > dates.makeupUntil }];
  });
}

// สถานะการกรอกของนักกีฬาแต่ละคนในรอบ (คนที่ไม่มีรายการทดสอบสำหรับอายุตัวเองไม่นับ) · results = เอกสาร fitnessResults ของรอบนี้
export function roundProgress(round, players, results) {
  const byPlayer = new Map(results.map((r) => [r.playerId, r]));
  return players.flatMap((player) => {
    const tests = testsForRound(round, player.ageGroup);
    if (tests.length === 0) return [];
    const result = byPlayer.get(player.id);
    return [{ player, ...completion(result, tests), reason: result?.notTested ?? "" }];
  });
}

export function progressTally(rows) {
  const count = (state) => rows.filter((r) => r.state === state).length;
  return { done: count("complete"), total: rows.length, pending: count("partial") + count("empty") };
}

const STATE_BADGE = {
  open: ["badge badge-success", "เปิดอยู่"],
  makeup: ["badge badge-warning", "ช่วงทดสอบซ่อม"],
  upcoming: ["badge badge-info", "ยังไม่ถึงวันเปิด"],
  closed: ["badge badge-neutral", "ปิดแล้ว"]
};

function stateBadge(round, todayStr) {
  const state = roundState(round, todayStr);
  const [badgeClass, text] = STATE_BADGE[state];
  return `<span class="${badgeClass}">${round.status === "closed" ? "ปิดโดยแอดมิน" : text}</span>`;
}

const rangeText = (from, to) => `${thaiDateShort(from)} – ${thaiDateShort(to)}`;

// tallies: Map รอบ → { done, total, pending } (ยังไม่โหลด/ยังไม่เปิด = ไม่มี)
export function fitnessTilesHtml(tiles, selectedId, tallies, todayStr) {
  return tiles
    .map(({ type, round, dates, past }) => {
      if (!round) {
        const year = dates.openDate.slice(0, 4);
        return `<button type="button" class="meet-week is-empty" data-fitness-action="new-type" data-type="${type.key}"${past ? " disabled" : ""}>
            <span class="meet-week-date">${type.label}</span>
            <span class="meet-sub">ปกติ ${escapeHtml(thaiDateShort(dates.openDate))} ${year}</span>
            <span class="badge badge-neutral">${past ? "ไม่ได้เปิด" : "ยังไม่เปิด"}</span>
          </button>`;
      }
      const tally = tallies.get(round.id);
      let count = "";
      if (tally && tally.total > 0 && roundState(round, todayStr) !== "upcoming") {
        count = tally.pending > 0 ? `<span class="badge badge-warning">ค้าง ${tally.pending} คน</span>` : '<span class="badge badge-success">ครบแล้ว</span>';
      }
      const tileClass = round.id === selectedId ? "meet-week is-on" : "meet-week";
      return `<button type="button" class="${tileClass}" data-fitness-action="round" data-id="${escapeHtml(round.id)}" aria-pressed="${round.id === selectedId}">
          <span class="meet-week-date">${type.label}</span>
          <span class="meet-sub">${escapeHtml(rangeText(round.openDate, round.closeDate))}</span>
          <span class="masc-tile-badges">${stateBadge(round, todayStr)}${count}</span>
        </button>`;
    })
    .join("");
}

// หัวการ์ดของรอบที่เลือก + ปุ่มปิดรอบ/เปิดอีกครั้ง (เงื่อนไขเดิม: เปิดอีกครั้งได้เฉพาะรอบที่สั่งปิดเองและยังไม่พ้นช่วงซ่อม)
export function roundHeadHtml(round, todayStr) {
  const manualClosed = round.status === "closed";
  let action = "";
  if (!manualClosed && roundState(round, todayStr) !== "closed") {
    action = `<button type="button" class="btn btn-secondary btn-sm" data-fitness-action="close" data-id="${escapeHtml(round.id)}">ปิดรอบ</button>`;
  } else if (manualClosed && todayStr <= round.makeupUntil) {
    action = `<button type="button" class="btn btn-secondary btn-sm" data-fitness-action="reopen" data-id="${escapeHtml(round.id)}">เปิดอีกครั้ง</button>`;
  }
  const mode = ROUND_MODES.find((m) => m.key === round.mode)?.label ?? round.mode;
  return `<div class="fitness-round-head">
      <div>
        <p class="meet-school">${escapeHtml(roundLabel(round))}</p>
        <p class="meet-sub">${escapeHtml(mode)} ${(round.testCodes || []).length} รายการ · กรอก ${escapeHtml(rangeText(round.openDate, round.closeDate))} · ซ่อมถึง ${escapeHtml(thaiDateShort(round.makeupUntil))}</p>
      </div>
      <span class="fitness-round-actions">${stateBadge(round, todayStr)}${action}</span>
    </div>`;
}

const nameOf = (p) => p.nickname || p.fullName || "-";

function namesHtml(title, rows, chip) {
  if (rows.length === 0) return "";
  return `<p class="meet-sub">${title} ${rows.length} คน</p>
    <div class="masc-progress-names">${rows.map(chip).join("")}</div>`;
}

const chipHtml = (badgeClass, text) => `<span class="${badgeClass}">${escapeHtml(text)}</span>`;

// แถวละรุ่นอายุ: แถบความคืบหน้า กดกางดูชื่อ — รุ่นแรกที่ยังค้างกางไว้ให้
function ageRowsHtml(rows) {
  const ageGroups = [...new Set(rows.map((r) => r.player.ageGroup))].sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b));
  if (ageGroups.length === 0) return '<p class="meet-sub">ไม่มีนักกีฬาที่เข้าเกณฑ์ทดสอบในรอบนี้</p>';
  let opened = false;
  return ageGroups
    .map((ageGroup) => {
      const list = rows.filter((r) => r.player.ageGroup === ageGroup).sort((a, b) => nameOf(a.player).localeCompare(nameOf(b.player)));
      const of = (state) => list.filter((r) => r.state === state);
      const { done, total, pending } = progressTally(list);
      const open = !opened && pending > 0;
      if (open) opened = true;
      return `<details class="masc-age"${open ? " open" : ""}>
          <summary>
            <span class="masc-age-name">${escapeHtml(ageGroup)}</span>
            <progress class="masc-age-bar" max="${total}" value="${done}"></progress>
            <span class="meet-sub">${done}/${total} คน</span>
          </summary>
          <div class="masc-age-body">
            ${namesHtml("กรอกไม่ครบ", of("partial"), (r) => chipHtml("badge badge-warning", `${nameOf(r.player)} ${r.done}/${r.total}`))}
            ${namesHtml("ยังไม่กรอก", of("empty"), (r) => chipHtml("badge badge-neutral", nameOf(r.player)))}
            ${namesHtml("ไม่ได้ทดสอบ", of("not_tested"), (r) => chipHtml("badge badge-neutral", `${nameOf(r.player)} · ${r.reason}`))}
            ${namesHtml("ครบแล้ว", of("complete"), (r) => chipHtml("badge badge-success", nameOf(r.player)))}
          </div>
        </details>`;
    })
    .join("");
}

// byTeam: Map ทีม → แถวจาก roundProgress (เฉพาะทีมที่มีนักกีฬา)
export function fitnessProgressHtml({ byTeam, team, logo }) {
  if (byTeam.size === 0) return '<p class="meet-sub">ไม่มีนักกีฬาที่เข้าเกณฑ์ทดสอบในรอบนี้</p>';
  const tabs = [...byTeam].map(([name, rows]) => {
    const { done, total, pending } = progressTally(rows);
    const tabClass = name === team ? "meet-tab is-on" : "meet-tab";
    const badgeClass = pending === 0 ? "badge badge-success" : "badge badge-warning";
    return `<button type="button" class="${tabClass}" data-fitness-action="team" data-team="${escapeHtml(name)}" aria-pressed="${name === team}">${logo(name)}${escapeHtml(name)} <span class="${badgeClass}">${done}/${total}</span></button>`;
  });
  return `<div class="meet-tabs">${tabs.join("")}</div>
    <div>${ageRowsHtml(byTeam.get(team) ?? [])}</div>`;
}

export function roundTestsHtml(round) {
  const codes = new Set(round.testCodes || []);
  const chips = FITNESS_TESTS.filter((t) => codes.has(t.code)).map((t) => chipHtml("badge badge-neutral", `${t.label} (U${t.minAge}–U${t.maxAge})`));
  return `<div class="masc-progress-names">${chips.join("")}</div>`;
}
