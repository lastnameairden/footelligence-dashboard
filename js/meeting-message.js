// ข้อความแจ้งโค้ชในไลน์ของตารางประชุม (สร้างจากนัดจริง แก้ได้ก่อนคัดลอก — ระบบไม่ส่งเข้าไลน์เอง) ตรรกะล้วนๆ ไม่พึ่ง DOM/Firebase
// ปีในข้อความเป็น พ.ศ.

import { MEETING_TEAM_SLOTS, isTalkMeeting, recapDeadline, thaiMeetingDateLabel, thaiMonthLabel } from "./coach-meetings.js";
import { talkRoleLabel } from "./meeting-talk.js";
import { safeHttpUrl } from "./ui-utils.js";

const toBuddhistYear = (label) => label.replace(/\d{4}$/, (y) => String(Number(y) + 543));
const dateLabel = (date) => toBuddhistYear(thaiMeetingDateLabel(date));

export const MEETING_MESSAGE_CLOSING = [
  "หากโค้ชท่านใดไม่สะดวกเข้าประชุม กรุณาแจ้งให้ทราบ",
  "✅ ถ้าทราบแล้ว กรุณาตอบกลับข้อความนี้เพื่อยืนยัน ขอบคุณครับ 🙏"
];

// meetings = เอกสารนัดของเดือนนั้น (coachNames = รายชื่อที่จะแสดง) · teams = ชื่อทีมที่ใส่ในข้อความ
// นัดคุยกับนักกีฬาใส่ในข้อความเสมอ แม้ยังไม่ได้เลือกนักกีฬา (ยังไม่มีโค้ช)
const inMessage = (m) => isTalkMeeting(m) || (m.coachIds || []).length > 0;

// สัปดาห์ที่มีนัดของทีมที่เลือก เรียงจากน้อยไปมาก
export function messageWeeks(meetings, teams) {
  return [...new Set(meetings.filter((m) => teams.includes(m.team) && inMessage(m)).map((m) => m.week))].sort((a, b) => a - b);
}

function weekEntries(meetings, teams, week) {
  return MEETING_TEAM_SLOTS.filter((s) => teams.includes(s.team))
    .map((s) => meetings.find((m) => m.team === s.team && m.week === week))
    .filter((m) => m && inMessage(m));
}

const TALK_WHO = "มีเพียงเฮดโค้ช (นักกีฬาตำแหน่งประตูเป็นโค้ชประตู) นักกีฬา และทีมหลังบ้าน";

// บรรทัดของนัดคุยกับนักกีฬา: บอกเฮดโค้ช/โค้ชประตูว่าต้องนัดหมายใคร (ชื่อนักกีฬาใส่เสมอ ชื่อโค้ชตามตัวเลือก)
function talkAsk(m, includeNames) {
  if (!m.talk?.name) return "   (ยังไม่ได้เลือกนักกีฬา)";
  const coaches = includeNames && (m.coachNames || []).length ? m.coachNames.join(", ") : talkRoleLabel(m.talk);
  return `   👉 ${coaches} นัดหมาย ${m.talk.name} (${m.talk.ageGroup}) ให้มาตามวันเวลานี้`;
}

// หัวข้อของสัปดาห์: ถ้าทุกทีมวันเดียวกันใส่วันที่ที่หัว ไม่งั้นใส่วันที่ท้ายบรรทัดของแต่ละทีม
function weekBlock(entries, heading, { includeNames, includeLink }) {
  const sameDate = new Set(entries.map((m) => m.date)).size === 1;
  const lines = [sameDate ? `${heading}${dateLabel(entries[0].date)}` : heading.replace(/ · $/, "")];
  for (const m of entries) {
    const talk = isTalkMeeting(m);
    lines.push(`• ${m.team}${sameDate ? "" : ` ${dateLabel(m.date)}`} เวลา ${m.startTime}–${m.endTime} น.${talk ? " (คุยกับนักกีฬา)" : ""}`);
    if (talk) lines.push(talkAsk(m, includeNames));
    else if (includeNames) lines.push(`   ${(m.coachNames || []).join(", ")}`);
    const link = includeLink ? safeHttpUrl(m.meetLink) : "";
    if (link) lines.push(`   Meet: ${m.meetLink}`);
  }
  return lines;
}

// type = "month" (ตารางทั้งเดือน) | "week" (เตือนรายสัปดาห์ ตาม week) — ไม่มีนัดตามเงื่อนไข = ""
export function meetingMessage({ type = "month", month, week, meetings, teams, includeNames = true, includeLink = false }) {
  const weeks = messageWeeks(meetings, teams);
  const chosen = type === "week" ? weeks.filter((w) => w === week) : weeks;
  if (chosen.length === 0) return "";
  const options = { includeNames, includeLink };
  const school = teams.length === 1 ? ` · ${teams[0]}` : "";
  const lines = [];
  const entries = chosen.flatMap((w) => weekEntries(meetings, teams, w));
  const onlyTalk = entries.every(isTalkMeeting);
  if (type === "week") {
    lines.push(`⏰ เตือน${onlyTalk ? "นัดคุยกับนักกีฬา" : "ประชุมโค้ช"}${school}`, "", ...weekBlock(entries, "📅 ", options));
  } else {
    // ทีมที่มีนัดแต่เป็นนัดคุยกับนักกีฬาทั้งหมด = เดือนนี้ทีมนั้นไม่มีประชุมโค้ช
    const everyTeamMeets = teams.every((t) => !entries.some((m) => m.team === t) || entries.some((m) => m.team === t && !isTalkMeeting(m)));
    lines.push(`📣 ตาราง${onlyTalk ? "นัดคุยกับนักกีฬา" : "ประชุมโค้ช"} เดือน${toBuddhistYear(thaiMonthLabel(month))}${school}`);
    if (!onlyTalk) lines.push(everyTeamMeets ? "โค้ชแต่ละท่านเข้าประชุมเดือนละ 1 ครั้ง ตามรายชื่อด้านล่าง" : "โค้ชเข้าร่วมตามรายชื่อด้านล่าง");
    if (entries.some(isTalkMeeting)) lines.push(onlyTalk ? `เดือนนี้ไม่มีประชุมโค้ช ${TALK_WHO}` : `นัดคุยกับนักกีฬา ${TALK_WHO}`);
    chosen.forEach((w, i) => lines.push("", ...weekBlock(weekEntries(meetings, teams, w), `📅 ครั้งที่ ${i + 1} · `, options)));
  }
  const notes = [];
  const picked = entries.filter((m) => isTalkMeeting(m) && m.talk?.name);
  if (picked.length) notes.push(`📌 ${[...new Set(picked.map((m) => talkRoleLabel(m.talk)))].join(" / ")}: นัดนักกีฬาล่วงหน้า แล้วตอบกลับว่าเข้าร่วมได้หรือไม่ (แจ้งผู้ปกครองเฉพาะเมื่อโรงเรียนต้องให้ผู้ปกครองอนุญาตหรือยืนยัน)`);
  if (!onlyTalk) notes.push(`📝 หลังประชุม ส่งงานในเว็บภายใน${dateLabel(recapDeadline(month))}`);
  // เดือน/สัปดาห์ที่มีแต่นัดคุยกับนักกีฬาใช้คำว่า "เข้าร่วม" แทน "เข้าประชุม"
  lines.push("", ...notes, ...MEETING_MESSAGE_CLOSING.map((line) => (onlyTalk ? line.replace("เข้าประชุม", "เข้าร่วม") : line)));
  return lines.join("\n");
}
