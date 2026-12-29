// สัปดาห์ "คุยกับนักกีฬา" (แทนการประชุมโค้ช): เลือกนักกีฬาคะแนน MASC สูง นัดละ 1 คน
// ผู้เข้าร่วม = เฮดโค้ชของรุ่น · นักกีฬาตำแหน่ง GK ให้โค้ชประตูเข้าแทน
// ตรรกะล้วนๆ และ HTML (เทสต์ใน Node ได้) · การอ่าน/เขียน Firestore อยู่ที่ coach-meetings-ui.js
// เก็บที่เอกสารนัด: coachMeetings/{id}.talk = { playerId, name, ageGroup, role, coachIds, coachName } — ไม่เก็บคะแนน คำนวณตอนแสดง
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

const ROLE_LABEL = { head_coach: "เฮดโค้ช", gk_coach: "โค้ชประตู" };
// นัดที่บันทึกไว้ก่อนมี role ยังเรียก "โค้ชประจำรุ่น"
export const talkRoleLabel = (talk) => ROLE_LABEL[talk?.role] ?? "โค้ชประจำรุ่น";

// โค้ชที่ต้องเข้านัดของนักกีฬาคนนี้ (coaches = [{ id, name, ageGroups, coachPosition }]) · coachIds ว่าง = ยังไม่ได้ตั้งตำแหน่งโค้ช
export function talkAssignment(coaches, player) {
  const role = player.position === "GK" ? "gk_coach" : "head_coach";
  const list = coaches.filter((c) => c.coachPosition === role && (c.ageGroups || []).includes(player.ageGroup));
  return { role, coachIds: list.map((c) => c.id), coachName: list.map((c) => c.name).join(", ") };
}

// รุ่นอายุที่เลือกได้ = รุ่นที่โค้ชของทีมดูแล · ป้ายในตัวเลือกคือเฮดโค้ชของรุ่น
export function talkAgeOptions(coaches) {
  const ages = new Set(coaches.flatMap((c) => c.ageGroups || []));
  return [...ages]
    .sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b))
    .map((ageGroup) => ({ ageGroup, headName: talkAssignment(coaches, { ageGroup }).coachName }));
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
  return `<p class="talk-line">${icon("star")} <span>นัดนี้คุยกับ <strong>${escapeHtml(talk.name)}</strong> (${escapeHtml(talk.ageGroup)}) · ${talkRoleLabel(talk)}: ${escapeHtml(talk.coachName || "-")}${ask}</span></p>`;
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

// คำเตือนเมื่อโค้ชของนัดไม่ตรงกับตำแหน่งโค้ชปัจจุบัน · expected = talkAssignment ของนักกีฬาที่เลือกไว้ (null = ไม่พบนักกีฬาแล้ว)
function assignmentWarningHtml(meetingId, talk, expected) {
  if (!expected) return "";
  const warn = (text, extra = "") => `<p class="talk-warning">${icon("alert-triangle")} ${text}</p>${extra}`;
  const role = talkRoleLabel(expected);
  if (expected.coachIds.length === 0) return warn(`ยังไม่มี${role}ของรุ่น ${escapeHtml(talk.ageGroup)} — ตั้งตำแหน่งในข้อมูลโค้ชก่อน`);
  const key = (ids) => String([...(ids || [])].sort());
  if (talk.role === expected.role && key(talk.coachIds) === key(expected.coachIds)) return "";
  return warn(
    `นัดนี้ควรเป็น${role}: ${escapeHtml(expected.coachName)}`,
    `<div><button type="button" class="btn btn-secondary btn-sm" data-action="talk-pick" data-doc="${escapeHtml(meetingId)}" data-player="${escapeHtml(talk.playerId)}">อัปเดตโค้ชของนัด</button></div>`
  );
}

// แก้ชื่อเล่นของนักกีฬาที่เลือกไว้ · rename = { nickname, editing, draft } (null = ไม่พบนักกีฬาแล้ว)
function renameHtml(meetingId, rename) {
  if (!rename?.editing) return "";
  return `<div class="talk-rename">
      <label class="meet-sub" for="talk-nick">ชื่อเล่นนักกีฬา</label>
      <div class="talk-controls">
        <input id="talk-nick" type="text" class="field-input talk-nick" maxlength="60" data-talk-nick value="${escapeHtml(rename.draft ?? rename.nickname)}" />
        <button type="button" class="btn btn-primary btn-sm" data-action="talk-rename-save" data-doc="${escapeHtml(meetingId)}">บันทึกชื่อ</button>
        <button type="button" class="btn btn-ghost btn-sm" data-action="talk-rename-cancel">ยกเลิก</button>
      </div>
      <p class="meet-sub">แก้ที่ข้อมูลนักกีฬาด้วย</p>
    </div>`;
}

// เนื้อหาในส่วน "คุยกับนักกีฬา" ของแอดมิน · ranking = talkRanking ของรุ่นที่เลือก (selected)
export function talkPickerHtml({ meetingId, talk, expected = null, rename = null, options, selected, ranking, history }) {
  const pickedId = talk?.playerId ?? null;
  const renameButton = rename && !rename.editing
    ? `<button type="button" class="btn btn-ghost btn-sm" data-action="talk-rename" data-doc="${escapeHtml(meetingId)}">${icon("edit")} แก้ไขชื่อ</button>`
    : "";
  const current = talk?.playerId
    ? `${talkLineHtml(talk)}
       ${assignmentWarningHtml(meetingId, talk, expected)}
       <div class="talk-controls">${renameButton}<button type="button" class="btn btn-ghost btn-sm" data-action="talk-clear" data-doc="${escapeHtml(meetingId)}">ยกเลิกการเลือก</button></div>
       ${renameHtml(meetingId, rename)}`
    : "";
  if (options.length === 0) return `${current}<p class="meet-sub">โค้ชของทีมยังไม่ได้ระบุรุ่นอายุ จึงเลือกนักกีฬาไม่ได้</p>`;
  const optionHtml = options
    .map((o) => `<option value="${escapeHtml(o.ageGroup)}"${o.ageGroup === selected ? " selected" : ""}>${escapeHtml(o.ageGroup)} · ${escapeHtml(o.headName || "ยังไม่มีเฮดโค้ช")}</option>`)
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
