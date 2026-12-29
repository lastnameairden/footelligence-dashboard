// หน้าจอของระบบนัดประชุมโค้ชรายสัปดาห์ (ตรรกะล้วนๆ อยู่ที่ coach-meetings.js)
//   - ผู้ดูแลระบบหลัก: สร้างตารางประจำเดือน เลือกวันพุธ/พฤหัสบดีรายสัปดาห์ ใส่ลิงก์ Google Meet ย้ายโค้ชข้ามสัปดาห์ ยืนยันรายชื่อ/บันทึกผลเข้าประชุม
//   - ผู้ดูแลระบบ + ทีมสต๊าฟ (สิทธิ์ meetings): เขียนวาระ+แนบไฟล์ก่อนประชุม (แยกส่วนกลาง/สายโค้ชผู้เล่น/โค้ชประตู/ฟิตเนสโค้ช)
//     กรอกความคิดเห็นหลังประชุม (โค้ชไม่เห็น) และติดตามงานหลังประชุมที่โค้ชแต่ละคนส่ง
//   - โค้ช: การ์ด "ประชุมครั้งถัดไป" (วาระ+ไฟล์ของส่วนกลางและสายตัวเอง) + งานหลังประชุม (ความรู้ที่ได้ / นำไปใช้ในสนาม) ส่งก่อนกำหนดสิ้นเดือน + แจ้งเตือนที่กระดิ่ง
import {
  collection,
  getDocs,
  query,
  where,
  doc,
  setDoc,
  updateDoc,
  writeBatch,
  deleteField,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import {
  ref as storageRef,
  uploadBytes,
  getDownloadURL,
  deleteObject
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-storage.js";
import { db, storage, auth } from "./firebase-init.js";
import { icon } from "./icons.js";
import { escapeHtml, safeHttpUrl, ageGroupSortKey, teamDateRangeQuery, todayBangkok, thisMonthBangkok } from "./ui-utils.js";
import {
  MEETING_TEAM_SLOTS,
  MEETING_WEEKS_PER_MONTH,
  ALL_MEETING_WEEKS,
  groupSizeText,
  isTalkMeeting,
  meetingHasRecords,
  planToTalk,
  planToCoach,
  upcomingMeetingsForCoach,
  normalizeWeeks,
  scheduleGaps,
  weeksForCount,
  MEETING_WEEKDAY_LABELS,
  DEFAULT_MEETING_WEEKDAYS,
  MEETING_ATTENDANCE_LABELS,
  MEETING_SECTIONS,
  COACH_RECAP_FIELDS,
  recapDeadline,
  recapDocId,
  recapStatus,
  recapStatusView,
  recapTasksForCoach,
  validateRecapInput,
  addDaysToDate,
  addMonthsToMonth,
  attendanceView,
  buildTeamMeetingDocs,
  coachTrackOf,
  daysUntil,
  defaultMeetingWeek,
  pendingAttendance,
  recapProgress,
  describeDaysUntil,
  googleCalendarUrl,
  isValidMeetingLink,
  meetingDate,
  meetingFilePath,
  meetingHistoryRows,
  meetingWeekdayOf,
  sectionHasPlan,
  sectionsForTrack,
  summarizeMeetingAttendance,
  thaiMeetingDateLabel,
  thaiMonthLabel,
  validateMeetingFile
} from "./coach-meetings.js";
import { meetingMessage, messageWeeks } from "./meeting-message.js";
import { talkAgeOptions, talkAssignment, talkRanking, talkHistory, talkLineHtml, talkPickerHtml, talkPlayerName, talkRoleLabel } from "./meeting-talk.js";
import { groupRoundsByPeriod } from "./masc-rounds-view.js";

// สีของป้ายสายโค้ช (เขียน class เต็มๆ เพื่อให้ Tailwind สแกนเจอ)
const SECTION_TEXT_CLASS = {
  all: "text-slate-600",
  player: "text-blue-700",
  gk: "text-emerald-700",
  fit: "text-amber-700"
};
const sectionLabel = (key) => MEETING_SECTIONS.find((s) => s.key === key)?.label ?? key;

// ---------- ฝั่งผู้ดูแลระบบ ----------
const monthLabelEl = document.getElementById("admin-meetings-month-label");
const prevBtn = document.getElementById("admin-meetings-prev-btn");
const nextBtn = document.getElementById("admin-meetings-next-btn");
const statusEl = document.getElementById("admin-meetings-status");
const bodyEl = document.getElementById("admin-meetings-body");
const actionsEl = document.getElementById("admin-meetings-actions");

let viewMonth = thisMonthBangkok();
let selectedWeek = 1;
let weekChosen = false; // false = ให้ระบบเลือกสัปดาห์ (นัดล่าสุดที่ถึงวันแล้ว)
let activeTeam = null; // แท็บโรงเรียนที่เปิดอยู่ (null = โรงเรียนแรกที่ยังรอบันทึก)
let openFolds = new Set(); // ส่วนที่กางไว้ (agenda / link / manage) — คงไว้ตอนวาดใหม่
let pickedWeeks = null; // สัปดาห์ที่เลือกในตัวเลือก "จำนวนครั้งประชุม" (null = ยังไม่ได้แตะ)
let adjusting = false; // กำลังปรับจำนวนครั้งของเดือนที่สร้างตารางแล้ว
let pickedDays = {}; // week -> "wed" | "thu" ที่กดเลือกเองในตัวเลือก (ไม่มี = ใช้วันเดิมของนัด หรือค่าเริ่มต้นสลับพุธ/พฤหัสบดี)
let coachesByTeam = new Map(); // team -> [{ id, name, ageGroups, coachPosition }] เรียงตามรุ่นอายุ
let meetings = new Map(); // `${team}|${week}` -> { id, ...data }
let recaps = new Map(); // `${meetingId}_${coachId}` -> งานหลังประชุมที่โค้ชส่งแล้ว
let comments = new Map(); // meetingId -> { all, player, gk, fit } ความคิดเห็นของแอดมิน/ทีมสต๊าฟ
// ทีมสต๊าฟ (สิทธิ์ meetings) เห็นหน้าเดียวกับแอดมินแต่แก้ได้เฉพาะวาระ/ไฟล์/ความคิดเห็น — ลิงก์ Meet ผลเข้าประชุม และการแบ่งกลุ่มเป็นของแอดมินหลัก
let staffMode = false;
// หน้าทีมของทีมหลังบ้าน: แสดงเฉพาะทีมที่เลือก (scopeTeam) และเฉพาะโค้ชที่ดูแลรุ่นที่เลือก (scopeAgeGroup) — null/"" = ไม่กรอง (หน้าแอดมินเดิมเห็นทุกทีม)
// readOnly = ผู้บริหารทีมดูสรุปการประชุมของทีมตัวเอง (อ่านอย่างเดียว): ไม่มีฟอร์มวาระ/ความเห็น/แนบไฟล์ ไม่โหลดความเห็นของแอดมิน (ผู้บริหารไม่มีสิทธิ์อ่าน)
let readOnly = false;
let scopeTeam = null;
let scopeAgeGroup = "";
const scopedSlots = () => (scopeTeam ? MEETING_TEAM_SLOTS.filter((s) => s.team === scopeTeam) : MEETING_TEAM_SLOTS);
// ข้อความที่พิมพ์ค้างไว้ในช่องวาระ/ความคิดเห็น (ยังไม่กดบันทึก) — เก็บไว้เพราะทุกการกระทำโหลดหน้าใหม่ จะได้ไม่หายระหว่างสลับแท็บ/บันทึกอย่างอื่น
const drafts = new Map(); // `${meetingId}|${section}` -> { plan, comment }
const activeSection = new Map(); // meetingId -> section key ที่เปิดอยู่
// ข้อมูลสำหรับเลือกนักกีฬามาคุย (เฉพาะแอดมินหลัก) โหลดเมื่อกางส่วนนี้เท่านั้น: team -> { loading } | { error } | { players, evaluations, labels, meetings }
let talkData = new Map();
const talkAge = new Map(); // meetingId -> รุ่นอายุที่เลือกดูอยู่
let talkRename = null; // { meetingId, draft } ขณะแก้ชื่อนักกีฬา

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? "text-sm text-red-600" : "text-sm text-slate-500";
}

const meetingKey = (team, week) => `${team}|${week}`;
const findMeetingById = (id) => [...meetings.values()].find((x) => x.id === id);

// เนื้อหาที่วาดอยู่เป็นของมุมมองไหน — โหลดซ้ำมุมมองเดิม (หลังกดปุ่ม/บันทึก) คงของเดิมไว้จนได้ข้อมูลใหม่
// ไม่ล้างเป็น "กำลังโหลด..." เพราะหน้าจะสั้นลงแล้วเด้งกลับขึ้นบนสุด
let renderedView = "";
let reloadRequest = 0;

async function reload() {
  const view = [viewMonth, scopeTeam, scopeAgeGroup, staffMode, readOnly].join("|");
  const request = ++reloadRequest;
  monthLabelEl.textContent = thaiMonthLabel(viewMonth);
  if (view !== renderedView) {
    renderedView = "";
    actionsEl.innerHTML = "";
    bodyEl.innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  }
  try {
    // เปิดจากหน้าทีม (scopeTeam) ดึงเฉพาะของทีมนั้น — จำเป็นสำหรับผู้บริหารที่กฎ Firestore ให้อ่านได้เฉพาะเอกสารของทีมตัวเอง
    const scope = scopeTeam ? [where("team", "==", scopeTeam)] : [];
    const [coachSnap, meetingSnap, recapSnap, commentSnap] = await Promise.all([
      getDocs(query(collection(db, "coaches"), where("role", "==", "coach"), ...scope)),
      getDocs(query(collection(db, "coachMeetings"), ...scope, where("month", "==", viewMonth))),
      getDocs(query(collection(db, "coachMeetingRecaps"), ...scope, where("month", "==", viewMonth))),
      readOnly ? Promise.resolve({ forEach: () => {} }) : getDocs(query(collection(db, "coachMeetingComments"), ...scope, where("month", "==", viewMonth)))
    ]);
    if (request !== reloadRequest) return; // มีการโหลดใหม่กว่าแล้ว
    const teams = new Set(MEETING_TEAM_SLOTS.map((s) => s.team));
    coachesByTeam = new Map(MEETING_TEAM_SLOTS.map((s) => [s.team, []]));
    coachSnap.forEach((d) => {
      const c = d.data();
      if (c.status !== "approved" || !teams.has(c.team)) return;
      coachesByTeam.get(c.team).push({ id: d.id, name: c.name ?? "-", ageGroups: c.ageGroups || [], coachPosition: c.coachPosition || null });
    });
    for (const list of coachesByTeam.values()) {
      list.sort((a, b) => ageGroupSortKey(a.ageGroups) - ageGroupSortKey(b.ageGroups) || a.name.localeCompare(b.name));
    }
    meetings = new Map();
    meetingSnap.forEach((d) => {
      const m = { id: d.id, ...d.data() };
      meetings.set(meetingKey(m.team, m.week), m);
    });
    recaps = new Map();
    recapSnap.forEach((d) => recaps.set(d.id, d.data()));
    comments = new Map();
    commentSnap.forEach((d) => comments.set(d.id, d.data().comments || {}));
    render();
    renderedView = view;
  } catch (err) {
    console.error(err);
    if (request !== reloadRequest) return;
    if (view !== renderedView) bodyEl.innerHTML = "";
    setStatus("โหลดตารางประชุมไม่สำเร็จ: " + err.message, true);
  }
}

function weekdayOfWeek(week) {
  for (const s of MEETING_TEAM_SLOTS) {
    const m = meetings.get(meetingKey(s.team, week));
    if (m) return meetingWeekdayOf(m.date) || "wed";
  }
  return DEFAULT_MEETING_WEEKDAYS[week - 1];
}

function dateOfWeek(week) {
  for (const s of MEETING_TEAM_SLOTS) {
    const m = meetings.get(meetingKey(s.team, week));
    if (m) return m.date;
  }
  return meetingDate(viewMonth, week, DEFAULT_MEETING_WEEKDAYS[week - 1]);
}

const teamMeetingsOf = (team) => [...meetings.values()].filter((m) => m.team === team);
const coachMeetingsOf = (team) => teamMeetingsOf(team).filter((m) => !isTalkMeeting(m));
const talkWeeksOf = (team) => new Set(teamMeetingsOf(team).filter(isTalkMeeting).map((m) => m.week));

// โค้ชที่อนุมัติแล้วแต่ยังไม่อยู่ในนัดใดของเดือนนี้ (เช่น เพิ่งได้รับอนุมัติหลังสร้างตาราง) — หน้าทีมนับเฉพาะทีมที่เลือก
function unassignedCoaches() {
  const out = [];
  for (const s of scopedSlots()) {
    // ทีมที่ยังไม่มีตาราง หรือทั้งเดือนเป็นนัดคุยกับนักกีฬา ไม่นับรายคน (ไม่มีนัดประชุมโค้ชให้จัดเข้า)
    if (coachMeetingsOf(s.team).length === 0) continue;
    const assigned = new Set(coachMeetingsOf(s.team).flatMap((m) => m.coachIds || []));
    for (const c of coachesByTeam.get(s.team) || []) {
      if (!assigned.has(c.id)) out.push({ ...c, team: s.team });
    }
  }
  return out;
}

// ชื่อโค้ชในนัดนี้ที่อยู่ในสายที่เลือก (ส่วนกลาง = ทุกคน)
function membersOfSection(m, sec) {
  const roster = new Map((coachesByTeam.get(m.team) || []).map((c) => [c.id, c]));
  const names = m.coachNames || [];
  return (m.coachIds || [])
    .map((id, i) => ({ name: names[i] ?? id, track: coachTrackOf(roster.get(id)?.coachPosition) }))
    .filter((c) => sec === "all" || c.track === sec)
    .map((c) => c.name);
}

function fileTagsHtml(m, sec, files, removable) {
  return files
    .map((f, i) => {
      const href = safeHttpUrl(f.url);
      const name = escapeHtml(f.name);
      const remove = removable
        ? ` <button type="button" class="text-slate-400" data-action="remove-file" data-doc="${escapeHtml(m.id)}" data-sec="${sec}" data-index="${i}" aria-label="ลบไฟล์ ${name}">${icon("close")}</button>`
        : "";
      return `<span class="badge badge-neutral">${icon("paperclip")} ${href ? `<a href="${href}" target="_blank" rel="noopener noreferrer">${name}</a>` : name}${remove}</span>`;
    })
    .join(" ");
}

// โหมดอ่านอย่างเดียว (ผู้บริหารทีม): วาระและไฟล์ประกอบการประชุมของส่วนนี้ ไม่มีช่องกรอก
function sectionReadHtml(m, sec) {
  const saved = (m.sections || {})[sec] || {};
  const plan = String(saved.plan || "").trim();
  const mine = membersOfSection(m, sec);
  const who = sec === "all" ? "โค้ชทุกคนในกลุ่มเห็น" : `โค้ชสาย${sectionLabel(sec)}ในกลุ่มนี้: ${mine.length ? escapeHtml(mine.join(", ")) : "ไม่มี"}`;
  const files = saved.files || [];
  return `
    <div class="space-y-3">
      <p class="text-xs text-slate-500">${who}</p>
      ${plan ? `<p class="text-sm text-slate-800" ${preLine}>${escapeHtml(plan)}</p>` : '<p class="text-sm text-slate-400">ยังไม่มีวาระในส่วนนี้</p>'}
      ${files.length ? `<div class="flex items-center gap-2 flex-wrap">${fileTagsHtml(m, sec, files, false)}</div>` : ""}
    </div>`;
}

function sectionFormHtml(m, sec) {
  const saved = (m.sections || {})[sec] || {};
  const draft = drafts.get(`${m.id}|${sec}`) || {};
  const plan = escapeHtml(draft.plan ?? saved.plan ?? "");
  const comment = escapeHtml(draft.comment ?? (comments.get(m.id) || {})[sec] ?? "");
  const mine = membersOfSection(m, sec);
  const who = sec === "all" ? "โค้ชทุกคนในกลุ่มเห็น" : `โค้ชสาย${sectionLabel(sec)}ในกลุ่มนี้: ${mine.length ? escapeHtml(mine.join(", ")) : "ไม่มี"}`;
  return `
    <div class="space-y-3" data-section-form>
      <p class="text-xs text-slate-500">${who}</p>
      <div>
        <label class="field-label">ก่อนประชุม: หัวข้อที่จะให้ความรู้</label>
        <textarea rows="3" class="field-input" data-field="plan" data-doc="${escapeHtml(m.id)}" data-sec="${sec}" placeholder="หัวข้อและประเด็นที่จะพูดในส่วนนี้">${plan}</textarea>
      </div>
      <div class="flex items-center gap-2 flex-wrap">
        ${fileTagsHtml(m, sec, saved.files || [], true)}
        <button type="button" class="btn btn-secondary btn-sm" data-action="pick-file">${icon("paperclip")} แนบไฟล์</button>
        <input type="file" class="hidden" accept="image/*,application/pdf" data-file-input data-doc="${escapeHtml(m.id)}" data-sec="${sec}" />
      </div>
      <p class="text-xs text-slate-400">PDF หรือรูปภาพ ไม่เกิน 10MB ต่อไฟล์ แนบได้สูงสุด 3 ไฟล์ต่อส่วน โค้ชเห็นทันทีที่แนบ</p>
      <div>
        <label class="field-label">ความคิดเห็นหลังประชุม <span class="badge badge-neutral">${icon("lock")} โค้ชไม่เห็น</span></label>
        <textarea rows="2" class="field-input" data-field="comment" data-doc="${escapeHtml(m.id)}" data-sec="${sec}" placeholder="สิ่งที่สังเกตจากการประชุม แนวทางต่อยอด คำชม">${comment}</textarea>
      </div>
      <div><button type="button" class="btn btn-primary btn-sm" data-action="save-section" data-doc="${escapeHtml(m.id)}" data-sec="${sec}">บันทึกส่วน${sectionLabel(sec)}</button></div>
    </div>`;
}

// ป้ายสถานะงานหลังประชุมของโค้ชคนหนึ่ง (ว่างถ้ายังไม่ถึงวันประชุม) — class เขียนเต็มเพื่อให้ Tailwind/เทสต์สแกนเจอ
const RECAP_TONE_BADGE = {
  success: "badge badge-success",
  warning: "badge badge-warning",
  danger: "badge badge-danger",
  neutral: "badge badge-neutral"
};

function recapStatusBadge(status) {
  if (status.state === "upcoming" || status.state === "none") return "";
  const view = recapStatusView(status);
  return `<span class="${RECAP_TONE_BADGE[view.tone]}">${escapeHtml(view.text)}</span>`;
}

// คำตอบที่โค้ชส่งแล้ว กางดูได้ในแถวของโค้ชคนนั้น
function recapAnswerHtml(recap) {
  const rows = COACH_RECAP_FIELDS.map(
    (f) => `<div class="mt-2">
        <p class="text-xs font-semibold text-slate-500">${f.label}</p>
        <p class="text-sm text-slate-800" ${preLine}>${escapeHtml(recap[f.key] || "-")}</p>
      </div>`
  ).join("");
  return `<details class="w-full"><summary class="text-xs text-blue-700 cursor-pointer">ดูคำตอบ</summary>${rows}</details>`;
}
// โค้ชในนัดนี้ที่ผ่านตัวกรองรุ่นอายุ (ไม่ได้เลือกรุ่น = ทุกคน)
function keptCoachIds(m) {
  const ids = (m && m.coachIds) || [];
  if (!scopeAgeGroup) return ids;
  const roster = new Map((coachesByTeam.get(m.team) || []).map((c) => [c.id, c]));
  return ids.filter((id) => (roster.get(id)?.ageGroups || []).includes(scopeAgeGroup));
}

// สัปดาห์ที่มีนัดของทีมที่แสดงอยู่
const scheduledWeeks = () => normalizeWeeks([...meetings.values()].map((m) => m.week));
const recapMeetingIds = () => new Set([...recaps.values()].map((r) => r.meetingId));
// สัปดาห์ที่มีผลเข้าประชุมหรือมีโค้ชส่งงานหลังประชุมแล้ว — เอาออกไม่ได้
function lockedWeeks() {
  const sent = recapMeetingIds();
  return normalizeWeeks([...meetings.values()].filter((m) => meetingHasRecords(m, sent)).map((m) => m.week));
}

// วัน (พุธ/พฤหัสบดี) และวันที่ของสัปดาห์ในตัวเลือก: ที่กดเลือกเองมาก่อน ไม่งั้นตามนัดที่มีอยู่/ค่าเริ่มต้น
const pickedDay = (week) => pickedDays[week] ?? weekdayOfWeek(week);
const pickedDate = (week) => (pickedDays[week] ? meetingDate(viewMonth, week, pickedDays[week]) : dateOfWeek(week));

// ตัวเลือกจำนวนครั้ง + สัปดาห์ที่ประชุม — ใช้ทั้งตอนสร้างตารางครั้งแรกและตอน "ปรับจำนวนครั้ง"
function pickerHtml() {
  const locked = adjusting ? lockedWeeks() : [];
  const count = pickedWeeks.length;
  const toggle = (on) => `btn btn-sm ${on ? "btn-primary" : "btn-secondary"}`;
  const countButtons = ALL_MEETING_WEEKS.map(
    (n) => `<button type="button" class="${toggle(count === n)}" data-action="pick-count" data-count="${n}" aria-pressed="${count === n}">${n} ครั้ง</button>`
  ).join("");
  // แถวละสัปดาห์: ปุ่มเลือก/เอาออก + เลือกวันพุธหรือพฤหัสบดีของสัปดาห์นั้น + วันที่ที่จะได้ (กดวันของสัปดาห์ที่ยังไม่เลือก = เลือกให้ด้วย)
  const weekRows = ALL_MEETING_WEEKS.map((w) => {
    const on = pickedWeeks.includes(w);
    const day = pickedDay(w);
    const dayButtons = ["wed", "thu"]
      .map((d) => {
        const cls = d === day ? "bg-blue-50 text-blue-700 font-semibold" : "bg-white text-slate-600";
        return `<button type="button" data-action="pick-day" data-week="${w}" data-day="${d}" class="px-3 py-1 text-sm ${cls}" aria-pressed="${d === day}">${MEETING_WEEKDAY_LABELS[d]}</button>`;
      })
      .join("");
    return `<div class="flex items-center gap-3 flex-wrap">
        <button type="button" class="${toggle(on)}" data-action="pick-week" data-week="${w}" aria-pressed="${on}">สัปดาห์ ${w}</button>
        <span class="inline-flex rounded-lg border border-slate-200 overflow-hidden">${dayButtons}</span>
        <span class="text-sm text-slate-700">${escapeHtml(thaiMeetingDateLabel(pickedDate(w)))}</span>
        ${locked.includes(w) ? '<span class="badge badge-neutral">มีข้อมูลแล้ว</span>' : ""}
      </div>`;
  }).join("");
  const teams = scopedSlots().filter((s) => (coachesByTeam.get(s.team) || []).length > 0);
  const summary =
    count === 0
      ? "ยังไม่ได้เลือกสัปดาห์"
      : `นัด ${count} ครั้ง · สัปดาห์ประชุมโค้ชแบ่งโค้ชเฉลี่ยเท่าๆ กัน คนละ 1 ครั้ง — ${teams.map((s) => {
          const size = coachesByTeam.get(s.team).length;
          const talk = pickedWeeks.filter((w) => talkWeeksOf(s.team).has(w)).length;
          if (talk === count) return `${s.team} คุยกับนักกีฬา ${talk} ครั้ง (ไม่มีประชุมโค้ช)`;
          const note = talk ? `, คุยกับนักกีฬา ${talk} ครั้ง` : "";
          return `${s.team} ${size} คน (ครั้งละ ${groupSizeText(size, count - talk)} คน${note})`;
        }).join(" · ")}`;
  const blocked = teams.length === 0 || count === 0 ? " disabled" : "";
  const allSchools = !scopeTeam; // หน้ารวม: ตั้งครั้งเดียวมีผลทุกโรงเรียน
  const buttons = adjusting
    ? `<button type="button" class="btn btn-primary" data-action="apply-weeks"${blocked}>${allSchools ? "บันทึกให้ทั้ง 3 โรงเรียน" : "บันทึกจำนวนครั้ง"}</button>
       <button type="button" class="btn btn-ghost" data-action="cancel-adjust">ยกเลิก</button>`
    : `<button type="button" class="btn btn-primary" data-action="generate"${blocked}>${allSchools ? "สร้างตารางให้ทั้ง 3 โรงเรียน" : "สร้างตารางประชุมเดือนนี้"}</button>`;
  return `<div class="card card-pad space-y-4">
      <p class="font-semibold text-slate-900">${adjusting ? "ปรับจำนวนครั้งประชุมของ" : "ยังไม่มีตารางประชุมของ"}${escapeHtml(thaiMonthLabel(viewMonth))}${allSchools ? " · ทั้ง 3 โรงเรียน" : ""}</p>
      <div class="space-y-2"><p class="text-sm font-semibold text-slate-700">เดือนนี้นัดประชุมกี่ครั้ง</p><div class="flex flex-wrap gap-2">${countButtons}</div></div>
      <div class="space-y-2"><p class="text-sm font-semibold text-slate-700">สัปดาห์ที่ประชุมและวัน (กดสัปดาห์เพื่อเลือกหรือเอาออก)</p>${weekRows}</div>
      <p class="text-sm text-slate-500">${escapeHtml(summary)}</p>
      ${adjusting ? '<p class="text-xs text-slate-400">สัปดาห์ที่มีผลเข้าประชุมหรืองานหลังประชุมแล้วเอาออกไม่ได้ และรายชื่อในสัปดาห์นั้นคงเดิม</p>' : '<p class="text-xs text-slate-400">ใส่ลิงก์ Google Meet ได้หลังสร้างตาราง</p>'}
      <div class="flex flex-wrap gap-2">${buttons}</div>
    </div>`;
}

// ---------- ข้อความแจ้งโค้ชในไลน์ ----------
// เปิดเองหลังสร้าง/ปรับตาราง หรือกดปุ่ม "ข้อความแจ้งไลน์" — text = ข้อความที่แก้เองแล้ว (null = สร้างจากตัวเลือก)
const newLineMessage = () => ({ open: false, notice: "", type: "month", week: null, team: "all", names: true, link: false, text: null });
let lineMessage = newLineMessage();

// นัดพร้อมรายชื่อโค้ชปัจจุบัน (ตัดคนที่ถูกลบ/ย้ายทีมไปแล้ว) — ไม่กรองตามรุ่นอายุที่ดูอยู่ เพราะข้อความแจ้งทั้งกลุ่ม
function messageMeetings() {
  return [...meetings.values()].map((m) => {
    const roster = new Map((coachesByTeam.get(m.team) || []).map((c) => [c.id, c.name]));
    const ids = (m.coachIds || []).filter((id) => roster.has(id));
    return { ...m, coachIds: ids, coachNames: ids.map((id) => roster.get(id)) };
  });
}

const messageTeams = () => {
  const present = scopedSlots().map((s) => s.team).filter((t) => [...meetings.values()].some((m) => m.team === t));
  return present.includes(lineMessage.team) ? [lineMessage.team] : present;
};

function lineMessageHtml() {
  const list = messageMeetings();
  const teams = messageTeams();
  const weeks = messageWeeks(list, teams);
  if (!weeks.includes(lineMessage.week)) lineMessage.week = weeks.includes(selectedWeek) ? selectedWeek : (weeks[0] ?? null);
  const text = lineMessage.text ?? meetingMessage({ type: lineMessage.type, month: viewMonth, week: lineMessage.week, meetings: list, teams, includeNames: lineMessage.names, includeLink: lineMessage.link });
  const unpicked = list.filter((m) => teams.includes(m.team) && isTalkMeeting(m) && !m.talk?.name && (lineMessage.type === "month" || m.week === lineMessage.week)).length;
  const unpickedNote = unpicked ? `<p class="talk-warning">${icon("alert-triangle")} ยังไม่ได้เลือกนักกีฬา ${unpicked} นัด — เลือกก่อน ข้อความจะใส่ชื่อนักกีฬาและโค้ชให้</p>` : "";
  const toggle = (on, action, value, label) => `<button type="button" class="btn btn-sm ${on ? "btn-primary" : "btn-secondary"}" data-action="${action}" data-value="${escapeHtml(String(value))}" aria-pressed="${on}">${escapeHtml(label)}</button>`;
  const withDocs = scopedSlots().map((s) => s.team).filter((t) => [...meetings.values()].some((m) => m.team === t));
  const schools =
    withDocs.length > 1
      ? `<div class="flex flex-wrap gap-2">${toggle(teams.length > 1, "msg-team", "all", "รวมทุกโรงเรียน")}${withDocs.map((t) => toggle(teams.length === 1 && teams[0] === t, "msg-team", t, t)).join("")}</div>`
      : "";
  const check = (key, label) => `<label class="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" data-msg="${key}"${lineMessage[key] ? " checked" : ""} /> ${label}</label>`;
  return `<div class="card card-pad space-y-3" data-line-message>
      ${lineMessage.notice ? `<p class="text-sm text-emerald-700 font-medium">${icon("check")} ${escapeHtml(lineMessage.notice)}</p>` : ""}
      <div class="flex items-center gap-2 flex-wrap">
        <p class="font-semibold text-slate-900">ข้อความแจ้งโค้ชในไลน์</p>
        <button type="button" class="btn btn-ghost btn-sm ml-auto" data-action="msg-close">ปิด</button>
      </div>
      <div class="flex flex-wrap gap-2">${toggle(lineMessage.type === "month", "msg-type", "month", "ตารางทั้งเดือน")}${toggle(lineMessage.type === "week", "msg-type", "week", "เตือนรายสัปดาห์")}</div>
      ${lineMessage.type === "week" ? `<div class="flex flex-wrap gap-2">${weeks.map((w) => toggle(w === lineMessage.week, "msg-week", w, `สัปดาห์ ${w}`)).join("")}</div>` : ""}
      ${schools}
      <div class="flex flex-wrap gap-4">${check("names", "ใส่รายชื่อโค้ช")}${check("link", "ใส่ลิงก์ Meet")}</div>
      ${unpickedNote}
      <textarea class="field-input" rows="16" data-msg-text aria-label="ข้อความแจ้งโค้ช">${escapeHtml(text)}</textarea>
      <div class="flex items-center gap-3 flex-wrap">
        <button type="button" class="btn btn-primary" data-action="msg-copy">คัดลอกข้อความ</button>
        <span class="text-sm text-slate-500" data-msg-status>แก้ข้อความได้ก่อนคัดลอก แล้วนำไปวางในไลน์</span>
      </div>
    </div>`;
}

async function copyLineMessage(el) {
  const card = el.closest("[data-line-message]");
  const box = card.querySelector("[data-msg-text]");
  const status = card.querySelector("[data-msg-status]");
  try {
    await navigator.clipboard.writeText(box.value);
    status.textContent = "คัดลอกแล้ว นำไปวางในไลน์ได้เลย";
  } catch (err) {
    console.error(err);
    box.select(); // เบราว์เซอร์ไม่ให้คัดลอกอัตโนมัติ — เลือกข้อความไว้ให้กดคัดลอกเอง
    status.textContent = "คัดลอกอัตโนมัติไม่ได้ ข้อความถูกเลือกไว้แล้ว กดคัดลอกเองได้เลย";
  }
}

// เปลี่ยนตัวเลือก = สร้างข้อความใหม่ (ทับที่แก้เองไว้)
function setLineMessage(changes) {
  Object.assign(lineMessage, changes, { text: null, notice: "" });
  render();
}

// ทีมที่มีโค้ชให้นัด (ทีมไม่มีโค้ชไม่ถือว่าขาดตาราง)
const teamsWithCoaches = () => MEETING_TEAM_SLOTS.map((s) => s.team).filter((t) => (coachesByTeam.get(t) || []).length > 0);

// คำเตือนในหน้ารวมเมื่อบางโรงเรียนยังไม่มีตาราง หรือจำนวนครั้งไม่ตรงกัน (เช่น เคยสร้างจากหน้าทีม)
function scheduleGapsHtml() {
  const { missing, mismatched } = scheduleGaps([...meetings.values()], teamsWithCoaches());
  if (missing.length === 0 && !mismatched) return "";
  const problems = [missing.length > 0 ? `${missing.join(", ")} ยังไม่มีตารางของเดือนนี้` : "", mismatched ? "สัปดาห์ประชุมของแต่ละโรงเรียนไม่ตรงกัน" : ""].filter(Boolean).join(" · ");
  return `<div class="card card-warning card-pad"><p class="text-sm text-amber-800">${icon("alert-triangle")} ${escapeHtml(problems)} — กด "ปรับจำนวนครั้ง" แล้วบันทึกเพื่อตั้งให้ตรงกันทั้ง 3 โรงเรียน</p></div>`;
}

const shortDate = (dateStr) => thaiMeetingDateLabel(dateStr).replace("ที่ ", " ").replace(/\s\d{4}$/, "");

function foldHtml(key, iconName, title, hint, body) {
  return `<details class="card meet-fold" data-fold="${key}"${openFolds.has(key) ? " open" : ""}>
      <summary>${icon(iconName)} <span class="meet-fold-title">${title}</span> <span class="meet-sub">${hint}</span></summary>
      <div class="meet-fold-body space-y-3">${body}</div>
    </details>`;
}

// ---------- คุยกับนักกีฬา ----------
async function loadTalkData(team) {
  if (talkData.has(team)) return;
  const store = talkData; // เปิดหน้าใหม่ = สร้าง Map ใหม่ ผลที่โหลดค้างอยู่จะไม่ปนเข้ามา
  store.set(team, { loading: true });
  try {
    const byTeam = (name) => getDocs(query(collection(db, name), where("team", "==", team)));
    const [playerSnap, evalSnap, roundSnap, meetingSnap] = await Promise.all([byTeam("players"), byTeam("playerEvaluations"), getDocs(collection(db, "mascRounds")), byTeam("coachMeetings")]);
    const list = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const today = todayBangkok();
    store.set(team, {
      players: list(playerSnap),
      evaluations: list(evalSnap),
      labels: groupRoundsByPeriod(list(roundSnap).filter((r) => r.startDate <= today), today).map((g) => g.label),
      meetings: list(meetingSnap)
    });
  } catch (err) {
    console.error(err);
    store.set(team, { error: err.message });
  }
  if (store === talkData) render();
}

// รุ่นที่เลือกได้ = รุ่นที่โค้ชในทีมดูแล (ตามตัวกรองรุ่นอายุที่ดูอยู่)
function talkOptionsOf(m) {
  const options = talkAgeOptions(coachesByTeam.get(m.team) || []);
  return scopeAgeGroup ? options.filter((o) => o.ageGroup === scopeAgeGroup) : options;
}

// ยังไม่ได้เลือกรุ่นเอง = รุ่นแรกที่มีนักกีฬาประเมินครบ
function talkSelectedAge(m, options, data) {
  const wanted = talkAge.get(m.id) ?? m.talk?.ageGroup;
  if (options.some((o) => o.ageGroup === wanted)) return wanted;
  const rated = options.find((o) => talkRanking({ players: data.players, evaluations: data.evaluations, labels: data.labels, ageGroup: o.ageGroup }).evaluated > 0);
  return (rated ?? options[0])?.ageGroup ?? "";
}

function talkBodyHtml(m) {
  const data = talkData.get(m.team);
  if (!data || data.loading) return '<p class="meet-sub">กำลังโหลดคะแนน...</p>';
  if (data.error) return `<p class="text-sm text-red-600">โหลดคะแนนไม่สำเร็จ: ${escapeHtml(data.error)} — ปิดแล้วเปิดหน้านัดประชุมใหม่</p>`;
  const options = talkOptionsOf(m);
  const selected = talkSelectedAge(m, options, data);
  // นัดของเดือนที่กำลังดูใช้ข้อมูลล่าสุดในหน้า เดือนอื่นใช้ชุดที่โหลดไว้
  const history = [...data.meetings.filter((x) => x.month !== viewMonth), ...teamMeetingsOf(m.team)];
  const picked = data.players.find((p) => p.id === m.talk?.playerId);
  const editing = talkRename?.meetingId === m.id;
  return talkPickerHtml({
    meetingId: m.id,
    talk: m.talk,
    expected: picked ? talkAssignment(coachesByTeam.get(m.team) || [], picked) : null,
    rename: picked ? { nickname: picked.nickname || "", editing, draft: editing ? talkRename.draft : undefined } : null,
    options,
    selected,
    ranking: talkRanking({ players: data.players, evaluations: data.evaluations, labels: data.labels, ageGroup: selected }),
    history: talkHistory(history, todayBangkok(), m.id)
  });
}

// การ์ดของสัปดาห์คุยกับนักกีฬา: แอดมินหลักเลือกนักกีฬาได้ · คนอื่นเห็นชื่อที่เลือกไว้กับผลเช็คชื่อ
function talkCardHtml(m, todayStr) {
  if (staffMode) {
    const line = m.talk?.playerId ? talkLineHtml(m.talk) : '<p class="meet-sub">ผู้ดูแลระบบยังไม่ได้เลือกนักกีฬา</p>';
    return `${line}${m.talk?.playerId ? attendanceTableHtml(m, todayStr) : ""}`;
  }
  if (!talkData.has(m.team)) queueMicrotask(() => loadTalkData(m.team));
  const attendance = m.talk?.playerId ? attendanceTableHtml(m, todayStr) : "";
  return `${attendance}<div class="space-y-3">${talkBodyHtml(m)}</div>`;
}

// ปุ่มเลือกประเภทนัดของสัปดาห์ (แอดมินหลัก) · คนอื่นเห็นป้ายเมื่อเป็นนัดคุยกับนักกีฬา
function kindSwitchHtml(m) {
  const talk = isTalkMeeting(m);
  if (staffMode) return talk ? '<div><span class="badge badge-info">คุยกับนักกีฬา</span></div>' : "";
  const button = (kind, label, on) => {
    const buttonClass = on ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm";
    return `<button type="button" class="${buttonClass}" data-action="kind-set" data-doc="${escapeHtml(m.id)}" data-kind="${kind}" aria-pressed="${on}">${label}</button>`;
  };
  return `<div class="flex items-center gap-2 flex-wrap"><span class="meet-sub">ประเภทนัด</span>${button("coach", "ประชุมโค้ช", !talk)}${button("talk", "คุยกับนักกีฬา", talk)}</div>`;
}

// ปุ่มเลือกสัปดาห์: วันที่ จำนวนโค้ช และสถานะการบันทึกผลรวมของโรงเรียนที่แสดงอยู่
function weekTilesHtml(weeks, todayStr) {
  const tiles = weeks.map((w) => {
    const date = dateOfWeek(w);
    const list = scopedSlots().map((s) => meetings.get(meetingKey(s.team, w))).filter(Boolean);
    const talks = list.filter(isTalkMeeting);
    const total = list.filter((m) => !isTalkMeeting(m)).reduce((n, m) => n + keptCoachIds(m).length, 0);
    const what = talks.length === 0 ? `โค้ช ${total} คน` : talks.length === list.length ? "คุยกับนักกีฬา" : `โค้ช ${total} คน · คุยนักกีฬา ${talks.length}`;
    const unpicked = talks.some((m) => !m.talk?.playerId);
    const pending = list.reduce((n, m) => n + (pendingAttendance({ ...m, coachIds: keptCoachIds(m) }, todayStr) ?? 0), 0);
    const state = unpicked
      ? ["badge badge-warning", "รอเลือกนักกีฬา"]
      : todayStr < date ? ["badge badge-neutral", "ยังไม่ถึงวัน"] : pending ? ["badge badge-warning", `รอบันทึก ${pending}`] : ["badge badge-success", "บันทึกครบ"];
    const tileClass = w === selectedWeek ? "meet-week is-on" : "meet-week";
    return `<button type="button" class="${tileClass}" data-action="select-week" data-week="${w}" aria-pressed="${w === selectedWeek}">
        <span class="meet-week-date">${escapeHtml(shortDate(date))}</span>
        <span class="meet-sub">สัปดาห์ ${w} · ${what}</span>
        <span class="${state[0]}">${state[1]}</span>
      </button>`;
  });
  return `<div class="meet-weeks">${tiles.join("")}</div>`;
}

// หัวการ์ดของโรงเรียน: หลายโรงเรียน = แท็บ (ตัวเลข = ยังรอบันทึก) · โรงเรียนเดียว = ชื่อกับเวลา
function schoolHeadHtml(slots, todayStr) {
  const timeOf = (team) => meetings.get(meetingKey(team, selectedWeek))?.startTime ?? "";
  if (slots.length === 1) {
    const m = meetings.get(meetingKey(slots[0].team, selectedWeek));
    return `<p class="meet-school">${escapeHtml(slots[0].team)}${m ? ` <span class="meet-sub">${escapeHtml(m.startTime)}–${escapeHtml(m.endTime)} น.</span>` : ""}</p>`;
  }
  const tabs = slots.map((s) => {
    const m = meetings.get(meetingKey(s.team, selectedWeek));
    const pending = m ? pendingAttendance({ ...m, coachIds: keptCoachIds(m) }, todayStr) : 0;
    const tabClass = s.team === activeTeam ? "meet-tab is-on" : "meet-tab";
    return `<button type="button" class="${tabClass}" data-action="school-tab" data-team="${escapeHtml(s.team)}" aria-pressed="${s.team === activeTeam}">${escapeHtml(s.team)} <span class="meet-sub">${escapeHtml(timeOf(s.team))}</span>${pending ? ` <span class="badge badge-warning">${pending}</span>` : ""}</button>`;
  });
  return `<div class="meet-tabs">${tabs.join("")}</div>`;
}

// ผลเข้าประชุมของโรงเรียนที่เลือก: ยอดสรุป + ตาราง โค้ช / ผลเข้าประชุม / งานหลังประชุม
function attendanceTableHtml(m, todayStr) {
  const keptIds = keptCoachIds(m);
  const sum = summarizeMeetingAttendance({ ...m, coachIds: keptIds });
  const progress = recapProgress(m, keptIds, recaps, todayStr);
  const upcoming = todayStr < m.date;
  const box = (label, value) => `<div><p class="meet-sub">${label}</p><p class="meet-sum-value">${value}</p></div>`;
  const talk = isTalkMeeting(m);
  const names = m.coachNames || [];
  const rows = (m.coachIds || [])
    .map((id, i) => {
      if (!keptIds.includes(id)) return "";
      const current = (m.attendance || {})[id] || "";
      // ปุ่มเลือกผล 3 ปุ่ม กดซ้ำเพื่อล้าง (เฉพาะแอดมินหลัก — ทีมสต๊าฟ/ผู้บริหารเห็นผลอย่างเดียว)
      const buttons = ["attended", "leave", "absent"]
        .map((status) => {
          const cls = status === current ? `is-${status}` : "";
          return `<button type="button" class="${cls}" data-action="attendance-set" data-doc="${escapeHtml(m.id)}" data-coach="${escapeHtml(id)}" data-status="${status}" aria-pressed="${status === current}">${MEETING_ATTENDANCE_LABELS[status]}</button>`;
        })
        .join("");
      const control = staffMode
        ? `<span class="badge badge-neutral">${current ? MEETING_ATTENDANCE_LABELS[current] : "ยังไม่บันทึกผลเข้าประชุม"}</span>`
        : `<span class="meet-seg">${buttons}</span>`;
      const recap = recaps.get(recapDocId(m.id, id)) || null;
      const recapCell = talk ? "" : `<span class="meet-recap">${recapStatusBadge(recapStatus(m, id, recap, todayStr))}${recap ? recapAnswerHtml(recap) : ""}</span>`;
      return `<div class="meet-row">
          <span class="meet-name">${escapeHtml(names[i] ?? id)}</span>
          <span>${control}</span>
          ${recapCell}
        </div>`;
    })
    .join("");
  const recapBox = talk ? "" : box("ส่งงานแล้ว", upcoming ? "-" : `${progress.sent}/${progress.need}`);
  const recapHead = talk ? "" : `<span>งานหลังประชุม (ส่งภายใน ${escapeHtml(shortDate(recapDeadline(m.month)))})</span>`;
  const coachHead = talk ? talkRoleLabel(m.talk) : "โค้ช";
  const hint = talk ? "กดซ้ำที่ปุ่มเดิมเพื่อล้างผล · นัดคุยกับนักกีฬาไม่มีงานหลังประชุม" : "กดซ้ำที่ปุ่มเดิมเพื่อล้างผล · ผู้ที่ลา/ขาดไม่ต้องส่งงาน";
  return `<div class="meet-sum">
      ${box("เข้าร่วม", sum.attended)}${box("ลา", sum.leave)}${box("ขาด", sum.absent)}${recapBox}
    </div>
    <div>
      <div class="meet-row meet-row-head"><span>${coachHead}</span><span>ผลเข้าประชุม</span>${recapHead}</div>
      ${rows || '<p class="meet-sub">ไม่มีโค้ชในกลุ่มนี้</p>'}
    </div>
    ${staffMode ? "" : `<p class="meet-sub">${hint}</p>`}`;
}

function render() {
  setStatus("");
  actionsEl.innerHTML = "";
  if (meetings.size === 0) {
    if (staffMode) {
      bodyEl.innerHTML = `<div class="card card-pad text-center"><p class="text-sm text-slate-500">ยังไม่มีตารางประชุมของ${escapeHtml(thaiMonthLabel(viewMonth))} — ผู้ดูแลระบบหลักเป็นผู้สร้างตาราง</p></div>`;
      return;
    }
    adjusting = false;
    pickedWeeks = pickedWeeks ?? [...ALL_MEETING_WEEKS];
    bodyEl.innerHTML = pickerHtml();
    return;
  }
  if (adjusting && !staffMode) {
    pickedWeeks = pickedWeeks ?? scheduledWeeks();
    bodyEl.innerHTML = pickerHtml();
    return;
  }

  pickedDays = {};
  const weeks = scheduledWeeks();
  const todayStr = todayBangkok();
  if (!weekChosen || !weeks.includes(selectedWeek)) {
    selectedWeek = defaultMeetingWeek(weeks.map((w) => ({ week: w, date: dateOfWeek(w) })), todayStr);
    weekChosen = true;
    activeTeam = null;
  }

  if (!readOnly) {
    actionsEl.innerHTML = `${lineMessage.open ? "" : `<button type="button" class="btn btn-secondary btn-sm" data-action="msg-open">${icon("mail")} ข้อความแจ้งไลน์</button>`}
      ${staffMode ? "" : '<button type="button" class="btn btn-secondary btn-sm" data-action="adjust">ปรับจำนวนครั้ง</button>'}`;
  }

  const slots = scopedSlots();
  if (!slots.some((s) => s.team === activeTeam)) {
    const waiting = slots.find((s) => {
      const m = meetings.get(meetingKey(s.team, selectedWeek));
      return m && pendingAttendance({ ...m, coachIds: keptCoachIds(m) }, todayStr) > 0;
    });
    activeTeam = (waiting ?? slots.find((s) => meetings.has(meetingKey(s.team, selectedWeek))) ?? slots[0])?.team ?? null;
  }

  let html = `${lineMessage.open && !readOnly ? lineMessageHtml() : ""}
    ${staffMode || scopeTeam ? "" : scheduleGapsHtml()}
    ${weekTilesHtml(weeks, todayStr)}`;

  const m = meetings.get(meetingKey(activeTeam, selectedWeek));
  if (!m) {
    html += `<div class="card card-pad space-y-3">${schoolHeadHtml(slots, todayStr)}<p class="meet-sub">ไม่มีนัดในสัปดาห์นี้</p></div>`;
  } else {
    const sec = activeSection.get(m.id) || "all";
    const tabs = MEETING_SECTIONS.map((s) => {
      const filled = sectionHasPlan((m.sections || {})[s.key]) || String((comments.get(m.id) || {})[s.key] || "").trim() !== "";
      const chipClass = s.key === sec ? "badge badge-info cursor-pointer" : "badge badge-neutral cursor-pointer";
      return `<button type="button" class="${chipClass}" data-action="sec-tab" data-doc="${escapeHtml(m.id)}" data-sec="${s.key}">${s.label}${filled ? " ●" : ""}</button>`;
    }).join(" ");
    const planned = MEETING_SECTIONS.filter((s) => sectionHasPlan((m.sections || {})[s.key])).length;
    const agenda = foldHtml(
      "agenda",
      "clipboard-list",
      readOnly ? "วาระและเอกสารประกอบการประชุม" : "วาระและความคิดเห็น",
      planned ? `มีวาระ ${planned} ส่วน` : "ยังไม่มีวาระ",
      `<div class="flex flex-wrap gap-2">${tabs}</div>${readOnly ? sectionReadHtml(m, sec) : sectionFormHtml(m, sec)}`
    );

    const safeLink = safeHttpUrl(m.meetLink);
    const talk = isTalkMeeting(m);
    const link = foldHtml(
      "link",
      "link",
      "ลิงก์ Google Meet",
      m.meetLink ? "ใส่แล้ว" : "ยังไม่ได้ใส่",
      staffMode
        ? `<p class="text-sm text-slate-600">${safeLink ? `<a href="${safeLink}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.meetLink)}</a>` : "ผู้ดูแลระบบหลักยังไม่ได้ใส่ลิงก์ Google Meet"}</p>`
        : `<div class="flex items-center gap-2 flex-wrap">
            <input type="text" class="field-input flex-1" data-link-input placeholder="https://meet.google.com/abc-defg-hij" value="${escapeHtml(m.meetLink || "")}" />
            <button type="button" class="btn btn-secondary btn-sm" data-action="save-link" data-doc="${escapeHtml(m.id)}">บันทึกลิงก์</button>
          </div>`
    );

    let manage = "";
    if (!staffMode) {
      const names = m.coachNames || [];
      const moveOptions = (m.coachIds || []).map((id, i) => `<option value="${escapeHtml(id)}">${escapeHtml(names[i] ?? id)}</option>`).join("");
      const weekOptions = Array.from({ length: MEETING_WEEKS_PER_MONTH }, (_, i) => i + 1)
        .filter((w) => w !== selectedWeek && meetings.has(meetingKey(activeTeam, w)) && !isTalkMeeting(meetings.get(meetingKey(activeTeam, w))))
        .map((w) => `<option value="${w}">สัปดาห์ ${w}</option>`)
        .join("");
      const day = weekdayOfWeek(selectedWeek);
      const dayButtons = ["wed", "thu"]
        .map((d) => {
          const cls = d === day ? "btn btn-primary btn-sm" : "btn btn-secondary btn-sm";
          return `<button type="button" class="${cls}" data-action="weekday" data-week="${selectedWeek}" data-day="${d}" aria-pressed="${d === day}">${MEETING_WEEKDAY_LABELS[d]}</button>`;
        })
        .join("");
      manage = foldHtml(
        "manage",
        "users",
        "จัดการสัปดาห์นี้",
        "เปลี่ยนวัน ย้ายโค้ช แบ่งกลุ่มใหม่",
        `<div class="flex items-center gap-2 flex-wrap"><span class="meet-sub">วันประชุม (เปลี่ยนพร้อมกันทั้ง ${MEETING_TEAM_SLOTS.length} โรงเรียน)</span>${dayButtons}</div>
          ${!talk && moveOptions && weekOptions
            ? `<div class="flex items-center gap-2 flex-wrap">
                <span class="meet-sub">ย้ายโค้ช ${escapeHtml(activeTeam)}</span>
                <select class="field-input" style="width:auto" data-move-coach>${moveOptions}</select>
                <span class="meet-sub">ไป</span>
                <select class="field-input" style="width:auto" data-move-week>${weekOptions}</select>
                <button type="button" class="btn btn-secondary btn-sm" data-action="move" data-doc="${escapeHtml(m.id)}">ย้าย</button>
              </div>`
            : ""}
          <div><button type="button" class="btn btn-secondary btn-sm" data-action="regroup">${icon("refresh")} แบ่งกลุ่มใหม่อัตโนมัติ (ทั้งเดือน)</button></div>`
      );
    }

    html += `<div class="space-y-3" data-slot-doc="${escapeHtml(m.id)}">
        <div class="card card-pad space-y-3">${schoolHeadHtml(slots, todayStr)}${kindSwitchHtml(m)}${talk ? talkCardHtml(m, todayStr) : attendanceTableHtml(m, todayStr)}</div>
        ${agenda}
        ${link}
        ${manage}
      </div>`;
  }

  const missing = staffMode ? [] : unassignedCoaches();
  if (missing.length > 0) {
    html += `<div class="card card-warning card-pad space-y-2 mt-4">
      <p class="text-sm font-semibold text-amber-800">${icon("alert-triangle")} โค้ชที่ยังไม่อยู่ในนัดเดือนนี้</p>
      ${missing
        .map(
          (c) => `<div class="flex items-center gap-2 flex-wrap">
        <span class="text-sm text-amber-800">${escapeHtml(c.name)} (${escapeHtml(c.team)})</span>
        <button type="button" class="btn btn-secondary btn-sm" data-action="add-coach" data-team="${escapeHtml(c.team)}" data-coach="${escapeHtml(c.id)}">จัดเข้ากลุ่มที่คนน้อยที่สุด</button>
      </div>`
        )
        .join("")}
    </div>`;
  }
  bodyEl.innerHTML = html;
}

async function withStatus(label, fn) {
  setStatus(label);
  try {
    await fn();
    await reload();
  } catch (err) {
    console.error(err);
    setStatus("ไม่สำเร็จ: " + err.message, true);
  }
}

// สร้างตารางครั้งแรก = เขียนเอกสารใหม่ทั้งหมด / แบ่งกลุ่มใหม่ = แก้เฉพาะรายชื่อกับผลเข้าประชุมของนัดเดิม (คงวัน ลิงก์ วาระ ไฟล์ และสรุปไว้)
// ปรับจำนวนครั้ง (keepRecords) = นัดที่มีผลเข้าประชุม/งานส่งแล้วคงรายชื่อและผลไว้ นัดของสัปดาห์ที่ไม่ได้เลือกถูกลบ
async function writeSchedule(weeks, { keepRecords = false } = {}) {
  const sent = recapMeetingIds();
  const batch = writeBatch(db);
  for (const slot of MEETING_TEAM_SLOTS) {
    const coaches = coachesByTeam.get(slot.team) || [];
    if (coaches.length === 0) continue;
    const weekdays = [];
    const existingLinks = {};
    const locked = new Map();
    const talkWeeks = talkWeeksOf(slot.team);
    const coachWeeks = weeks.filter((w) => !talkWeeks.has(w));
    for (let w = 1; w <= MEETING_WEEKS_PER_MONTH; w++) {
      weekdays.push(pickedDay(w));
      const m = meetings.get(meetingKey(slot.team, w));
      if (m?.meetLink) existingLinks[w] = m.meetLink;
      if (keepRecords && m && !talkWeeks.has(w) && meetingHasRecords(m, sent)) locked.set(w, m.coachIds || []);
      // นัดคุยกับนักกีฬาเปลี่ยนแค่วันที่ (เมื่อกดเลือกวันของสัปดาห์นั้นเอง)
      if (m && talkWeeks.has(w) && weeks.includes(w) && pickedDays[w]) {
        const date = meetingDate(viewMonth, w, pickedDays[w]);
        if (date !== m.date) batch.update(doc(db, "coachMeetings", m.id), { date, updatedAt: serverTimestamp() });
      }
    }
    for (const d of buildTeamMeetingDocs({ month: viewMonth, team: slot.team, coaches, weeks: coachWeeks, weekdays, existingLinks, locked })) {
      const ref = doc(db, "coachMeetings", d.id);
      const old = findMeetingById(d.id);
      // นัดเดิมเปลี่ยนวันที่เฉพาะเมื่อกดเลือกพุธ/พฤหัสบดีของสัปดาห์นั้นเองในตัวเลือก
      const newDate = pickedDays[d.data.week] && old && old.date !== d.data.date ? { date: d.data.date } : {};
      if (!old) {
        batch.set(ref, { ...d.data, updatedAt: serverTimestamp() });
      } else if (locked.has(d.data.week)) {
        // นัดที่ล็อก: เติมเฉพาะโค้ชที่เพิ่มเข้ามา (ถ้ามี) ต่อท้ายรายชื่อเดิม ไม่แตะผลเข้าประชุม
        const added = d.data.coachIds.map((id, i) => ({ id, name: d.data.coachNames[i] })).filter((c) => !(old.coachIds || []).includes(c.id));
        if (added.length === 0 && !newDate.date) continue;
        batch.update(ref, {
          ...newDate,
          ...(added.length > 0
            ? { coachIds: [...(old.coachIds || []), ...added.map((c) => c.id)], coachNames: [...(old.coachNames || []), ...added.map((c) => c.name ?? "-")] }
            : {}),
          updatedAt: serverTimestamp()
        });
      } else {
        batch.update(ref, { ...newDate, coachIds: d.data.coachIds, coachNames: d.data.coachNames, attendance: {}, updatedAt: serverTimestamp() });
      }
    }
  }
  for (const m of meetings.values()) {
    if (weeks.includes(m.week)) continue;
    if (meetingHasRecords(m, sent)) throw new Error(`สัปดาห์ ${m.week} มีผลเข้าประชุมหรืองานส่งแล้ว เอาออกไม่ได้`);
    batch.delete(doc(db, "coachMeetings", m.id));
    if (comments.has(m.id)) batch.delete(doc(db, "coachMeetingComments", m.id));
  }
  await batch.commit();
}

async function uploadSectionFile(m, sec, file) {
  const existing = ((m.sections || {})[sec] || {}).files || [];
  const problem = validateMeetingFile(file, existing.length);
  if (problem) {
    setStatus(problem, true);
    return;
  }
  await withStatus("กำลังอัปโหลดไฟล์...", async () => {
    const filePath = meetingFilePath(m.id, sec, file.name, Date.now());
    const fileRef = storageRef(storage, filePath);
    await uploadBytes(fileRef, file);
    const url = await getDownloadURL(fileRef);
    await updateDoc(doc(db, "coachMeetings", m.id), {
      [`sections.${sec}.files`]: [...existing, { name: file.name, url, path: filePath }],
      updatedAt: serverTimestamp()
    });
  });
}

const actions = {
  "select-week": (el) => {
    selectedWeek = Number(el.dataset.week);
    weekChosen = true;
    activeTeam = null;
    render();
  },
  "school-tab": (el) => {
    activeTeam = el.dataset.team;
    render();
  },
  weekday: (el) =>
    withStatus("กำลังบันทึกวันประชุม...", async () => {
      const week = Number(el.dataset.week);
      selectedWeek = week;
      const date = meetingDate(viewMonth, week, el.dataset.day);
      const batch = writeBatch(db);
      for (const slot of MEETING_TEAM_SLOTS) {
        const m = meetings.get(meetingKey(slot.team, week));
        if (m) batch.update(doc(db, "coachMeetings", m.id), { date, updatedAt: serverTimestamp() });
      }
      await batch.commit();
    }),
  "pick-count": (el) => {
    const count = Number(el.dataset.count);
    pickedWeeks = weeksForCount(count, adjusting ? lockedWeeks() : []);
    render();
    if (pickedWeeks.length > count) setStatus("สัปดาห์ที่มีผลเข้าประชุมหรืองานส่งแล้วเอาออกไม่ได้", true);
  },
  "pick-week": (el) => {
    const week = Number(el.dataset.week);
    if (pickedWeeks.includes(week) && adjusting && lockedWeeks().includes(week)) {
      setStatus(`สัปดาห์ ${week} มีผลเข้าประชุมหรืองานส่งแล้ว เอาออกไม่ได้`, true);
      return;
    }
    pickedWeeks = pickedWeeks.includes(week) ? pickedWeeks.filter((w) => w !== week) : normalizeWeeks([...pickedWeeks, week]);
    render();
  },
  "pick-day": (el) => {
    const week = Number(el.dataset.week);
    pickedDays = { ...pickedDays, [week]: el.dataset.day };
    if (!pickedWeeks.includes(week)) pickedWeeks = normalizeWeeks([...pickedWeeks, week]);
    render();
  },
  generate: () => {
    if (!pickedWeeks?.length) return;
    const weeks = [...pickedWeeks];
    return withStatus("กำลังสร้างตารางประชุม...", async () => {
      await writeSchedule(weeks);
      pickedWeeks = null;
      lineMessage = { ...newLineMessage(), open: true, notice: "สร้างตารางประชุมแล้ว คัดลอกข้อความด้านล่างไปแจ้งโค้ชได้เลย" };
    });
  },
  "msg-open": () => {
    lineMessage = { ...newLineMessage(), open: true };
    render();
  },
  "msg-close": () => {
    lineMessage = newLineMessage();
    render();
  },
  "msg-type": (el) => setLineMessage({ type: el.dataset.value }),
  "msg-week": (el) => setLineMessage({ week: Number(el.dataset.value) }),
  "msg-team": (el) => setLineMessage({ team: el.dataset.value }),
  "msg-copy": (el) => copyLineMessage(el),
  adjust: () => {
    adjusting = true;
    pickedDays = {};
    pickedWeeks = scheduledWeeks();
    render();
  },
  "cancel-adjust": () => {
    adjusting = false;
    pickedWeeks = null;
    render();
  },
  "apply-weeks": () => {
    if (!pickedWeeks?.length) return;
    const weeks = [...pickedWeeks];
    const removed = scheduledWeeks().filter((w) => !weeks.includes(w));
    const removedNote = removed.length ? `\n\nสัปดาห์ ${removed.join(", ")} จะถูกลบ รวมลิงก์ Meet วาระ ไฟล์ ความคิดเห็น และนักกีฬาที่นัดคุยไว้ของสัปดาห์นั้น` : "";
    if (!confirm(`ปรับเป็นประชุม ${weeks.length} ครั้ง? ระบบจะแบ่งกลุ่มโค้ชใหม่ (สัปดาห์ที่มีผลเข้าประชุมหรืองานส่งแล้วคงรายชื่อเดิม)${removedNote}`)) return;
    return withStatus("กำลังปรับตารางประชุม...", async () => {
      await writeSchedule(weeks, { keepRecords: true });
      adjusting = false;
      pickedWeeks = null;
      lineMessage = { ...newLineMessage(), open: true, notice: "ปรับตารางประชุมแล้ว คัดลอกข้อความด้านล่างไปแจ้งโค้ชได้เลย" };
    });
  },
  regroup: () => {
    if (!confirm("แบ่งกลุ่มโค้ชใหม่ทั้งหมด? การย้ายโค้ชและผลเข้าประชุมที่บันทึกไว้ของเดือนนี้จะถูกล้าง (วัน ลิงก์ Meet วาระ ไฟล์ สรุป และสัปดาห์คุยกับนักกีฬาคงเดิม)")) return;
    const weeks = scheduledWeeks();
    return withStatus("กำลังแบ่งกลุ่มใหม่...", () => writeSchedule(weeks));
  },
  // เช็คชื่อ: เปลี่ยนสีปุ่มทันทีแล้วค่อยบันทึก — บันทึกไม่ได้ให้คืนค่าเดิมและแจ้งเตือน (ข้อความสถานะอยู่บนสุด อาจเลื่อนพ้นจอแล้ว)
  "attendance-set": (el) => {
    const m = findMeetingById(el.dataset.doc);
    if (!m) return;
    const { coach, status } = el.dataset;
    const before = m.attendance || {};
    const clear = before[coach] === status;
    const after = { ...before };
    if (clear) delete after[coach];
    else after[coach] = status;
    m.attendance = after;
    render();
    return withStatus("กำลังบันทึกผลเข้าประชุม...", async () => {
      try {
        await updateDoc(doc(db, "coachMeetings", m.id), { [`attendance.${coach}`]: clear ? deleteField() : status, updatedAt: serverTimestamp() });
      } catch (err) {
        m.attendance = before;
        render();
        window.alert("บันทึกผลเข้าประชุมไม่สำเร็จ: " + err.message);
        throw err;
      }
    });
  },
  "save-link": (el) => {
    const card = el.closest("[data-slot-doc]");
    const link = card.querySelector("[data-link-input]").value.trim();
    if (!isValidMeetingLink(link)) {
      setStatus("ลิงก์ต้องขึ้นต้นด้วย https:// (เช่น ลิงก์ Google Meet)", true);
      return;
    }
    return withStatus("กำลังบันทึกลิงก์...", () =>
      updateDoc(doc(db, "coachMeetings", el.dataset.doc), { meetLink: link, updatedAt: serverTimestamp() })
    );
  },
  move: (el) => {
    const card = el.closest("[data-slot-doc]");
    const coachId = card.querySelector("[data-move-coach]").value;
    const toWeek = Number(card.querySelector("[data-move-week]").value);
    const from = findMeetingById(el.dataset.doc);
    const to = from && meetings.get(meetingKey(from.team, toWeek));
    if (!from || !to || !coachId) return;
    // เขียนรายการ id/ชื่อทั้งชุดใหม่แทน arrayRemove/arrayUnion เพราะชื่อโค้ชซ้ำกันได้ (arrayUnion จะตัดชื่อซ้ำทิ้ง ทำให้จำนวนชื่อไม่ตรงกับจำนวน id)
    const fromIds = from.coachIds || [];
    const idx = fromIds.indexOf(coachId);
    const name = (from.coachNames || [])[idx] ?? "-";
    return withStatus("กำลังย้ายโค้ช...", async () => {
      const batch = writeBatch(db);
      batch.update(doc(db, "coachMeetings", from.id), {
        coachIds: fromIds.filter((id) => id !== coachId),
        coachNames: (from.coachNames || []).filter((_, i) => i !== idx),
        [`attendance.${coachId}`]: deleteField(),
        updatedAt: serverTimestamp()
      });
      batch.update(doc(db, "coachMeetings", to.id), {
        coachIds: [...(to.coachIds || []), coachId],
        coachNames: [...(to.coachNames || []), name],
        updatedAt: serverTimestamp()
      });
      await batch.commit();
    });
  },
  "add-coach": (el) => {
    const team = el.dataset.team;
    const coach = (coachesByTeam.get(team) || []).find((c) => c.id === el.dataset.coach);
    let target = null;
    for (let w = 1; w <= MEETING_WEEKS_PER_MONTH; w++) {
      const m = meetings.get(meetingKey(team, w));
      if (m && !isTalkMeeting(m) && (!target || (m.coachIds || []).length < (target.coachIds || []).length)) target = m;
    }
    if (!coach || !target) return;
    return withStatus("กำลังจัดโค้ชเข้านัด...", () =>
      updateDoc(doc(db, "coachMeetings", target.id), {
        coachIds: [...(target.coachIds || []), coach.id],
        coachNames: [...(target.coachNames || []), coach.name],
        updatedAt: serverTimestamp()
      })
    );
  },
  "talk-pick": (el) => {
    const m = findMeetingById(el.dataset.doc);
    const data = m && talkData.get(m.team);
    const player = data?.players?.find((p) => p.id === el.dataset.player);
    if (!player) return;
    if (!talkOptionsOf(m).some((o) => o.ageGroup === player.ageGroup)) return;
    const who = talkAssignment(coachesByTeam.get(m.team) || [], player);
    const talk = { playerId: player.id, name: talkPlayerName(player), ageGroup: player.ageGroup, ...who };
    const names = new Map((coachesByTeam.get(m.team) || []).map((c) => [c.id, c.name]));
    // เฮดโค้ช/โค้ชประตูของนักกีฬา = ผู้เข้าร่วมของนัด (โค้ชเปลี่ยนแล้วผลเช็คชื่อเดิมใช้ไม่ได้)
    const sameCoaches = String(m.coachIds || []) === String(who.coachIds);
    if (!sameCoaches && Object.keys(m.attendance || {}).length > 0 && !confirm("โค้ชของนัดนี้จะเปลี่ยน ผลเช็คชื่อเดิมจะถูกล้าง")) return;
    talkRename = null;
    return withStatus("กำลังบันทึกนักกีฬาที่จะคุย...", () =>
      updateDoc(doc(db, "coachMeetings", m.id), {
        talk,
        coachIds: who.coachIds,
        coachNames: who.coachIds.map((id) => names.get(id) ?? "-"),
        ...(sameCoaches ? {} : { attendance: {} }),
        updatedAt: serverTimestamp()
      })
    );
  },
  "talk-rename": (el) => {
    talkRename = { meetingId: el.dataset.doc };
    render();
    bodyEl.querySelector("[data-talk-nick]")?.focus();
  },
  "talk-rename-cancel": () => {
    talkRename = null;
    render();
  },
  "talk-rename-save": (el) => {
    const m = findMeetingById(el.dataset.doc);
    const player = talkData.get(m?.team)?.players?.find((p) => p.id === m.talk?.playerId);
    const nickname = bodyEl.querySelector("[data-talk-nick]")?.value.trim();
    if (!player) return;
    if (!nickname) return window.alert("กรอกชื่อเล่นก่อนบันทึก");
    const name = talkPlayerName({ ...player, nickname });
    return withStatus("กำลังบันทึกชื่อนักกีฬา...", async () => {
      // ชื่อที่คัดลอกไว้ในนัดคุยของคนนี้ (ทุกเดือน) เปลี่ยนตามด้วย
      const snap = await getDocs(query(collection(db, "coachMeetings"), where("team", "==", m.team)));
      const batch = writeBatch(db);
      batch.update(doc(db, "players", player.id), { nickname });
      snap.docs.filter((d) => d.data().talk?.playerId === player.id).forEach((d) => batch.update(d.ref, { "talk.name": name, updatedAt: serverTimestamp() }));
      await batch.commit();
      player.nickname = nickname;
      talkRename = null;
    });
  },
  "talk-clear": (el) => {
    const m = findMeetingById(el.dataset.doc);
    if (!m) return;
    if (Object.keys(m.attendance || {}).length > 0 && !confirm("ยกเลิกนักกีฬาของนัดนี้? ผลเช็คชื่อจะถูกล้างด้วย")) return;
    return withStatus("กำลังยกเลิกการเลือก...", () =>
      updateDoc(doc(db, "coachMeetings", m.id), { talk: deleteField(), coachIds: [], coachNames: [], attendance: {}, updatedAt: serverTimestamp() })
    );
  },
  "kind-set": (el) => {
    const m = findMeetingById(el.dataset.doc);
    const toTalk = el.dataset.kind === "talk";
    if (!m || isTalkMeeting(m) === toTalk) return;
    const args = { meeting: m, teamMeetings: teamMeetingsOf(m.team), roster: coachesByTeam.get(m.team) || [], sentMeetingIds: recapMeetingIds(), sentRecapIds: new Set(recaps.keys()), todayStr: todayBangkok() };
    const plan = toTalk ? planToTalk(args) : planToCoach(args);
    if (plan.error) {
      window.alert(plan.error);
      return;
    }
    const when = `${shortDate(m.date)} (${m.team})`;
    const list = plan.moves.map((x) => (toTalk ? `• ${x.name} → สัปดาห์ ${x.toWeek}` : `• ${x.name}${x.fromWeek ? ` (จากสัปดาห์ ${x.fromWeek})` : ""}`)).join("\n");
    const dropped = (plan.dropped || []).map((x) => `• ${x.name}`).join("\n");
    const question = toTalk
      ? `เปลี่ยน ${when} เป็นนัดคุยกับนักกีฬา?${list ? `\n\nโค้ชของสัปดาห์นี้จะย้ายไป:\n${list}` : ""}${dropped ? `\n\nไม่มีสัปดาห์ประชุมโค้ชให้ย้ายไป โค้ชเหล่านี้จะไม่มีประชุมเดือนนี้:\n${dropped}` : ""}`
      : `เปลี่ยน ${when} กลับเป็นประชุมโค้ช? นักกีฬาที่เลือกไว้จะถูกยกเลิก${list ? `\n\nโค้ชที่จะย้ายมาสัปดาห์นี้:\n${list}` : ""}`;
    if (!confirm(question)) return;
    return withStatus("กำลังเปลี่ยนประเภทนัด...", async () => {
      const batch = writeBatch(db);
      const own = toTalk ? [] : plan.moves;
      batch.update(doc(db, "coachMeetings", m.id), {
        kind: toTalk ? "talk" : deleteField(),
        talk: deleteField(),
        coachIds: own.map((x) => x.id),
        coachNames: own.map((x) => x.name),
        attendance: {},
        updatedAt: serverTimestamp()
      });
      // เขียนรายชื่อของนัดอื่นใหม่ทั้งชุด (ชื่อโค้ชซ้ำกันได้ จึงไม่ใช้ arrayUnion/arrayRemove)
      for (const other of teamMeetingsOf(m.team)) {
        const moved = plan.moves.filter((x) => (toTalk ? x.toId : x.fromId) === other.id);
        if (moved.length === 0) continue;
        const ids = other.coachIds || [];
        const movedIds = new Set(moved.map((x) => x.id));
        const keep = ids.map((id, i) => ({ id, name: (other.coachNames || [])[i] ?? "-" }));
        const next = toTalk ? [...keep, ...moved] : keep.filter((c) => !movedIds.has(c.id));
        batch.update(doc(db, "coachMeetings", other.id), { coachIds: next.map((c) => c.id), coachNames: next.map((c) => c.name), updatedAt: serverTimestamp() });
      }
      await batch.commit();
    });
  },
  "sec-tab": (el) => {
    activeSection.set(el.dataset.doc, el.dataset.sec);
    render();
  },
  "pick-file": (el) => el.parentElement.querySelector("[data-file-input]").click(),
  "remove-file": (el) => {
    const m = findMeetingById(el.dataset.doc);
    const sec = el.dataset.sec;
    const files = (((m || {}).sections || {})[sec] || {}).files || [];
    const target = files[Number(el.dataset.index)];
    if (!m || !target || !confirm(`ลบไฟล์ "${target.name}"?`)) return;
    return withStatus("กำลังลบไฟล์...", async () => {
      await updateDoc(doc(db, "coachMeetings", m.id), {
        [`sections.${sec}.files`]: files.filter((_, i) => i !== Number(el.dataset.index)),
        updatedAt: serverTimestamp()
      });
      try {
        await deleteObject(storageRef(storage, target.path));
      } catch (err) {
        console.warn("ลบไฟล์ใน Storage ไม่สำเร็จ (ไม่บล็อกการทำงานหลัก):", err);
      }
    });
  },
  // วาระ (ก่อนประชุม) เขียนลงเอกสารนัด / ความคิดเห็น (หลังประชุม) เขียนแยกที่ coachMeetingComments ที่โค้ชอ่านไม่ได้ — บันทึกพร้อมกันในชุดเดียว
  "save-section": (el) => {
    const sec = el.dataset.sec;
    const docId = el.dataset.doc;
    const m = findMeetingById(docId);
    if (!m) return;
    const form = el.closest("[data-section-form]");
    const plan = form.querySelector('textarea[data-field="plan"]').value.trim();
    const comment = form.querySelector('textarea[data-field="comment"]').value.trim();
    return withStatus("กำลังบันทึก...", async () => {
      const batch = writeBatch(db);
      batch.update(doc(db, "coachMeetings", docId), { [`sections.${sec}.plan`]: plan, updatedAt: serverTimestamp() });
      batch.set(
        doc(db, "coachMeetingComments", docId),
        {
          meetingId: docId,
          team: m.team,
          month: m.month,
          comments: { [sec]: comment },
          updatedAt: serverTimestamp(),
          updatedBy: auth.currentUser?.uid || ""
        },
        { merge: true }
      );
      await batch.commit();
      drafts.delete(`${docId}|${sec}`);
    });
  }
};

// ทีมสต๊าฟแก้ได้เฉพาะวาระ/ไฟล์/ความคิดเห็น (กฎ Firestore บังคับอีกชั้น) — action อื่นของแอดมินหลักถูกปิดไว้ที่นี่ด้วย
const STAFF_ALLOWED_ACTIONS = new Set(["school-tab", "select-week", "sec-tab", "pick-file", "remove-file", "save-section", "msg-open", "msg-close", "msg-type", "msg-week", "msg-team", "msg-copy"]);
const READONLY_ALLOWED_ACTIONS = new Set(["school-tab", "select-week", "sec-tab"]);

function onAction(e) {
  const el = e.target.closest("[data-action]");
  if (!el) return;
  if (readOnly && !READONLY_ALLOWED_ACTIONS.has(el.dataset.action)) return;
  if (staffMode && !STAFF_ALLOWED_ACTIONS.has(el.dataset.action)) return;
  actions[el.dataset.action]?.(el);
}
bodyEl.addEventListener("click", onAction);
actionsEl.addEventListener("click", onAction);
// จำว่าส่วนไหนกางอยู่ (toggle ไม่ bubble จึงรับแบบ capture)
bodyEl.addEventListener("toggle", (e) => {
  const key = e.target.dataset?.fold;
  if (key) openFolds[e.target.open ? "add" : "delete"](key);
}, true);

// เก็บข้อความที่กำลังพิมพ์ไว้ทุกครั้ง เพื่อไม่ให้หายเมื่อสลับแท็บสาย/บันทึกอย่างอื่นแล้วหน้าโหลดใหม่
bodyEl.addEventListener("input", (e) => {
  const message = e.target.closest("textarea[data-msg-text]");
  if (message) {
    lineMessage.text = message.value; // แก้เองแล้ว — คงไว้แม้หน้าวาดใหม่ จนกว่าจะเปลี่ยนตัวเลือก
    return;
  }
  const ta = e.target.closest("textarea[data-field]");
  if (!ta || !bodyEl.contains(ta)) return;
  const key = `${ta.dataset.doc}|${ta.dataset.sec}`;
  drafts.set(key, { ...(drafts.get(key) || {}), [ta.dataset.field]: ta.value });
});

bodyEl.addEventListener("input", (e) => {
  if (talkRename && e.target.matches("input[data-talk-nick]")) talkRename.draft = e.target.value;
});

bodyEl.addEventListener("change", (e) => {
  const age = e.target.closest("select[data-talk-age]");
  if (age) {
    talkAge.set(age.dataset.doc, age.value);
    render();
    return;
  }
  const option = e.target.closest("input[data-msg]");
  if (option) {
    setLineMessage({ [option.dataset.msg]: option.checked });
    return;
  }
  const input = e.target.closest("input[data-file-input]");
  if (!input) return;
  const file = input.files[0];
  input.value = "";
  const m = findMeetingById(input.dataset.doc);
  if (file && m) uploadSectionFile(m, input.dataset.sec, file);
});

function changeMonth(delta) {
  viewMonth = addMonthsToMonth(viewMonth, delta);
  selectedWeek = 1;
  weekChosen = false;
  activeTeam = null;
  pickedWeeks = null;
  pickedDays = {};
  adjusting = false;
  lineMessage = newLineMessage();
  reload();
}
prevBtn.addEventListener("click", () => changeMonth(-1));
nextBtn.addEventListener("click", () => changeMonth(1));

// opts.staffMode = true เมื่อเปิดโดยทีมหลังบ้าน (สิทธิ์ meetings) — ซ่อนเครื่องมือที่เป็นของแอดมินหลัก
export function openAdminMeetings(opts = {}) {
  readOnly = opts.readOnly === true;
  staffMode = opts.staffMode === true || readOnly;
  scopeTeam = opts.team || null;
  scopeAgeGroup = opts.ageGroup || "";
  weekChosen = false;
  activeTeam = null;
  // ทีมสต๊าฟ (เขียนวาระ) และผู้บริหาร (อ่านวาระ) เปิดส่วนวาระไว้ให้เลย
  openFolds = new Set(staffMode || readOnly ? ["agenda"] : []);
  pickedWeeks = null;
  pickedDays = {};
  adjusting = false;
  lineMessage = newLineMessage();
  talkData = new Map();
  talkAge.clear();
  talkRename = null;
  return reload();
}

// ---------- ฝั่งโค้ช ----------
let cached = { key: "", at: 0, value: null };

// เก็บงานหลังประชุมที่ส่งแล้วไว้แสดง (แก้ไขได้) ไม่เกินกี่วันหลังวันประชุม — ที่ยังไม่ส่งแสดงจนกว่าจะส่ง
const RECENT_SUBMITTED_DAYS = 35;

// นัดครั้งถัดไป + งานหลังประชุมของตัวเอง (ค้นเฉพาะทีมตัวเองในช่วง ±62 วัน — กฎ Firestore ต้อง where(team) ตรงกับทีม และงานต้อง where(coachId) ของตัวเอง)
async function fetchCoachMeetingData(team, coachId, track) {
  const key = `${team}|${coachId}|${track}`;
  const now = Date.now();
  if (cached.key === key && now - cached.at < 30000) return cached.value;
  const today = todayBangkok();
  const [meetingSnap, recapSnap] = await Promise.all([
    getDocs(teamDateRangeQuery("coachMeetings", team, addDaysToDate(today, -62), addDaysToDate(today, 62))),
    getDocs(query(collection(db, "coachMeetingRecaps"), where("team", "==", team), where("coachId", "==", coachId)))
  ]);
  const list = [];
  meetingSnap.forEach((d) => list.push({ id: d.id, ...d.data() }));
  const recapsByMeeting = new Map();
  recapSnap.forEach((d) => recapsByMeeting.set(d.data().meetingId, d.data()));
  const recentFrom = addDaysToDate(today, -RECENT_SUBMITTED_DAYS);
  const tasks = recapTasksForCoach(list, coachId, recapsByMeeting, today).filter(
    (t) => t.status.state === "pending" || t.status.state === "overdue" || t.meeting.date >= recentFrom
  );
  const upcoming = upcomingMeetingsForCoach(list, coachId, today);
  const value = { next: upcoming[0] ?? null, upcoming, tasks };
  cached = { key, at: now, value };
  return value;
}

// นัดครั้งถัดไป + งานหลังประชุมของโค้ช (ใช้ร่วมกับหน้า "สิ่งที่ต้องทำ") — { next, tasks }
export function loadCoachMeetingOverview(team, coachId, position) {
  return fetchCoachMeetingData(team, coachId, coachTrackOf(position));
}

function invalidateCoachMeetingCache() {
  cached = { key: "", at: 0, value: null };
}
const preLine = 'style="white-space:pre-line"';
// วาระ + ไฟล์แนบที่แอดมิน/ทีมสต๊าฟใส่ไว้ของนัดนี้ — เฉพาะส่วนกลางและสายของโค้ชคนนี้ (ว่าง = ไม่มีอะไรให้แสดง) ไม่รวมความคิดเห็นหลังประชุมที่โค้ชไม่เห็น
function agendaBlocksHtml(m, track) {
  return sectionsForTrack(track)
    .map((key) => {
      const s = (m.sections || {})[key];
      if (!sectionHasPlan(s)) return "";
      return `<div class="mt-2">
        <p class="text-xs font-semibold ${SECTION_TEXT_CLASS[key]}">${key === "all" ? "ส่วนกลาง (ทุกสาย)" : `สาย${sectionLabel(key)}`}</p>
        ${s.plan ? `<p class="text-sm text-slate-700" ${preLine}>${escapeHtml(s.plan)}</p>` : ""}
        <div class="flex gap-2 flex-wrap mt-1">${fileTagsHtml(m, key, s.files || [], false)}</div>
      </div>`;
    })
    .join("");
}

function nextMeetingCardHtml(m, track) {
  const left = daysUntil(m.date, todayBangkok());
  const soon = left <= 2;
  const link = safeHttpUrl(m.meetLink);
  const blocks = agendaBlocksHtml(m, track);
  return `
    <div class="card card-pad ${soon ? "card-warning" : ""}">
      <div class="flex items-center gap-4 flex-wrap">
        <span class="icon-badge icon-badge-lg">${icon("calendar")}</span>
        <div class="flex-1 min-w-[200px]">
          <p class="font-semibold text-slate-900">${isTalkMeeting(m) ? "นัดคุยกับนักกีฬา" : "ประชุมโค้ชครั้งถัดไป"}</p>
          <p class="text-sm text-slate-700">${escapeHtml(thaiMeetingDateLabel(m.date))} · ${escapeHtml(m.startTime)}–${escapeHtml(m.endTime)} น. · ${escapeHtml(m.team)}</p>
          <span class="badge ${soon ? "badge-warning" : "badge-neutral"} mt-1">${describeDaysUntil(left)}</span>
          ${link ? "" : '<p class="text-xs text-slate-500 mt-1">ผู้ดูแลระบบยังไม่ได้ใส่ลิงก์ Google Meet</p>'}
        </div>
        <div class="flex gap-2 flex-wrap">
          ${link ? `<a class="btn btn-primary btn-sm" href="${link}" target="_blank" rel="noopener noreferrer">เข้าร่วม Meet</a>` : ""}
          <a class="btn btn-secondary btn-sm" href="${escapeHtml(googleCalendarUrl(m))}" target="_blank" rel="noopener noreferrer">เพิ่มลง Google Calendar</a>
        </div>
      </div>
      ${isTalkMeeting(m) ? talkLineHtml(m.talk, { forCoach: true }) : ""}
      ${blocks ? `<div class="border-t border-slate-100 mt-3 pt-1">${blocks}</div>` : ""}
    </div>`;
}

// การ์ดงานหลังประชุมของโค้ช: ยังไม่ส่ง = ฟอร์มเปิดอยู่ / ส่งแล้ว = พับไว้ กางเพื่อแก้ไขได้ — canSubmit=false เมื่อแอดมินสวมบทบาทดูแทนโค้ช (ส่งแทนไม่ได้)
function recapTaskCardHtml(task, coachId, canSubmit, track) {
  const { meeting: m, recap, status } = task;
  const view = recapStatusView(status);
  const badge = `<span class="${RECAP_TONE_BADGE[view.tone]}">${escapeHtml(view.text)}</span>`;
  const idx = (m.coachIds || []).indexOf(coachId);
  const coachName = (m.coachNames || [])[idx] ?? "-";
  const done = !!recap;
  const fields = COACH_RECAP_FIELDS.map((f, i) => {
    const value = recap ? recap[f.key] || "" : "";
    const control = canSubmit
      ? `<textarea rows="3" class="field-input" data-recap-field="${f.key}" placeholder="${f.placeholder}">${escapeHtml(value)}</textarea>`
      : `<p class="text-sm text-slate-800" ${preLine}>${escapeHtml(value || "-")}</p>`;
    return `<div class="mt-3"><label class="field-label">${i + 1}. ${f.label}</label>${control}</div>`;
  }).join("");
  const action = canSubmit
    ? `<p class="text-sm text-red-600 mt-2 hidden" data-recap-error></p>
       <div class="mt-3"><button type="button" class="btn btn-primary btn-sm" data-action="submit-recap">${done ? "บันทึกการแก้ไข" : "ส่งงาน"}</button></div>`
    : '<p class="text-xs text-slate-500 mt-3">ผู้ดูแลระบบดูแทนโค้ช — ส่งงานแทนไม่ได้</p>';
  const deadlineText = `ส่งได้ถึง ${thaiMeetingDateLabel(status.deadline)}`;
  const attrs = `data-recap-card data-meeting="${escapeHtml(m.id)}" data-month="${escapeHtml(m.month)}" data-team="${escapeHtml(m.team)}" data-name="${escapeHtml(coachName)}" data-exists="${done ? "1" : ""}"`;
  const agenda = agendaBlocksHtml(m, track);
  const agendaPart = agenda
    ? `<div class="mt-3 rounded-lg bg-slate-50 p-3"><p class="text-sm font-semibold text-slate-900">วาระและเอกสารจากทีมงาน</p>${agenda}</div>`
    : "";
  const meetLink = safeHttpUrl(m.meetLink);
  const linkPart = meetLink
    ? `<div class="mt-3"><a class="btn btn-secondary btn-sm" href="${meetLink}" target="_blank" rel="noopener noreferrer">${icon("link")} ลิงก์เข้าประชุม Google Meet</a></div>`
    : "";
  const body = `${linkPart}${agendaPart}${fields}${action}`;
  if (done) {
    return `<details class="card card-pad" ${attrs}>
      <summary class="cursor-pointer flex items-center gap-2 flex-wrap">
        <span class="font-semibold text-slate-900">งานหลังประชุมเมื่อ ${escapeHtml(thaiMeetingDateLabel(m.date))}</span>${badge}
      </summary>${body}</details>`;
  }
  const overdue = status.state === "overdue";
  const ringCls = overdue ? "card-warning" : "ring-2 ring-blue-500";
  return `<div class="card card-pad ${ringCls}" ${attrs}>
      <div class="flex items-center gap-2 flex-wrap">
        <p class="font-semibold text-slate-900">งานหลังประชุมเมื่อ ${escapeHtml(thaiMeetingDateLabel(m.date))}</p>${badge}
        <span class="text-xs text-slate-500 ml-auto">${escapeHtml(deadlineText)} (ก่อน 2 วันสุดท้ายของเดือน)</span>
      </div>${body}</div>`;
}

const cardArgs = new WeakMap();

async function onCardClick(e) {
  const btn = e.target.closest('[data-action="submit-recap"]');
  if (!btn) return;
  const args = cardArgs.get(e.currentTarget);
  const card = btn.closest("[data-recap-card]");
  if (!args || !card) return;
  const errorEl = card.querySelector("[data-recap-error]");
  const input = {};
  for (const ta of card.querySelectorAll("textarea[data-recap-field]")) input[ta.dataset.recapField] = ta.value;
  const result = validateRecapInput(input);
  if (result.error) {
    errorEl.textContent = result.error;
    errorEl.classList.remove("hidden");
    return;
  }
  errorEl.classList.add("hidden");
  btn.disabled = true;
  try {
    const ref = doc(db, "coachMeetingRecaps", recapDocId(card.dataset.meeting, args.coachId));
    if (card.dataset.exists) {
      await updateDoc(ref, { ...result.values, updatedAt: serverTimestamp() });
    } else {
      await setDoc(ref, {
        team: card.dataset.team,
        meetingId: card.dataset.meeting,
        coachId: args.coachId,
        coachName: card.dataset.name,
        month: card.dataset.month,
        ...result.values,
        submittedOn: todayBangkok(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }
    invalidateCoachMeetingCache();
    await args.rerender();
    args.opts.onChange?.();
  } catch (err) {
    console.error(err);
    btn.disabled = false;
    errorEl.textContent = "ส่งงานไม่สำเร็จ: " + err.message;
    errorEl.classList.remove("hidden");
  }
}

// การ์ด "ประชุมโค้ชครั้งถัดไป" บนหน้า Home — งานหลังประชุมที่ยังไม่ส่งไม่แสดงตรงนี้แล้ว ขึ้นเป็นการ์ดในแถบ "งานที่ต้องดำเนินการ"
// (coachMeetingTodoItems) และกรอกที่เมนู Meeting → งานหลังประชุม
// opts = { position: ตำแหน่งโค้ช (กำหนดสาย) }
export async function renderCoachMeetingCard(el, team, coachId, opts = {}) {
  el.classList.add("hidden");
  el.innerHTML = "";
  if (!coachId) return;
  try {
    const track = coachTrackOf(opts.position);
    const { upcoming } = await fetchCoachMeetingData(team, coachId, track);
    if (upcoming.length === 0) return;
    el.className = "space-y-3";
    el.innerHTML = upcoming.map((m) => nextMeetingCardHtml(m, track)).join("");
  } catch (err) {
    // การ์ดเสริมของหน้า Daily — ไม่แสดง error ให้กวนใจ (เหมือนตัวเตือนงานประจำวัน)
    console.error(err);
  }
}

// วันที่แบบ พ.ศ. สำหรับหน้า Home ของโค้ช (ให้ตรงกับแถบหัวหน้า)
const homeDateLabel = (dateStr) =>
  new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${dateStr}T00:00:00Z`));

// งานหลังประชุมที่ยังไม่ส่ง (ยังไม่ถึงกำหนดหรือเลยกำหนดแล้ว) ของโค้ชคนนี้ ในรูปที่แถบ "งานที่ต้องดำเนินการ" บนหน้า Home ใช้ (home-todo.js)
export async function coachMeetingTodoItems(team, coachId, position) {
  if (!coachId) return [];
  const { tasks } = await fetchCoachMeetingData(team, coachId, coachTrackOf(position));
  const today = todayBangkok();
  return tasks
    .filter((t) => t.status.state === "pending" || t.status.state === "overdue")
    .map((t) => {
      const left = daysUntil(t.status.deadline, today);
      return {
        dateLabel: homeDateLabel(t.meeting.date),
        deadlineLabel: homeDateLabel(t.status.deadline),
        leftText: left <= 0 ? "ครบกำหนดวันนี้" : `เหลือ ${left} วัน`,
        overdue: t.status.state === "overdue"
      };
    });
}

// หน้า "งานหลังประชุม" (เมนูของโค้ช): แสดงเฉพาะงานหลังประชุม — ยังไม่ส่ง = ฟอร์มเปิดอยู่ / ส่งแล้ว = พับไว้ กางแก้ไขได้ (ย้อนหลังไม่เกิน RECENT_SUBMITTED_DAYS วัน)
export async function renderCoachMeetingTasks(el, team, coachId, opts = {}) {
  cardArgs.set(el, { team, coachId, opts, rerender: () => renderCoachMeetingTasks(el, team, coachId, opts) });
  if (!el.dataset.bound) {
    el.dataset.bound = "1";
    el.addEventListener("click", onCardClick);
  }
  el.innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  try {
    invalidateCoachMeetingCache();
    const track = coachTrackOf(opts.position);
    const { tasks } = await fetchCoachMeetingData(team, coachId, track);
    // งานหลังประชุมของแต่ละนัด (แต่ละงานแสดงวาระ+ไฟล์ของนัดนั้นด้วย) — นัดครั้งถัดไปอยู่หน้า Next Meeting แยกต่างหาก
    el.innerHTML =
      (tasks.length > 0
        ? tasks.map((t) => recapTaskCardHtml(t, coachId, opts.canSubmit !== false, track)).join("")
        : '<div class="card card-pad text-sm text-slate-500">ยังไม่มีงานหลังประชุมที่ต้องส่ง — งานจะขึ้นที่นี่หลังวันประชุมของคุณ</div>');
  } catch (err) {
    console.error(err);
    el.innerHTML = `<div class="card card-pad text-sm text-red-600">โหลดงานหลังประชุมไม่สำเร็จ: ${escapeHtml(err.message)}</div>`;
  }
}

// หน้า Meeting → Next Meeting: นัดครั้งถัดไป (วัน/เวลา ลิงก์ วาระ+ไฟล์ของส่วนกลางและสายตัวเอง) + รายชื่อผู้เข้าร่วมนัดนั้น
export async function renderCoachNextMeeting(el, team, coachId, opts = {}) {
  el.innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  try {
    invalidateCoachMeetingCache();
    const track = coachTrackOf(opts.position);
    const { upcoming } = await fetchCoachMeetingData(team, coachId, track);
    if (upcoming.length === 0) {
      el.innerHTML = '<div class="card card-pad text-sm text-slate-500">ยังไม่มีนัดประชุมครั้งถัดไป — ผู้ดูแลระบบจะกำหนดตารางประชุมรายเดือน</div>';
      return;
    }
    // รายชื่อผู้เข้าร่วมแสดงใต้นัดประชุมโค้ช (นัดคุยกับนักกีฬามีชื่ออยู่ในการ์ดแล้ว)
    el.innerHTML = upcoming
      .map((m) => {
        const names = isTalkMeeting(m) ? [] : (m.coachNames || []).filter(Boolean);
        const participants = names.length > 0
          ? `<div class="card card-pad"><p class="text-sm font-semibold text-slate-900 mb-1">ผู้เข้าร่วมสัปดาห์นี้ (${names.length} คน)</p><p class="text-sm text-slate-700">${names.map(escapeHtml).join(" · ")}</p></div>`
          : "";
        return nextMeetingCardHtml(m, track) + participants;
      })
      .join("");
  } catch (err) {
    console.error(err);
    el.innerHTML = `<div class="card card-pad text-sm text-red-600">โหลดนัดประชุมไม่สำเร็จ: ${escapeHtml(err.message)}</div>`;
  }
}

// หน้า Meeting → History: ประวัติการประชุมของโค้ชในเดือน month — การเข้าร่วม สถานะงานหลังประชุม และกางดูวาระ+ไฟล์/คำตอบที่ส่งไว้
export async function renderCoachMeetingHistory(el, team, coachId, month, opts = {}) {
  el.innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  try {
    const track = coachTrackOf(opts.position);
    const today = todayBangkok();
    const [meetingSnap, recapSnap] = await Promise.all([
      getDocs(teamDateRangeQuery("coachMeetings", team, `${month}-01`, `${month}-31`)),
      getDocs(query(collection(db, "coachMeetingRecaps"), where("team", "==", team), where("coachId", "==", coachId)))
    ]);
    const list = meetingSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    const recapsByMeeting = new Map();
    recapSnap.forEach((d) => recapsByMeeting.set(d.data().meetingId, d.data()));
    const rows = meetingHistoryRows(list, coachId, recapsByMeeting, today);
    if (rows.length === 0) {
      el.innerHTML = '<div class="card card-pad text-center text-sm text-slate-500">ไม่มีการประชุมของคุณในเดือนนี้</div>';
      return;
    }
    el.innerHTML = rows
      .map((row) => {
        const m = row.meeting;
        const att = attendanceView(row, today);
        const rec = recapStatusView(row.status);
        const agenda = agendaBlocksHtml(m, track);
        const answers = row.recap
          ? COACH_RECAP_FIELDS.map((f, i) => `<div class="mt-2"><p class="text-xs font-semibold text-slate-600">${i + 1}. ${f.label}</p><p class="text-sm text-slate-800" ${preLine}>${escapeHtml(row.recap[f.key] || "-")}</p></div>`).join("")
          : "";
        const talkBadge = isTalkMeeting(m) ? '<span class="badge badge-info">คุยกับนักกีฬา</span>' : "";
        const body = `${isTalkMeeting(m) ? talkLineHtml(m.talk) : ""}${agenda ? `<div class="mt-3 rounded-lg bg-slate-50 p-3"><p class="text-sm font-semibold text-slate-900">วาระและเอกสารจากทีมงาน</p>${agenda}</div>` : ""}${
          row.recap ? `<div class="mt-3"><p class="text-sm font-semibold text-slate-900">งานหลังประชุมที่ส่งไว้</p>${answers}</div>` : ""
        }`;
        const summary = `<span class="font-semibold text-slate-900">${escapeHtml(thaiMeetingDateLabel(m.date))}</span><span class="${RECAP_TONE_BADGE[att.tone]}">${escapeHtml(att.text)}</span>${["upcoming", "none"].includes(row.status.state) ? "" : `<span class="${RECAP_TONE_BADGE[rec.tone]}">${escapeHtml(rec.text)}</span>`}${talkBadge}`;
        return body
          ? `<details class="card card-pad"><summary class="cursor-pointer flex items-center gap-2 flex-wrap">${summary}</summary>${body}</details>`
          : `<div class="card card-pad"><div class="flex items-center gap-2 flex-wrap">${summary}</div><p class="text-xs text-slate-400 mt-2">ไม่มีวาระหรือไฟล์ที่บันทึกไว้ของนัดนี้</p></div>`;
      })
      .join("");
  } catch (err) {
    console.error(err);
    el.innerHTML = `<div class="card card-pad text-sm text-red-600">โหลดประวัติการประชุมไม่สำเร็จ: ${escapeHtml(err.message)}</div>`;
  }
}

// รายการสำหรับกระดิ่งของโค้ช: นัดของตัวเองที่เหลือไม่เกิน 3 วัน + งานหลังประชุมที่ยังไม่ส่ง (read: true = ไม่มีปุ่ม "อ่านแล้ว"
// เพราะโค้ชเขียนสถานะอ่านลง Firestore ไม่ได้ — รายการหายเองเมื่อพ้นวันประชุม/ส่งงานแล้ว)
export async function loadCoachMeetingNotifications(team, coachId, position) {
  const { upcoming, tasks } = await fetchCoachMeetingData(team, coachId, coachTrackOf(position));
  const items = [];
  for (const next of upcoming) {
    const left = daysUntil(next.date, todayBangkok());
    if (left > 3) continue;
    const talk = isTalkMeeting(next);
    items.push({
      key: talk ? "coach_meeting_talk" : "coach_meeting",
      icon: icon("calendar"),
      level: "action",
      read: true,
      title: `${talk ? "นัดคุยกับนักกีฬา" : "ประชุมโค้ช"}${describeDaysUntil(left)}`,
      detail: `${escapeHtml(thaiMeetingDateLabel(next.date))} · ${escapeHtml(next.startTime)}–${escapeHtml(next.endTime)} น. · ${escapeHtml(next.team)}`,
      link: "./attendance.html#screen=meeting-next"
    });
  }
  for (const t of tasks) {
    if (t.status.state !== "pending" && t.status.state !== "overdue") continue;
    const overdue = t.status.state === "overdue";
    items.push({
      key: `coach_meeting_recap_${t.meeting.id}`,
      icon: icon("book"),
      level: overdue ? "urgent" : "action",
      read: true,
      title: overdue ? "งานหลังประชุมเลยกำหนดส่งแล้ว" : "ส่งงานหลังประชุม (ความรู้ที่ได้ / นำไปใช้ในสนาม)",
      detail: `ประชุมเมื่อ ${escapeHtml(thaiMeetingDateLabel(t.meeting.date))} · ส่งได้ถึง ${escapeHtml(thaiMeetingDateLabel(t.status.deadline))}`,
      link: "./attendance.html#screen=meeting-tasks"
    });
  }
  return items;
}