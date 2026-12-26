// คลังแผนกลาง (Training Library): แผนรายสัปดาห์แยกช่วงอายุ + รอบ 12 สัปดาห์ — ตรรกะล้วนๆ และสร้าง HTML เป็นสตริง เทสต์ใน Node ได้
// ข้อมูล: trainingLibrary/{ช่วงอายุ}_w{สัปดาห์} = { bracket, week, topic, fileName, pdfUrl, pdfPath, images: [{ url, path, page, width, height }] }
// วันเริ่มรอบ: curriculumSettings/phases = { starts: { "1": "YYYY-MM-DD", ... } } (ใช้ร่วมกับการ์ดความคืบหน้าหลักสูตรของผู้บริหาร)
import { CURRICULUM_PHASES, CURRICULUM_WEEKS_PER_PHASE } from "./exec-config.js";
import { curriculumProgress } from "./exec-dashboard.js";
import { MAIN_PART_BY_BRACKET, bracketForAgeGroups } from "./training-plan-topics.js";
import { escapeHtml, safeHttpUrl } from "./ui-utils.js";

// ยังไม่เปิดให้โค้ชใช้ (ตามที่ผู้ดูแลระบบสั่ง) — false = มีแต่แอดมินหลักที่เห็นคลัง โค้ชไม่เห็นเมนู/การ์ด/หัวข้อรอบในฟอร์ม/รุ่น U6-U8
// จะเปิดใช้เปลี่ยนเป็น true แล้ว push
export const LIBRARY_OPEN_TO_COACHES = false;

export const LIBRARY_BRACKETS = Object.keys(MAIN_PART_BY_BRACKET);
export const LIBRARY_WEEKS = CURRICULUM_WEEKS_PER_PHASE;
export const MAX_LIBRARY_FILE_SIZE = 10 * 1024 * 1024; // ต้องตรงกับ storage.rules

export const entryId = (bracket, week) => `${bracket}_w${week}`;

// ช่วงอายุของคลังที่โค้ชเห็น ตามรุ่นที่ดูแล — ไม่ระบุรุ่น (แอดมิน) = ทุกช่วง
export function bracketsForAges(ages) {
  const own = LIBRARY_BRACKETS.filter((b) => (ages || []).some((a) => bracketForAgeGroups([a]) === b));
  return own.length ? own : [...LIBRARY_BRACKETS];
}

const simple = (s) => String(s ?? "").toLowerCase().replace(/[^a-z0-9ก-๙]/g, "");

// ชื่อหัวข้อย่อที่ใช้ในชื่อโฟลเดอร์/ไฟล์ของแผนกลาง
const TOPIC_ALIASES = { pass: "passing", drf: "directionalfirsttouch", firsttouch: "firsttouchcontrol", driving: "dribblingdriving", dribbling: "dribblingdriving" };

// หัวข้อหลักในตัวเลือกของฟอร์มแผนที่ตรงกับหัวข้อของแผนกลาง (ไม่ตรง = "")
export function matchMainPart(topic, options) {
  const want = simple(topic);
  if (!want) return "";
  const find = (w) => (options || []).find((o) => simple(o) === w) ?? (options || []).find((o) => simple(o).startsWith(w) || w.startsWith(simple(o)));
  return find(want) ?? (TOPIC_ALIASES[want] ? find(TOPIC_ALIASES[want]) : null) ?? "";
}

// เดาช่วงอายุ/สัปดาห์/หัวข้อจากชื่อไฟล์ เช่น "U9-12 5 days Week 1 (Passing).pdf" (เดาไม่ได้ = null/"" ให้แอดมินเลือกเอง)
export function guessFromFileName(name) {
  const base = String(name ?? "").replace(/\.pdf$/i, "");
  const age = /U\s?(\d{1,2})\s*-\s*U?\s?(\d{1,2})/i.exec(base);
  const bracket = age ? bracketForAgeGroups([`U${age[1]}`]) : null;
  const weekMatch = /week\s*0*(\d{1,2})/i.exec(base);
  const week = weekMatch && Number(weekMatch[1]) >= 1 && Number(weekMatch[1]) <= LIBRARY_WEEKS ? Number(weekMatch[1]) : null;
  const inBrackets = [...base.matchAll(/\(([^()]*)\)/g)].pop()?.[1];
  const afterWeek = weekMatch ? base.slice(weekMatch.index + weekMatch[0].length) : "";
  const raw = (inBrackets || afterWeek).trim();
  const topic = bracket ? matchMainPart(raw, MAIN_PART_BY_BRACKET[bracket]) || raw : raw;
  return { bracket, week, topic };
}

