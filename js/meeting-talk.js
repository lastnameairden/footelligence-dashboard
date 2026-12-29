// สัปดาห์ "คุยกับนักกีฬา" (แทนการประชุมโค้ช): เลือกนักกีฬาคะแนน MASC สูง นัดละ 1 คน มีโค้ชประจำรุ่นเข้าร่วม
// ตรรกะล้วนๆ และ HTML (เทสต์ใน Node ได้) · การอ่าน/เขียน Firestore อยู่ที่ coach-meetings-ui.js
// เก็บที่เอกสารนัด: coachMeetings/{id}.talk = { playerId, name, ageGroup, coachIds, coachName } — ไม่เก็บคะแนน คำนวณตอนแสดง
import { escapeHtml, ageGroupNumber } from "./ui-utils.js";
import { categoryRawScore, isEvaluationComplete, scoreToGrade } from "./masc-data.js";
import { mascPeriodName } from "./masc-period.js";
import { icon } from "./icons.js";

export const TALK_ROWS_SHOWN = 5;

const CATEGORIES = ["M", "A", "S", "C"];
const MONTHS = ["ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.", "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค."];

export function talkPlayerName(player) {
  const nickname = String(player.nickname || "").trim();
  if (!nickname) return player.fullName || "-";
  return nickname.startsWith("น้อง") ? nickname : `น้อง${nickname}`;
}

// รุ่นอายุที่เลือกได้ = รุ่นที่โค้ชของทีมดูแล (coaches = [{ id, name, ageGroups }])
export function talkAgeOptions(coaches) {
  const byAge = new Map();
  for (const c of coaches) {
    for (const age of c.ageGroups || []) {
      if (!byAge.has(age)) byAge.set(age, []);
      byAge.get(age).push(c);
    }
  }
  return [...byAge]
    .sort((a, b) => ageGroupNumber(a[0]) - ageGroupNumber(b[0]))
    .map(([ageGroup, list]) => ({ ageGroup, coachIds: list.map((c) => c.id), coachName: list.map((c) => c.name).join(", ") }));
}

const timeOf = (e) => e.updatedAt?.seconds ?? e.createdAt?.seconds ?? 0;

// อันดับของรุ่นอายุหนึ่ง จากช่วงประเมินล่าสุดที่มีคนประเมินครบ · labels = ชื่อช่วงเรียงใหม่ → เก่า
export function talkRanking({ players, evaluations, labels, ageGroup }) {
  const inAge = players.filter((p) => p.ageGroup === ageGroup);
  const byId = new Map(inAge.map((p) => [p.id, p]));
  const complete = evaluations.filter((e) => byId.has(e.playerId) && isEvaluationComplete(e));
  const label = labels.find((l) => complete.some((e) => e.assessmentPeriod === l)) ?? null;
  const latest = new Map();
  for (const e of complete.filter((x) => x.assessmentPeriod === label).sort((a, b) => timeOf(a) - timeOf(b))) latest.set(e.playerId, e);
  const rows = [...latest.values()].map((e) => {
    const raws = CATEGORIES.map((c) => categoryRawScore(e.scores[c]));
    return {
      playerId: e.playerId,
      name: talkPlayerName(byId.get(e.playerId)),
      average: raws.reduce((s, x) => s + x, 0) / raws.length,
      grades: raws.map(scoreToGrade)
    };
  });
  rows.sort((a, b) => b.average - a.average || a.name.localeCompare(b.name, "th"));
  return { label, rows, evaluated: rows.length, total: inAge.length };
}

// คนที่เคยถูกเลือกในนัดอื่น: playerId → "คุยแล้ว ม.ค." (ถึงวันแล้ว) หรือ "นัดไว้ 13 ม.ค."
export function talkHistory(meetings, todayStr, currentMeetingId) {
  const out = new Map();
  const picked = meetings.filter((m) => m.kind === "talk" && m.talk?.playerId && m.id !== currentMeetingId).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  for (const m of picked) {
    const [, month, day] = m.date.split("-").map(Number);
    out.set(m.talk.playerId, m.date < todayStr ? `คุยแล้ว ${MONTHS[month - 1]}` : `นัดไว้ ${day} ${MONTHS[month - 1]}`);
  }
  return out;
}

