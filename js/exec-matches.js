// ผลการแข่งขันบน Dashboard ของผู้บริหาร: สรุป ผู้เล่นเด่น และรายการนัดที่กดดูรายละเอียดได้
// (ตรรกะล้วนๆ + HTML เป็นสตริง) ข้อมูลมาจาก matchReports — รายงานเก่าที่ไม่มีรายชื่อผู้เล่นจะแสดงเฉพาะผลและข้อมูลทั่วไป
import { escapeHtml, safeHttpUrl } from "./ui-utils.js";
import { icon } from "./icons.js";

export const REVIEW_MATCHES = 5; // จำนวนนัดในรายการ และในแถบฟอร์ม

const THAI_MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];
const dayLabel = (date) => {
  const [, m, d] = String(date ?? "").split("-").map(Number);
  return m && d ? `${d} ${THAI_MONTHS[m - 1]}` : "-";
};
const RESULTS = {
  ชนะ: { short: "ช", tone: "win", badge: "badge-success" },
  เสมอ: { short: "ส", tone: "draw", badge: "badge-neutral" },
  แพ้: { short: "พ", tone: "lose", badge: "badge-danger" }
};
const hasScore = (m) => Number.isFinite(m.scoreUs) && Number.isFinite(m.scoreThem);

// รวมผลงานรายคนจากทุกนัด — คืน Map(id → { name, ageGroup, goals, assists, ratings[] })
function playerTotals(matches) {
  const map = new Map();
  for (const m of matches) {
    for (const p of m.players || []) {
      const key = p.id ?? p.name;
      const t = map.get(key) || { name: p.name ?? "-", ageGroup: p.ageGroup ?? "", goals: 0, assists: 0, ratings: [] };
      t.goals += p.goals || 0;
      t.assists += p.assists || 0;
      if (p.rating) t.ratings.push(p.rating);
      map.set(key, t);
    }
  }
  return map;
}

// ผู้ที่ค่าสูงสุด + จำนวนคนอื่นที่เท่ากัน (ไม่มีใครมีค่า = null)
function leader(list, value) {
  const scored = list.map((p) => ({ p, v: value(p) })).filter((x) => x.v > 0);
  if (scored.length === 0) return null;
  const best = Math.max(...scored.map((x) => x.v));
  const top = scored.filter((x) => x.v === best).map((x) => x.p).sort((a, b) => a.name.localeCompare(b.name, "th"));
  return { name: top[0].name, ageGroup: top[0].ageGroup, value: best, others: top.length - 1 };
}

// matches = รายงานผลแข่งในช่วงที่ต้องการสรุปแล้ว (เรียงแบบใดก็ได้)
export function matchReview(matches) {
  const sorted = [...matches].sort((a, b) => String(b.date).localeCompare(String(a.date)));
  const count = (result) => sorted.filter((m) => m.result === result).length;
  const scored = sorted.filter(hasScore);
  const players = [...playerTotals(sorted).values()];
  // คะแนนเฉลี่ย: นับคนที่ได้คะแนนตั้งแต่ 2 นัดก่อน ถ้ายังไม่มีใครถึงจึงใช้นัดเดียว
  const rated = players.filter((p) => p.ratings.length > 0);
  const regular = rated.filter((p) => p.ratings.length >= 2);
  const average = (p) => Math.round((p.ratings.reduce((a, b) => a + b, 0) / p.ratings.length) * 10) / 10;
  return {
    total: sorted.length,
    win: count("ชนะ"),
    draw: count("เสมอ"),
    lose: count("แพ้"),
    goalsFor: scored.reduce((n, m) => n + m.scoreUs, 0),
    goalsAgainst: scored.reduce((n, m) => n + m.scoreThem, 0),
    // ซ้ายเก่า → ขวาใหม่
    form: sorted.slice(0, REVIEW_MATCHES).map((m) => m.result).filter((r) => RESULTS[r]).reverse(),
    topScorer: leader(players, (p) => p.goals),
    topAssist: leader(players, (p) => p.assists),
    topRating: leader(regular.length ? regular : rated, average),
    recent: sorted.slice(0, REVIEW_MATCHES)
  };
}

function leaderCard(iconName, label, lead, unit) {
  const body = lead
    ? `${escapeHtml(lead.name)}${lead.ageGroup ? ` (${escapeHtml(lead.ageGroup)})` : ""} · ${lead.value}${unit}${lead.others > 0 ? ` <small>+${lead.others} คน</small>` : ""}`
    : "-";
  return `<div class="match-leader"><span class="match-leader-label">${icon(iconName)} ${label}</span><span class="match-leader-name">${body}</span></div>`;
}