export function validateEntry({ bracket, week, topic, size }) {
  const errors = [];
  if (!LIBRARY_BRACKETS.includes(bracket)) errors.push("เลือกช่วงอายุ");
  if (!(Number.isInteger(week) && week >= 1 && week <= LIBRARY_WEEKS)) errors.push(`สัปดาห์ต้องเป็น 1–${LIBRARY_WEEKS}`);
  if (!String(topic ?? "").trim()) errors.push("กรอกหัวข้อ");
  else if (/[<>]/.test(topic) || topic.length > 120) errors.push("หัวข้อยาวเกินไปหรือมีอักขระ < >");
  if (size > MAX_LIBRARY_FILE_SIZE) errors.push("ไฟล์ใหญ่เกิน 10MB");
  return errors;
}

// สัปดาห์ของรอบ ณ วันที่กำหนด — null = ยังไม่ได้ตั้งวันเริ่ม · state: before / running / gap
export const roundFor = (date, starts) => curriculumProgress(date, starts || {});

export function roundTitle(round) {
  if (!round) return "";
  if (round.state === "before") return `รอบที่ ${round.phase} เริ่ม ${round.start.split("-").reverse().join("/")}`;
  if (round.state === "gap") return `รอบที่ ${round.phase} ครบ ${round.weeks} สัปดาห์แล้ว`;
  return `รอบที่ ${round.phase} · สัปดาห์ ${round.week} จาก ${round.weeks}`;
}

export function roundNote(round) {
  if (!round || round.state !== "running") return "เปิดดูแผนกลางได้ตลอด";
  return round.phase === 1
    ? "รอบนี้ใช้ภาพจากแผนกลางใส่ logbook ได้ และยังต้องส่งแผน"
    : "เขียนแผนของคุณเองตามหัวข้อของสัปดาห์ แผนกลางเปิดดูประกอบได้";
}

export function findEntry(entries, bracket, week) {
  return (entries || []).find((e) => e.bracket === bracket && Number(e.week) === week) ?? null;
}

// หัวข้อของรอบสำหรับฟอร์มส่งแผน: ต้องมีรอบที่กำลังดำเนินอยู่และเลือกรุ่นอายุแล้ว
export function planRoundHint({ date, ageGroups, starts, entries }) {
  const round = date ? roundFor(date, starts) : null;
  const bracket = bracketForAgeGroups(ageGroups);
  if (!round || round.state !== "running" || !bracket) return null;
  const entry = findEntry(entries, bracket, round.week);
  return { round, bracket, week: round.week, entry, topic: entry?.topic ?? "" };
}

export function planRoundHtml(hint) {
  if (!hint) return "";
  const { round, bracket, entry, topic } = hint;
  return `<div class="library-round card card-pad">
    <p class="library-round-title">${escapeHtml(roundTitle(round))}${topic ? ` · หัวข้อ ${escapeHtml(topic)}` : ""}</p>
    <p class="library-round-note">${entry ? `แผนกลาง ${escapeHtml(bracket)}` : `ยังไม่มีแผนกลางของ ${escapeHtml(bracket)} สัปดาห์นี้`}</p>
    ${entry ? `<button type="button" class="btn btn-secondary btn-sm" data-library-open="${escapeHtml(entry.bracket)}" data-week="${entry.week}">ดูแผนกลางของสัปดาห์นี้</button>` : ""}
  </div>`;
}

