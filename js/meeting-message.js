// ข้อความแจ้งโค้ชในไลน์ของตารางประชุม (สร้างจากนัดจริง แก้ได้ก่อนคัดลอก — ระบบไม่ส่งเข้าไลน์เอง) ตรรกะล้วนๆ ไม่พึ่ง DOM/Firebase
// ปีในข้อความเป็น พ.ศ.

import { MEETING_TEAM_SLOTS, isTalkMeeting, recapDeadline, thaiMeetingDateLabel, thaiMonthLabel } from "./coach-meetings.js";
import { safeHttpUrl } from "./ui-utils.js";

const toBuddhistYear = (label) => label.replace(/\d{4}$/, (y) => String(Number(y) + 543));
const dateLabel = (date) => toBuddhistYear(thaiMeetingDateLabel(date));

export const MEETING_MESSAGE_CLOSING = [
  "หากโค้ชท่านใดไม่สะดวกเข้าประชุม กรุณาแจ้งให้ทราบ",
  "✅ ถ้าทราบแล้ว กรุณาตอบกลับข้อความนี้เพื่อยืนยัน ขอบคุณครับ 🙏"
];

// meetings = เอกสารนัดของเดือนนั้น (coachNames = รายชื่อที่จะแสดง) · teams = ชื่อทีมที่ใส่ในข้อความ
// สัปดาห์ที่มีนัดและมีโค้ชของทีมที่เลือก เรียงจากน้อยไปมาก
export function messageWeeks(meetings, teams) {
  return [...new Set(meetings.filter((m) => teams.includes(m.team) && (m.coachIds || []).length > 0).map((m) => m.week))].sort((a, b) => a - b);
}

function weekEntries(meetings, teams, week) {
  return MEETING_TEAM_SLOTS.filter((s) => teams.includes(s.team))
    .map((s) => meetings.find((m) => m.team === s.team && m.week === week))
    .filter((m) => m && (m.coachIds || []).length > 0);
}

// หัวข้อของสัปดาห์: ถ้าทุกทีมวันเดียวกันใส่วันที่ที่หัว ไม่งั้นใส่วันที่ท้ายบรรทัดของแต่ละทีม
function weekBlock(entries, heading, { includeNames, includeLink }) {
  const sameDate = new Set(entries.map((m) => m.date)).size === 1;
  const lines = [sameDate ? `${heading}${dateLabel(entries[0].date)}` : heading.replace(/ · $/, "")];
  for (const m of entries) {
    const talk = isTalkMeeting(m);
    lines.push(`• ${m.team}${sameDate ? "" : ` ${dateLabel(m.date)}`} เวลา ${m.startTime}–${m.endTime} น.${talk ? " (คุยกับนักกีฬา)" : ""}`);
    if (includeNames) {
      const coaches = (m.coachNames || []).join(", ");
      lines.push(talk && m.talk?.name ? `   ${m.talk.name} (${m.talk.ageGroup}) กับ ${coaches}` : `   ${coaches}`);
    }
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
    if (entries.some(isTalkMeeting)) lines.push(onlyTalk ? "เดือนนี้ไม่มีประชุมโค้ช เข้าเฉพาะโค้ชประจำรุ่น" : "นัดคุยกับนักกีฬา เข้าเฉพาะโค้ชประจำรุ่น");
    chosen.forEach((w, i) => lines.push("", ...weekBlock(weekEntries(meetings, teams, w), `📅 ครั้งที่ ${i + 1} · `, options)));
  }
  lines.push("", ...(onlyTalk ? [] : [`📝 หลังประชุม ส่งงานในเว็บภายใน${dateLabel(recapDeadline(month))}`]), ...MEETING_MESSAGE_CLOSING);
  return lines.join("\n");
}