const scorersText = (players, key) =>
  players
    .filter((p) => p[key] > 0)
    .sort((a, b) => b[key] - a[key])
    .map((p) => `${p.name} ${p[key]}`)
    .join(", ");

// บรรทัดรายละเอียดของนัดหนึ่ง (เฉพาะที่มีข้อมูล)
export function matchDetailLines(m) {
  const players = m.players || [];
  const sum = (key) => players.reduce((n, p) => n + (p[key] || 0), 0);
  const best = players.filter((p) => p.rating).sort((a, b) => b.rating - a.rating)[0];
  const [goals, assists] = [scorersText(players, "goals"), scorersText(players, "assists")];
  const [yellow, red] = [sum("yellowCards"), sum("redCards")];
  return [
    [[m.competitionType, m.competition].filter(Boolean).join(" "), m.venue, m.formation ? `แผน ${m.formation}` : ""].filter(Boolean).join(" · "),
    [goals ? `ประตู: ${goals}` : "", assists ? `แอสซิสต์: ${assists}` : ""].filter(Boolean).join(" · "),
    [yellow ? `ใบเหลือง ${yellow}` : "", red ? `ใบแดง ${red}` : "", best ? `คะแนนสูงสุด: ${best.name} ${best.rating}` : ""].filter(Boolean).join(" · "),
    m.notes ? `บันทึกโค้ช: ${m.notes}` : ""
  ].filter(Boolean);
}

function matchItem(m, open) {
  const result = RESULTS[m.result];
  const score = hasScore(m) ? `${m.scoreUs}–${m.scoreThem}` : "";
  const lines = matchDetailLines(m).map((line) => `<p>${escapeHtml(line)}</p>`).join("");
  const video = safeHttpUrl(m.videoUrl);
  const link = video ? `<p><a href="${video}" target="_blank" rel="noopener noreferrer">ดูวิดีโอการแข่งขัน</a></p>` : "";
  return `<details class="match-item"${open ? " open" : ""}>
    <summary><span class="match-item-date">${dayLabel(m.date)}</span><span class="match-item-name">${escapeHtml(m.ageGroup ?? "-")} พบ ${escapeHtml(m.opponent ?? "-")}</span><span class="badge ${result?.badge || "badge-neutral"}">${escapeHtml([m.result, score].filter(Boolean).join(" ") || "-")}</span></summary>
    <div class="match-item-body">${lines || link ? lines + link : "<p>ไม่มีรายละเอียดเพิ่มเติม</p>"}</div>
  </details>`;
}

export function matchReviewHtml(review) {
  if (review.total === 0) return '<p class="text-sm text-slate-500">ยังไม่มีผลการแข่งขันในช่วง 6 เดือนล่าสุด</p>';
  const share = (n) => `${(n / review.total) * 100}%`;
  const dots = review.form.map((r) => `<span class="match-dot match-dot-${RESULTS[r].tone}" title="${r}">${RESULTS[r].short}</span>`).join("");
  return `<div class="match-summary">
      <div class="match-stat">
        <span class="match-stat-label">${review.total} นัด · ชนะ ${review.win} เสมอ ${review.draw} แพ้ ${review.lose}</span>
        <span class="match-split"><span class="match-split-win" style="width:${share(review.win)}"></span><span class="match-split-draw" style="width:${share(review.draw)}"></span><span class="match-split-lose" style="width:${share(review.lose)}"></span></span>
      </div>
      <div class="match-stat"><span class="match-stat-label">ประตูได้ / เสีย</span><span class="match-stat-value">${review.goalsFor} / ${review.goalsAgainst}</span></div>
      <div class="match-stat"><span class="match-stat-label">ฟอร์ม ${review.form.length} นัดล่าสุด (เก่า → ใหม่)</span><span class="match-form">${dots || "-"}</span></div>
    </div>
    <div class="match-leaders">
      ${leaderCard("football", "ยิงมากสุด", review.topScorer, " ประตู")}
      ${leaderCard("trending-up", "แอสซิสต์มากสุด", review.topAssist, " ครั้ง")}
      ${leaderCard("star", "คะแนนเฉลี่ยสูงสุด", review.topRating, "")}
    </div>
    <div class="match-items">${review.recent.map((m, i) => matchItem(m, i === 0)).join("")}</div>`;
}