const bracketChips = (brackets, selected) =>
  brackets.length < 2
    ? ""
    : `<div class="card card-pad"><p class="age-browse-title">เลือกช่วงอายุ</p><div class="age-browse-chips">${brackets
        .map((b) => {
          const chipClass = b === selected ? "staff-filter-chip active" : "staff-filter-chip";
          return `<button type="button" class="${chipClass}" data-library-bracket="${b}" aria-pressed="${b === selected}">${b}</button>`;
        })
        .join("")}</div></div>`;

function weekDetailHtml(entry, { canSubmit }) {
  const pdf = safeHttpUrl(entry.pdfUrl);
  const cards = (entry.images || [])
    .map((img, i) => {
      const url = safeHttpUrl(img.url);
      if (!url) return "";
      const name = `${entry.bracket}-week${entry.week}-${i + 1}.png`;
      return `<figure class="library-image">
        <img src="${url}" alt="ภาพผัง ${i + 1} สัปดาห์ ${entry.week}" loading="lazy" />
        <figcaption>
          <button type="button" class="btn btn-secondary btn-sm" data-library-copy="${url}">คัดลอก</button>
          <button type="button" class="btn btn-secondary btn-sm" data-library-save="${url}" data-name="${escapeHtml(name)}">บันทึก</button>
          ${pdf ? `<a class="btn btn-ghost btn-sm" href="${pdf}#page=${Number(img.page)}" target="_blank" rel="noopener">อ่านเนื้อหา (หน้า ${Number(img.page)})</a>` : ""}
        </figcaption>
      </figure>`;
    })
    .join("");
  return `<div class="library-detail">
    <div class="library-images">${cards || '<p class="library-empty">แผนนี้ไม่มีภาพ</p>'}</div>
    <div class="library-actions">
      ${pdf ? `<a class="btn btn-secondary" href="${pdf}" target="_blank" rel="noopener">เปิด PDF ทั้งชุด</a>` : ""}
      ${canSubmit ? '<button type="button" class="btn btn-primary" data-library-submit>ไปหน้าส่งแผน</button>' : ""}
    </div>
  </div>`;
}

// หน้าคลังของช่วงอายุหนึ่ง: แถบรอบ + รายการ 12 สัปดาห์ (กดเปิดดูภาพ/เนื้อหาของสัปดาห์นั้น)
export function libraryHtml({ entries, brackets, bracket, openWeek, round, canSubmit = true, canDelete = false }) {
  const current = round?.state === "running" ? round.week : null;
  const rows = Array.from({ length: LIBRARY_WEEKS }, (_, i) => i + 1)
    .map((week) => {
      const entry = findEntry(entries, bracket, week);
      const label = `<span class="library-week-no">สัปดาห์ ${week}</span>`;
      if (!entry) return `<li class="library-week is-empty"><div class="library-week-head">${label}<span>ยังไม่มีไฟล์</span></div></li>`;
      const open = week === openWeek;
      const rowClass = week === current ? "library-week is-now" : "library-week";
      return `<li class="${rowClass}">
        <div class="library-week-row">
          <button type="button" class="library-week-head" data-library-week="${week}" aria-expanded="${open}">${label}<span>${escapeHtml(entry.topic)}${week === current ? ' <span class="badge badge-success">สัปดาห์นี้</span>' : ""}</span></button>
          ${canDelete ? `<button type="button" class="btn btn-ghost-danger btn-sm" data-library-delete="${escapeHtml(entryId(bracket, week))}">ลบ</button>` : ""}
        </div>
        ${open ? weekDetailHtml(entry, { canSubmit }) : ""}
      </li>`;
    })
    .join("");
  return `${round ? `<div class="library-round card card-pad"><p class="library-round-title">${escapeHtml(roundTitle(round))}</p><p class="library-round-note">${escapeHtml(roundNote(round))}</p></div>` : ""}
    ${bracketChips(brackets, bracket)}
    <ul class="library-weeks card">${rows}</ul>`;
}