// บรรทัดที่ทุกมุมมองเห็น (โค้ช/ผู้บริหาร/ทีมสต๊าฟ/แอดมิน)
export function talkLineHtml(talk, { forCoach = false } = {}) {
  if (!talk?.playerId) return "";
  const ask = forCoach ? " — โปรดนัดหมายนักกีฬาให้เข้าร่วม" : "";
  return `<p class="talk-line">${icon("star")} <span>นัดนี้คุยกับ <strong>${escapeHtml(talk.name)}</strong> (${escapeHtml(talk.ageGroup)}) · โค้ชประจำรุ่น: ${escapeHtml(talk.coachName || "-")}${ask}</span></p>`;
}

function rowHtml(meetingId, row, history, pickedId) {
  const note = history.get(row.playerId);
  const noteHtml = note ? ` <span class="meet-sub">· ${escapeHtml(note)}</span>` : "";
  const on = row.playerId === pickedId;
  const buttonClass = on ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm";
  return `<div class="talk-row">
      <span class="meet-name">${escapeHtml(row.name)}${noteHtml}</span>
      <span class="talk-score">${row.average.toFixed(2)}</span>
      <span class="talk-grades">${row.grades.join(" · ")}</span>
      <button type="button" class="${buttonClass}" data-action="talk-pick" data-doc="${escapeHtml(meetingId)}" data-player="${escapeHtml(row.playerId)}" aria-pressed="${on}">${on ? "เลือกแล้ว" : "เลือก"}</button>
    </div>`;
}

// เนื้อหาในส่วน "คุยกับนักกีฬา" ของแอดมิน · ranking = talkRanking ของรุ่นที่เลือก (selected)
export function talkPickerHtml({ meetingId, talk, coachIds, options, selected, ranking, history }) {
  const pickedId = talk?.playerId ?? null;
  const current = talk?.playerId
    ? `${talkLineHtml(talk)}
       ${(talk.coachIds || []).some((id) => coachIds.includes(id)) ? "" : `<p class="talk-warning">${icon("alert-triangle")} โค้ชประจำรุ่นที่เลือกไว้ไม่อยู่ในทีมแล้ว — เลือกนักกีฬาใหม่</p>`}
       <div><button type="button" class="btn btn-ghost btn-sm" data-action="talk-clear" data-doc="${escapeHtml(meetingId)}">ยกเลิกการเลือก</button></div>`
    : "";
  if (options.length === 0) return `${current}<p class="meet-sub">โค้ชของทีมยังไม่ได้ระบุรุ่นอายุ จึงเลือกนักกีฬาไม่ได้</p>`;
  const optionHtml = options
    .map((o) => `<option value="${escapeHtml(o.ageGroup)}"${o.ageGroup === selected ? " selected" : ""}>${escapeHtml(o.ageGroup)} · ${escapeHtml(o.coachName)}</option>`)
    .join("");
  const source = ranking.label ? `คะแนนจากช่วง ${mascPeriodName(ranking.label)} · ประเมินครบ ${ranking.evaluated} จาก ${ranking.total} คน` : "";
  const rows = ranking.rows.map((r) => rowHtml(meetingId, r, history, pickedId));
  const rest = rows.slice(TALK_ROWS_SHOWN);
  const list = rows.length
    ? `<div>
        <div class="talk-row talk-head"><span>นักกีฬา</span><span>เฉลี่ย</span><span>M · A · S · C</span><span></span></div>
        ${rows.slice(0, TALK_ROWS_SHOWN).join("")}
        ${rest.length ? `<details class="talk-more"><summary>ดูอีก ${rest.length} คน</summary>${rest.join("")}</details>` : ""}
      </div>`
    : `<p class="meet-sub">รุ่น ${escapeHtml(selected)} ยังไม่มีนักกีฬาที่ประเมิน MASC ครบ</p>`;
  return `${current}
    <div class="talk-controls">
      <label class="meet-sub" for="talk-age">รุ่นที่สะดวก</label>
      <select id="talk-age" class="field-input talk-age" data-talk-age data-doc="${escapeHtml(meetingId)}">${optionHtml}</select>
      <span class="meet-sub">${escapeHtml(source)}</span>
    </div>
    ${list}`;
}