export function roundFormHtml(starts) {
  const inputs = CURRICULUM_PHASES.map(
    (p) => `<label class="field-label">รอบที่ ${p.phase} (${escapeHtml(p.name)}) เริ่มวันที่<input type="date" class="field-input" data-library-start="${p.phase}" value="${escapeHtml(starts?.[p.phase] ?? "")}" /></label>`
  ).join("");
  return `<div class="card card-pad library-admin">
    <p class="library-admin-title">วันเริ่มรอบ (รอบละ ${LIBRARY_WEEKS} สัปดาห์)</p>
    <p class="library-round-note">ยังไม่ตั้ง = ไม่แสดงรอบ/สัปดาห์ และฟอร์มส่งแผนทำงานตามเดิม</p>
    <div class="library-grid">${inputs}</div>
    <div class="library-actions"><button type="button" class="btn btn-primary" data-library-save-starts>บันทึกวันเริ่มรอบ</button></div>
    <p class="library-status" data-library-starts-status></p>
  </div>`;
}

export const uploadFormHtml = () => `<div class="card card-pad library-admin">
  <p class="library-admin-title">อัปโหลดแผนกลาง (PDF เลือกได้หลายไฟล์)</p>
  <p class="library-round-note">ระบบดึงภาพและเติมช่วงอายุ สัปดาห์ หัวข้อจากชื่อไฟล์ให้ ตรวจแล้วกดเผยแพร่ ไฟล์ของสัปดาห์เดิมจะถูกแทนที่</p>
  <input type="file" accept="application/pdf" multiple class="field-input" data-library-files />
  <datalist id="library-topic-list">${[...new Set(Object.values(MAIN_PART_BY_BRACKET).flat())].map((t) => `<option value="${escapeHtml(t)}"></option>`).join("")}</datalist>
  <div data-library-drafts></div>
</div>`;

// การ์ดตรวจไฟล์ก่อนเผยแพร่ (ภาพเป็น blob: URL ที่สร้างในเครื่องของแอดมิน)
export function draftHtml(draft, index) {
  if (draft.error) return `<div class="library-draft" data-draft="${index}"><p class="library-draft-name">${escapeHtml(draft.fileName)}</p><p class="library-status is-error">${escapeHtml(draft.error)}</p></div>`;
  const options = (list, selected, label) => `<option value="">${label}</option>` + list.map((v) => `<option value="${v}"${String(v) === String(selected) ? " selected" : ""}>${v}</option>`).join("");
  return `<div class="library-draft" data-draft="${index}">
    <p class="library-draft-name">${escapeHtml(draft.fileName)}</p>
    <div class="library-grid">
      <label class="field-label">ช่วงอายุ<select class="field-input" data-draft-field="bracket">${options(LIBRARY_BRACKETS, draft.bracket, "เลือก")}</select></label>
      <label class="field-label">สัปดาห์<select class="field-input" data-draft-field="week">${options(Array.from({ length: LIBRARY_WEEKS }, (_, i) => i + 1), draft.week, "เลือก")}</select></label>
      <label class="field-label">หัวข้อ<input type="text" class="field-input" list="library-topic-list" data-draft-field="topic" value="${escapeHtml(draft.topic)}" /></label>
    </div>
    <p class="library-round-note">พบภาพ ${draft.images.length} ภาพ เอาเครื่องหมายออกถ้าไม่ต้องการ${draft.skipped ? ` · อ่านไม่ได้ ${draft.skipped} ภาพ` : ""}</p>
    <div class="library-thumbs">${draft.images
      .map((img, i) => `<label class="library-thumb"><img src="${escapeHtml(img.preview)}" alt="ภาพที่ ${i + 1} หน้า ${img.page}" /><span><input type="checkbox" data-draft-image="${i}"${img.use ? " checked" : ""} /> หน้า ${img.page}</span></label>`)
      .join("")}</div>
    <div class="library-actions"><button type="button" class="btn btn-primary" data-draft-publish="${index}">เผยแพร่ให้โค้ช</button></div>
    <p class="library-status" data-draft-status></p>
  </div>`;
}
