import {
  collection,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  getDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { db, auth } from "./firebase-init.js";
import { AGES, POS, SECT, SB, CRITERIA, SCORE_VALUES, categoryRawScore, isEvaluationComplete, scoreToGrade } from "./masc-data.js";
import { getCoachPlayerIds, escapeHtml, todayBangkok } from "./ui-utils.js";
import { icon } from "./icons.js";
import { mascPeriodName } from "./masc-period.js";
// อยู่ใน iframe ของเมนูโค้ช: ซ่อนหัว/ท้ายหน้าและปุ่มย้อนกลับของหน้านี้ (ดู html.embedded ใน styles.css)
if (window.self !== window.top) document.documentElement.classList.add("embedded");


const statusEl = document.getElementById("status-message");
const accessGate = document.getElementById("access-gate");
const accessGateMessage = document.getElementById("access-gate-message");
const mascContent = document.getElementById("masc-content");

const mascRoundBanner = document.getElementById("masc-round-banner");
const ageCard = document.getElementById("masc-age-card");
const ageChips = document.getElementById("masc-age-chips");
const ageFilterSelect = document.getElementById("masc-age-filter-select");
const playerSelect = document.getElementById("masc-player-select");
const periodSelect = document.getElementById("masc-period-select");
const newBtn = document.getElementById("masc-new-btn");
const historyWrap = document.getElementById("masc-history-wrap");
const historyList = document.getElementById("masc-history-list");
const mascStatus = document.getElementById("masc-status");

const formWrap = document.getElementById("masc-form-wrap");
const posBadge = document.getElementById("masc-pos-badge");
const playerTitle = document.getElementById("masc-player-title");
const subTitle = document.getElementById("masc-sub-title");
const overallEl = document.getElementById("masc-overall");

const positionSelect = document.getElementById("masc-position-select");
const secondarySelect = document.getElementById("masc-secondary-select");
const ageSelect = document.getElementById("masc-age-select");
const pitchEl = document.getElementById("masc-pitch");
const footToggle = document.getElementById("masc-foot-toggle");
const heightInput = document.getElementById("masc-height");
const weightInput = document.getElementById("masc-weight");
const maturationToggle = document.getElementById("masc-maturation-toggle");
const schoolBehaviorEl = document.getElementById("masc-school-behavior");

const talentEl = document.getElementById("masc-talent");
const limitationsEl = document.getElementById("masc-limitations");
const observationsEl = document.getElementById("masc-observations");
const roleImportant = document.getElementById("masc-role-important");
const roleRotation = document.getElementById("masc-role-rotation");
const roleReserve = document.getElementById("masc-role-reserve");
const mascGridEl = document.getElementById("masc-grid");

const saveBtn = document.getElementById("masc-save-btn");
const printBtn = document.getElementById("masc-print-btn");
const deleteBtn = document.getElementById("masc-delete-btn");
const saveStatus = document.getElementById("masc-save-status");

// ---------- ตำแหน่งผู้เล่น (16 ตำแหน่งละเอียดจากฟอร์มเพิ่มนักกีฬา) -> ตำแหน่งกลุ่ม MASC (6 กลุ่ม) ----------
const POSITION_TO_MASC = {
  GK: "GK",
  CB: "CB",
  SW: "CB",
  RB: "FB/WB",
  LB: "FB/WB",
  RWB: "FB/WB",
  LWB: "FB/WB",
  CDM: "CM",
  CM: "CM",
  CAM: "CM",
  RM: "WG",
  LM: "WG",
  RW: "WG",
  LW: "WG",
  SS: "ST",
  CF: "ST",
  ST: "ST"
};

// รุ่นอายุของนักกีฬา (U6-U18) -> ช่วงวัยของ MASC (4 ช่วง)
function ageGroupToBracket(ageGroup) {
  const n = parseInt(String(ageGroup).replace(/\D/g, ""), 10);
  if (isNaN(n)) return "U9-12";
  if (n <= 8) return "U6-8";
  if (n <= 12) return "U9-12";
  if (n <= 14) return "U13-14";
  return "U15-18";
}

let myTeam = null;
let myCoachDoc = null;
let isReadOnly = false;
// ช่วงที่ของรอบประเมิน MASC ที่กำลังดำเนินการอยู่ตอนนี้ (ผู้ดูแลระบบกำหนดผ่านเมนู "กำหนดรอบการประเมิน MASC")
// ใช้ตั้งค่าเริ่มต้นให้ช่อง "ช่วงที่ประเมิน" ตอนเริ่มประเมินรอบใหม่ กันโค้ชลืมว่าตอนนี้คือช่วงไหน
let activeMascRoundLabel = null;
// ต้องมีรอบที่ผู้ดูแลระบบกำหนดไว้และกำลังดำเนินการอยู่จริง (วันนี้อยู่ในช่วง startDate-endDate) เท่านั้นถึงจะ
// เริ่ม/บันทึกการประเมินได้ — ถ้าไม่มีรอบเลย หรือรอบล่าสุดหมดเขตไปแล้ว ถือว่าปิดรับการประเมินจนกว่าจะมีรอบใหม่
// (เดิมยังให้กรอกย้อนหลังได้ แต่ผู้ใช้แจ้งให้เปลี่ยนเป็นบังคับต้องมีรอบก่อนเท่านั้น)
let hasActiveMascRound = false;
// id ของเอกสารรอบที่กำลังดำเนินการ (mascRounds) — แนบไปกับทุกการบันทึก/ลบเป็นฟิลด์ roundId เพราะ firestore.rules
// เช็คว่ารอบยังเปิดอยู่จริงผ่านเอกสารนี้ (ไม่ใช่แค่ปุ่มที่ถูกซ่อนฝั่งหน้าเว็บ)
let activeMascRoundId = null;
let players = [];
let currentPlayer = null;
let currentEvaluationId = null;
let evaluationsForPlayer = [];
let scores = { M: [null, null, null, null], A: [null, null, null, null], S: [null, null, null, null], C: [null, null, null, null] };
let sbScores = [null, null, null];
let curPosition = "CB";
let curAgeBracket = "U13-14";
let curFoot = null;
let curMaturation = null;
let curRoles = new Set();

function setStatus(message, isError = false) {
  mascStatus.textContent = message;
  mascStatus.className = isError ? "text-sm text-red-600" : "text-sm text-slate-500";
}

// จำนวนวันเต็มระหว่างสอง date string "YYYY-MM-DD" (a - b) — ใช้คำนวณ "เหลืออีกกี่วัน"/"เลยมากี่วัน"
function daysBetween(a, b) {
  return Math.round((new Date(`${a}T00:00:00`) - new Date(`${b}T00:00:00`)) / 86400000);
}

// โหลดรอบการประเมิน MASC ที่ผู้ดูแลระบบกำหนดไว้ (collection mascRounds) แล้วแสดงแบนเนอร์บอกสถานะ — ถ้ากำลัง
// อยู่ในช่วงของรอบใดรอบหนึ่ง เปิดให้ประเมินได้ตามปกติ (hasActiveMascRound = true) ถ้าไม่มีรอบเลย หรือทุกรอบที่
// เคยกำหนดไว้หมดเขตไปแล้ว ปิดการเริ่ม/บันทึกการประเมินทันที จนกว่าผู้ดูแลระบบจะเปิดรอบใหม่ — โหลดไม่สำเร็จก็ถือ
// เป็น "ไม่มีรอบ" เช่นกัน (fail-closed) เพราะยืนยันไม่ได้ว่ามีรอบที่เปิดอยู่จริงหรือไม่
async function loadMascRoundBanner() {
  activeMascRoundLabel = null;
  activeMascRoundId = null;
  hasActiveMascRound = false;
  try {
    const snap = await getDocs(collection(db, "mascRounds"));
    const rounds = [];
    snap.forEach((d) => rounds.push({ id: d.id, ...d.data() }));
    const todayStr = todayBangkok();
    const active = rounds.find((r) => r.startDate <= todayStr && todayStr <= r.endDate);
    if (active) {
      activeMascRoundLabel = active.label;
      activeMascRoundId = active.id;
      hasActiveMascRound = true;
      const daysLeft = daysBetween(active.endDate, todayStr);
      mascRoundBanner.className = "card card-pad no-print masc-round";
      mascRoundBanner.innerHTML = `
        <span class="masc-round-icon">${icon("bell")}</span>
        <div class="masc-round-text">
          <p class="masc-round-title">รอบประเมิน MASC ${escapeHtml(mascPeriodName(active.label))} · ${daysLeft > 0 ? `เหลืออีก ${daysLeft} วัน` : "หมดเขตวันนี้"}</p>
          <p class="masc-round-sub">${escapeHtml(active.startDate)} – ${escapeHtml(active.endDate)}<span id="masc-round-progress"></span></p>
        </div>
        <span id="masc-round-pct" class="masc-round-pct"></span>
      `;
      mascRoundBanner.classList.remove("hidden");
      return;
    }
    mascRoundBanner.className = "card card-pad no-print masc-round masc-round-off";
    mascRoundBanner.innerHTML = `
      <span class="masc-round-icon">${icon("lock")}</span>
      <div class="masc-round-text">
        <p class="masc-round-title">ยังไม่มีรอบการประเมิน MASC ที่กำลังดำเนินการอยู่ในขณะนี้</p>
        <p class="masc-round-sub">ต้องรอผู้ดูแลระบบกำหนดรอบก่อน จึงจะเริ่ม/บันทึกการประเมินได้</p>
      </div>
    `;
    mascRoundBanner.classList.remove("hidden");
  } catch (err) {
    console.error(err);
    mascRoundBanner.className = "card card-pad no-print masc-round masc-round-err";
    mascRoundBanner.innerHTML = `<span class="masc-round-icon">${icon("alert-triangle")}</span><div class="masc-round-text"><p class="masc-round-title">โหลดข้อมูลรอบการประเมินไม่สำเร็จ — ปิดการบันทึกไว้ก่อนเพื่อความปลอดภัย</p><p class="masc-round-sub">${escapeHtml(err.message)}</p></div>`;
    mascRoundBanner.classList.remove("hidden");
  }
}

// ---------- ตัวสร้าง UI ทั่วไป (segmented แบบเลือกได้ค่าเดียว หรือกดซ้ำเพื่อยกเลิกเลือก) ----------
// getActive/setActive เป็น getter/setter ของตัวแปรสถานะภายนอก เพื่อให้สลับ active class ได้โดยไม่ต้อง
// สร้าง DOM ใหม่ทั้งกลุ่มทุกครั้งที่คลิก (ต่างจากแบบเดิมที่ต้องพึ่งพาการ re-render เวียนตัวเอง)
function buildSegmented(container, options, getActive, setActive) {
  container.innerHTML = "";
  for (const opt of options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = opt.label;
    btn.className = "segmented-btn" + (getActive() === opt.value ? " active" : "");
    btn.addEventListener("click", () => {
      const isActive = getActive() === opt.value;
      setActive(isActive ? null : opt.value);
      container.querySelectorAll(".segmented-btn").forEach((b) => b.classList.remove("active"));
      if (!isActive) btn.classList.add("active");
    });
    container.appendChild(btn);
  }
}

const FOOT_OPTIONS = [
  { value: "R", label: "ขวา R" },
  { value: "L", label: "ซ้าย L" },
  { value: "B", label: "สองเท้า B" }
];
const MATURATION_OPTIONS = [
  { value: "early", label: "โตเร็ว · Early" },
  { value: "on_time", label: "ตามเกณฑ์ · On-time" },
  { value: "late", label: "โตช้า · Late" }
];

// ---------- สนามหญ้า (SVG แสดงตำแหน่งที่กำลังประเมิน) ----------
function drawPitch() {
  const marks = POS[curPosition].marks;
  const W = 200,
    H = 150;
  const lab = curPosition.replace("/", "");
  let s = `<rect x="1" y="1" width="${W - 2}" height="${H - 2}" fill="#E8F1E8" stroke="#7DAA7D" stroke-width="1.6"/>`;
  s += `<line x1="1" y1="${H / 2}" x2="${W - 1}" y2="${H / 2}" stroke="#7DAA7D" stroke-width="1.2"/>`;
  s += `<circle cx="${W / 2}" cy="${H / 2}" r="20" fill="none" stroke="#7DAA7D" stroke-width="1.2"/>`;
  const pbW = W * 0.5,
    pbH = H * 0.16,
    gW = W * 0.26,
    gH = H * 0.07;
  s += `<rect x="${(W - pbW) / 2}" y="0" width="${pbW}" height="${pbH}" fill="none" stroke="#7DAA7D" stroke-width="1.2"/>`;
  s += `<rect x="${(W - pbW) / 2}" y="${H - pbH}" width="${pbW}" height="${pbH}" fill="none" stroke="#7DAA7D" stroke-width="1.2"/>`;
  s += `<rect x="${(W - gW) / 2}" y="0" width="${gW}" height="${gH}" fill="none" stroke="#7DAA7D" stroke-width="1.2"/>`;
  s += `<rect x="${(W - gW) / 2}" y="${H - gH}" width="${gW}" height="${gH}" fill="none" stroke="#7DAA7D" stroke-width="1.2"/>`;
  marks.forEach(([mx, my]) => {
    const cx = mx * W,
      cy = my * H;
    s += `<circle cx="${cx}" cy="${cy}" r="13" fill="#0f172a" stroke="#fff" stroke-width="2"/>`;
    s += `<text x="${cx}" y="${cy}" fill="#fff" font-size="${lab.length > 2 ? 9 : 11}" font-weight="700" text-anchor="middle" dominant-baseline="central" font-family="Arial">${lab}</text>`;
  });
  pitchEl.innerHTML = s;
}

// ---------- คำนวณ/แสดงเกรด ----------
function refreshGrades() {
  let sum = 0,
    n = 0;
  ["M", "A", "S", "C"].forEach((cat) => {
    const raw = categoryRawScore(scores[cat]);
    const g = scoreToGrade(raw);
    const el = document.getElementById("masc-gv-" + cat);
    if (el) el.innerHTML = g == null ? "<b>–</b>" : `<b>${g}</b><i class="ml-1 text-slate-400 text-xs font-normal">${raw.toFixed(1)}</i>`;
    if (raw != null) {
      sum += raw;
      n++;
    }
  });
  overallEl.textContent = n === 4 ? `เกรด ${scoreToGrade(sum / 4)} · ค่าเฉลี่ย ${(sum / 4).toFixed(2)}` : "–";
}

// ---------- ตารางประเมิน MASC (4 หมวด x 4 ข้อ) ----------
function renderMascGrid() {
  mascGridEl.innerHTML = "";
  const cats = ["M", "A", "S", "C"];
  cats.forEach((cat) => {
    const items = CRITERIA[curPosition][curAgeBracket][cat];
    const sc = SECT[cat];
    const cell = document.createElement("div");
    cell.className = "border border-slate-200 rounded-lg overflow-hidden";
    let h = `
      <div class="flex items-center gap-2 bg-amber-50 px-3 py-2">
        <div class="w-6 h-6 rounded bg-slate-900 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">${sc.nm[0]}</div>
        <div class="flex-1 min-w-0">
          <p class="font-bold text-sm text-slate-900">${sc.nm} <span class="font-normal text-xs text-slate-500">${sc.th}</span></p>
        </div>
        <div class="text-right flex-shrink-0">
          <p class="text-[10px] font-semibold text-slate-500">GRADE</p>
          <div id="masc-gv-${cat}" class="border border-slate-300 rounded bg-white px-2 py-0.5 text-sm">–</div>
        </div>
      </div>
      <div class="p-1.5 space-y-1">`;
    items.forEach((it, i) => {
      const isCore = i === 0;
      h += `
        <div class="masc-row ${isCore ? "core" : ""}">
          <span class="text-[9px] font-bold rounded px-1.5 py-0.5 flex-shrink-0 ${isCore ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-500"}">${isCore ? "CORE 40%" : "SUP 20%"}</span>
          <div class="flex-1 min-w-0">
            <p class="text-xs font-semibold text-slate-900 leading-tight">${it[0]}</p>
            <p class="text-[10px] text-slate-400 italic leading-tight">${it[1]}</p>
          </div>
          <div class="flex gap-1 flex-shrink-0" data-cat="${cat}" data-idx="${i}"></div>
        </div>`;
    });
    h += `</div>`;
    cell.innerHTML = h;
    mascGridEl.appendChild(cell);
  });

  mascGridEl.querySelectorAll("[data-cat]").forEach((wrap) => {
    const cat = wrap.dataset.cat;
    const idx = Number(wrap.dataset.idx);
    SCORE_VALUES.forEach((v) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bub" + (scores[cat][idx] === v ? " on" : "");
      btn.textContent = String(v);
      btn.addEventListener("click", () => {
        const cur = scores[cat][idx];
        scores[cat][idx] = cur === v ? null : v;
        wrap.querySelectorAll(".bub").forEach((b) => b.classList.remove("on"));
        if (scores[cat][idx] === v) btn.classList.add("on");
        refreshGrades();
      });
      wrap.appendChild(btn);
    });
  });
  refreshGrades();
}

// ---------- พฤติกรรมในโรงเรียน ----------
function renderSchoolBehavior() {
  schoolBehaviorEl.innerHTML = "";
  SB.forEach((it, i) => {
    const row = document.createElement("div");
    row.className = "flex items-center gap-2";
    row.innerHTML = `
      <div class="flex-1 min-w-0">
        <p class="text-xs font-semibold leading-tight">${it[0]}</p>
        <p class="text-[10px] text-slate-400 italic leading-tight">${it[1]}</p>
      </div>
      <div class="flex gap-1 flex-shrink-0"></div>`;
    const bubWrap = row.querySelector("div:last-child");
    SCORE_VALUES.forEach((v) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "bub" + (sbScores[i] === v ? " on" : "");
      btn.textContent = String(v);
      btn.addEventListener("click", () => {
        const cur = sbScores[i];
        sbScores[i] = cur === v ? null : v;
        bubWrap.querySelectorAll(".bub").forEach((b) => b.classList.remove("on"));
        if (sbScores[i] === v) btn.classList.add("on");
      });
      bubWrap.appendChild(btn);
    });
    schoolBehaviorEl.appendChild(row);
  });
}

function renderPositionSelectors() {
  positionSelect.innerHTML = Object.keys(POS)
    .map((p) => `<option value="${p}" ${p === curPosition ? "selected" : ""}>${p} · ${POS[p].th}</option>`)
    .join("");
  secondarySelect.innerHTML =
    '<option value="">— ไม่ระบุ —</option>' +
    Object.keys(POS)
      .map((p) => `<option value="${p}">${p} · ${POS[p].th}</option>`)
      .join("");
  ageSelect.innerHTML = Object.keys(AGES)
    .map((a) => `<option value="${a}" ${a === curAgeBracket ? "selected" : ""}>${a} · ${AGES[a].en}</option>`)
    .join("");
}

// ---------- วาดฟอร์มทั้งหมดใหม่ตามตำแหน่ง/ช่วงวัยปัจจุบัน ----------
function renderForm() {
  const p = POS[curPosition];
  posBadge.textContent = curPosition;
  subTitle.textContent = `${p.th} (${p.en}) · ${curAgeBracket} · ${AGES[curAgeBracket].th}`;
  positionSelect.value = curPosition;
  ageSelect.value = curAgeBracket;
  drawPitch();
  renderMascGrid();
}

// ---------- โหลดรายชื่อนักกีฬาของทีม (กรองตามรุ่นอายุ/ตำแหน่งของโค้ชคนนี้ ถ้าเป็นโค้ชจริง) ----------
// เรียงรุ่นอายุจากน้อยไปมากตามตัวเลขในชื่อ (เช่น "U9" < "U10")
function ageGroupNumber(ageGroup) {
  const n = parseInt(String(ageGroup).replace(/\D/g, ""), 10);
  return isNaN(n) ? Infinity : n;
}

// แสดงตัวเลือกนักกีฬาเฉพาะรุ่นอายุที่เลือกอยู่เท่านั้น (ไม่รวมทุกรุ่นไว้ในลิสต์เดียวกัน เพราะโค้ชบางตำแหน่ง
// เช่น GK Coach/Fitness Coach ดูแลได้หลายรุ่นพร้อมกัน รายชื่อจะยาวปนกันจนหาคนที่ต้องการยาก) — ซ่อนนักกีฬาที่
// ประเมินครบสมบูรณ์แล้วสำหรับรอบที่กำลังดำเนินการอยู่ตอนนี้ (completedPlayerIds) ออกจากลิสต์ กันโค้ชเผลอเลือกซ้ำ
// นักกีฬาที่ประเมินไม่สมบูรณ์ (ยังให้คะแนนไม่ครบ) จะยังคงแสดงในลิสต์ตามปกติเพื่อให้กลับเข้าไปทำต่อได้
function renderPlayerOptions(ageGroup) {
  const filtered = (ageGroup ? players.filter((p) => p.ageGroup === ageGroup) : players).filter((p) => !completedPlayerIds.has(p.id));
  playerSelect.innerHTML =
    '<option value="">-- เลือกนักกีฬา --</option>' + filtered.map((p) => `<option value="${p.id}">${escapeHtml(p.nickname || p.fullName || "-")}${p.position ? ` · ${escapeHtml(p.position)}` : ""}</option>`).join("");
}

async function loadPlayers() {
  const snap = await getDocs(query(collection(db, "players"), where("team", "==", myTeam)));
  const allPlayers = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  // จำกัดเฉพาะนักกีฬาที่โค้ชคนนี้รับผิดชอบจริง (ตามรุ่นอายุ+ตำแหน่งของโค้ช) — เช็คจาก "มี ageGroups ระบุมาไหม"
  // แทนการเช็ค role === "coach" ตรงๆ เพราะผู้ดูแลระบบที่สวมบทบาทเป็นโค้ชคนใดคนหนึ่ง (คลิกชื่อโค้ชโดยตรงจากหน้า
  // attendance) ก็ต้องกรองแบบเดียวกันนี้ด้วยแม้ myCoachDoc.role จะยังเป็น "admin" อยู่ก็ตาม (ดู onAuthStateChanged
  // ด้านล่างที่แนบ ageGroups/coachPosition มาจาก URL ให้) — ผู้บริหารทีมไม่มี ageGroups เลย (ดูได้ทั้งทีม) และ
  // ผู้ดูแลระบบที่จัดการทีมแบบกว้าง (ไม่เจาะจงโค้ช) ก็ไม่มี ageGroups เช่นกัน ทั้งสองกรณีนี้จึงยังเห็นทุกรุ่นเหมือนเดิม
  players =
    myCoachDoc && myCoachDoc.ageGroups && myCoachDoc.ageGroups.length > 0
      ? allPlayers.filter((p) => getCoachPlayerIds(myCoachDoc, allPlayers).has(p.id))
      : allPlayers;
  players.sort((a, b) => (a.nickname || "").localeCompare(b.nickname || ""));

  const ageGroups = Array.from(new Set(players.map((p) => p.ageGroup).filter(Boolean))).sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b));
  ageFilterSelect.innerHTML = ageGroups.map((ag) => `<option value="${escapeHtml(ag)}">${escapeHtml(ag)}</option>`).join("");
  renderPlayerOptions(ageGroups[0] || "");
  renderProgressSummary();
}


// รายชื่อนักกีฬาที่ถูกประเมินครบสมบูรณ์แล้ว "สำหรับรอบที่กำลังดำเนินการอยู่ตอนนี้โดยเฉพาะ" (assessmentPeriod
// ตรงกับ activeMascRoundLabel) — ขอบเขตแค่รอบปัจจุบันเท่านั้น พอผู้ดูแลระบบเปิดรอบใหม่ (label เปลี่ยน) นักกีฬา
// คนเดิมจะกลับมาแสดงในลิสต์ได้อีกครั้งโดยอัตโนมัติตามที่ผู้ใช้ต้องการ ("จนกว่าจะมีการกำหนดให้ประเมินรอบใหม่")
// ถ้าไม่มีรอบที่กำลังดำเนินการอยู่ ไม่ต้องซ่อนใครเลย (ปุ่มเริ่ม/บันทึกก็ถูกบล็อกอยู่แล้วจากเงื่อนไขอื่น)
let completedPlayerIds = new Set();

async function loadCompletedEvaluationsForActiveRound() {
  completedPlayerIds = new Set();
  if (!hasActiveMascRound || !activeMascRoundLabel) return;
  try {
    const snap = await getDocs(
      query(collection(db, "playerEvaluations"), where("team", "==", myTeam), where("assessmentPeriod", "==", activeMascRoundLabel))
    );
    snap.forEach((d) => {
      const ev = d.data();
      if (isEvaluationComplete(ev)) completedPlayerIds.add(ev.playerId);
    });
  } catch (err) {
    // โหลดไม่สำเร็จ = ไม่ซ่อนใครเลย (fail-open) เพราะการซ่อนเป็นแค่ทางลัดสะดวก ไม่ใช่ด่านความปลอดภัย
    // ที่ต้องปิดกั้นไว้ก่อนเมื่อไม่แน่ใจ ต่างจาก hasActiveMascRound ที่ต้อง fail-closed
    console.error(err);
  }
}

// สรุปความคืบหน้าการประเมินแยกตามรุ่นอายุ (กี่คนประเมินครบแล้ว จากทั้งหมดกี่คนในรุ่นนั้น) ให้เห็นภาพรวมทุกรุ่น
// พร้อมกันโดยไม่ต้องสลับ dropdown ไปทีละรุ่น — นับจาก players/completedPlayerIds ที่โหลดไว้แล้ว ไม่ query เพิ่ม
// แสดงเฉพาะตอนมีรอบที่กำลังดำเนินการอยู่เท่านั้น เพราะ completedPlayerIds มีความหมายก็ต่อเมื่อผูกกับรอบปัจจุบัน
function renderProgressSummary() {
  const ageGroups = Array.from(new Set(players.map((p) => p.ageGroup).filter(Boolean))).sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b));
  ageCard.classList.toggle("hidden", ageGroups.length === 0);
  const done = (list) => list.filter((p) => completedPlayerIds.has(p.id)).length;
  // มีรอบที่กำลังดำเนินการ = ปุ่มรุ่นแสดง "ประเมินแล้ว/ทั้งหมด" · ไม่มีรอบ = จำนวนนักกีฬาในรุ่นเฉยๆ
  ageChips.innerHTML = ageGroups
    .map((ag) => {
      const group = players.filter((p) => p.ageGroup === ag);
      const d = done(group);
      const label = !hasActiveMascRound ? `${group.length} คน` : group.length > 0 && d === group.length ? `ครบ ${d}/${group.length}` : `${d}/${group.length}`;
      const on = ag === ageFilterSelect.value;
      return `<button type="button" class="staff-filter-chip${on ? " active" : ""}" data-age="${escapeHtml(ag)}" aria-pressed="${on}">${escapeHtml(ag)} <span class="age-browse-count">${label}</span></button>`;
    })
    .join("");
  // แถบรอบประเมิน: ความคืบหน้าทั้งทีม (เฉพาะตอนมีรอบที่กำลังดำเนินการ)
  const pct = mascRoundBanner.querySelector("#masc-round-pct");
  const sub = mascRoundBanner.querySelector("#masc-round-progress");
  if (pct && sub) {
    const total = players.length;
    const d = done(players);
    sub.textContent = total > 0 ? ` · ประเมินแล้ว ${d} จาก ${total} คน` : "";
    pct.textContent = total > 0 ? `${Math.round((d / total) * 100)}%` : "";
  }
}

ageChips.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-age]");
  if (!btn || btn.dataset.age === ageFilterSelect.value) return;
  ageFilterSelect.value = btn.dataset.age;
  ageFilterSelect.dispatchEvent(new Event("change"));
});

// ---------- ประวัติการประเมินของนักกีฬาที่เลือก ----------
// ต้องกรองด้วย where("team", "==", myTeam) เสมอ เพราะ read rule ของ playerEvaluations เช็ค resource.data.team
// ด้วย (ownsTeam()) — query ที่กรองแค่ playerId เฉยๆ โดยไม่กรอง team จะถูก Firestore ปฏิเสธทั้ง query ทันทีด้วย
// "Missing or insufficient permissions" สำหรับบัญชีโค้ช/ผู้บริหารทีม (ไม่เกิดกับผู้ดูแลระบบเพราะ isAdmin() ไม่ผูก
// กับ resource.data เลย) เคยพบปัญหานี้แล้วกับ collection อื่นในระบบ จึงต้องกรอง team ทุกครั้งที่ query แบบนี้
async function loadHistoryForPlayer(playerId) {
  const snap = await getDocs(query(collection(db, "playerEvaluations"), where("playerId", "==", playerId), where("team", "==", myTeam)));
  evaluationsForPlayer = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  evaluationsForPlayer.sort((a, b) => {
    const ta = a.createdAt && a.createdAt.toDate ? a.createdAt.toDate() : new Date(0);
    const tb = b.createdAt && b.createdAt.toDate ? b.createdAt.toDate() : new Date(0);
    return tb - ta;
  });
  if (evaluationsForPlayer.length === 0) {
    historyWrap.classList.add("hidden");
    return;
  }
  historyWrap.classList.remove("hidden");
  historyList.innerHTML = "";
  evaluationsForPlayer.forEach((ev) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "coach-chip masc-history-chip";
    const dateText = ev.createdAt && ev.createdAt.toDate ? ev.createdAt.toDate().toLocaleDateString("th-TH") : "-";
    btn.textContent = `${mascPeriodName(ev.assessmentPeriod) || "-"} · ${ev.position || "-"} · ${dateText}`;
    btn.addEventListener("click", () => loadEvaluationIntoForm(ev));
    historyList.appendChild(btn);
  });
}

function resetFormFields() {
  scores = { M: [null, null, null, null], A: [null, null, null, null], S: [null, null, null, null], C: [null, null, null, null] };
  sbScores = [null, null, null];
  curFoot = null;
  curMaturation = null;
  curRoles = new Set();
  talentEl.value = "";
  limitationsEl.value = "";
  observationsEl.value = "";
  heightInput.value = "";
  weightInput.value = "";
  secondarySelect.value = "";
  roleImportant.checked = false;
  roleRotation.checked = false;
  roleReserve.checked = false;
  buildSegmented(footToggle, FOOT_OPTIONS, () => curFoot, (v) => { curFoot = v; });
  buildSegmented(maturationToggle, MATURATION_OPTIONS, () => curMaturation, (v) => { curMaturation = v; });
  renderSchoolBehavior();
}

function startNewEvaluationForCurrentPlayer() {
  if (!currentPlayer) return;
  // ปุ่ม "+ ประเมินรอบใหม่" ถูก disabled ไว้แล้วเมื่อไม่มีรอบที่กำลังดำเนินการ แต่กันไว้อีกชั้นเผื่อถูกเรียกจาก
  // ที่อื่น (เช่นอนาคตมีทางเข้าอื่นนอกจากคลิกปุ่ม)
  if (isReadOnly || !hasActiveMascRound) {
    setStatus("ยังไม่มีรอบการประเมิน MASC ที่กำลังดำเนินการอยู่ในขณะนี้ — ต้องรอผู้ดูแลระบบกำหนดรอบก่อน", true);
    return;
  }
  currentEvaluationId = null;
  deleteBtn.classList.add("hidden");
  curPosition = POSITION_TO_MASC[currentPlayer.position] || "CB";
  curAgeBracket = ageGroupToBracket(currentPlayer.ageGroup);
  playerTitle.textContent = currentPlayer.nickname || currentPlayer.fullName || "-";
  resetFormFields();
  // ตั้งค่าเริ่มต้นเป็นรอบที่กำลังดำเนินการอยู่ตอนนี้ (ถ้าผู้ดูแลระบบกำหนดไว้) กันโค้ชลืมว่าตอนนี้คือช่วงไหน
  // ยังแก้เป็นช่วงอื่นเองได้ตามปกติถ้าตั้งใจประเมินย้อนหลัง
  periodSelect.value = activeMascRoundLabel || "";
  renderPositionSelectors();
  renderForm();
  formWrap.classList.remove("hidden");
  setStatus("กำลังสร้างการประเมินรอบใหม่ — เลือกช่วงที่ประเมินด้านบนแล้วให้คะแนนแต่ละข้อ");
}

function loadEvaluationIntoForm(ev) {
  currentEvaluationId = ev.id;
  deleteBtn.classList.toggle("hidden", isReadOnly || !hasActiveMascRound);
  curPosition = ev.position || "CB";
  curAgeBracket = ev.ageBracket || "U13-14";
  playerTitle.textContent = currentPlayer.nickname || currentPlayer.fullName || "-";
  scores = ev.scores || { M: [null, null, null, null], A: [null, null, null, null], S: [null, null, null, null], C: [null, null, null, null] };
  sbScores = ev.schoolBehavior || [null, null, null];
  curFoot = ev.foot || null;
  curMaturation = ev.maturation || null;
  curRoles = new Set(ev.playerRoles || []);
  talentEl.value = ev.talent || "";
  limitationsEl.value = ev.limitations || "";
  observationsEl.value = ev.observations || "";
  heightInput.value = ev.height || "";
  weightInput.value = ev.weight || "";
  secondarySelect.value = ev.secondaryPosition || "";
  periodSelect.value = ev.assessmentPeriod || "";
  roleImportant.checked = curRoles.has("important");
  roleRotation.checked = curRoles.has("rotation");
  roleReserve.checked = curRoles.has("reserve");
  // renderSchoolBehavior()/renderMascGrid() (เรียกผ่าน renderForm ด้านล่าง) อ่านค่าจาก sbScores/scores ที่
  // ตั้งไว้ข้างบนนี้อยู่แล้วตอนสร้างปุ่มแต่ละอัน จึงไม่ต้องมาไล่แปะสถานะ .on ย้อนหลังซ้ำอีกรอบ
  buildSegmented(footToggle, FOOT_OPTIONS, () => curFoot, (v) => { curFoot = v; });
  buildSegmented(maturationToggle, MATURATION_OPTIONS, () => curMaturation, (v) => { curMaturation = v; });
  renderSchoolBehavior();
  renderPositionSelectors();
  renderForm();
  formWrap.classList.remove("hidden");
  setStatus(`กำลังดู/แก้ไขการประเมิน ${mascPeriodName(ev.assessmentPeriod) || "-"} ที่บันทึกไว้`);
}

// ---------- บันทึก/ลบ ----------
function collectPayload() {
  curRoles = new Set();
  if (roleImportant.checked) curRoles.add("important");
  if (roleRotation.checked) curRoles.add("rotation");
  if (roleReserve.checked) curRoles.add("reserve");
  return {
    playerId: currentPlayer.id,
    playerName: currentPlayer.nickname || currentPlayer.fullName || "-",
    team: myTeam,
    roundId: activeMascRoundId,
    ageGroup: currentPlayer.ageGroup || null,
    position: curPosition,
    ageBracket: curAgeBracket,
    secondaryPosition: secondarySelect.value || null,
    assessmentPeriod: periodSelect.value || null,
    foot: curFoot,
    height: heightInput.value ? Number(heightInput.value) : null,
    weight: weightInput.value ? Number(weightInput.value) : null,
    maturation: curMaturation,
    talent: talentEl.value.trim(),
    limitations: limitationsEl.value.trim(),
    observations: observationsEl.value.trim(),
    playerRoles: Array.from(curRoles),
    scores,
    schoolBehavior: sbScores,
    coachName: myCoachDoc?.name || auth.currentUser?.email || "-",
    updatedAt: serverTimestamp()
  };
}

saveBtn.addEventListener("click", async () => {
  if (!currentPlayer) return;
  // กันไว้อีกชั้นเผื่อรอบหมดเขตพอดีระหว่างที่โค้ชกำลังกรอกฟอร์มอยู่ (ปุ่มนี้ถูกซ่อนไปแล้วตามปกติเมื่อไม่มีรอบ
  // ที่กำลังดำเนินการ แต่ยังอาจกดผ่านมาได้ถ้าเปิดหน้าค้างไว้นาน)
  if (!hasActiveMascRound) {
    saveStatus.textContent = "ไม่สามารถบันทึกได้ — ยังไม่มีรอบการประเมิน MASC ที่กำลังดำเนินการอยู่ในขณะนี้";
    saveStatus.className = "text-sm text-red-600";
    return;
  }
  saveStatus.textContent = "กำลังบันทึก...";
  saveStatus.className = "text-sm text-slate-500";
  try {
    const payload = collectPayload();
    if (currentEvaluationId) {
      await updateDoc(doc(db, "playerEvaluations", currentEvaluationId), payload);
    } else {
      payload.createdAt = serverTimestamp();
      const newDoc = await addDoc(collection(db, "playerEvaluations"), payload);
      currentEvaluationId = newDoc.id;
      deleteBtn.classList.remove("hidden");
    }
    saveStatus.innerHTML = `บันทึกสำเร็จ ${icon("check")}`;
    saveStatus.className = "text-sm text-emerald-600";
    // อัปเดตลิสต์ "ประเมินครบสมบูรณ์แล้ว" ทันทีในหน้าเดียวกัน ไม่ต้องรอโหลดหน้าใหม่ — เช็คเทียบกับรอบที่กำลัง
    // ดำเนินการอยู่ตอนนี้เท่านั้น เผื่อโค้ชแก้ assessmentPeriod เป็นรอบอื่นเอง (ไม่ควรไปกระทบสถานะของรอบปัจจุบัน)
    if (hasActiveMascRound && payload.assessmentPeriod === activeMascRoundLabel) {
      if (isEvaluationComplete(payload)) completedPlayerIds.add(currentPlayer.id);
      else completedPlayerIds.delete(currentPlayer.id);
      renderPlayerOptions(ageFilterSelect.value);
      renderProgressSummary();
    }
    await loadHistoryForPlayer(currentPlayer.id);
  } catch (err) {
    console.error(err);
    saveStatus.textContent = "บันทึกไม่สำเร็จ: " + err.message;
    saveStatus.className = "text-sm text-red-600";
  }
});

deleteBtn.addEventListener("click", async () => {
  if (!currentEvaluationId) return;
  if (!confirm("ยืนยันลบการประเมินนี้? การลบนี้ไม่สามารถย้อนกลับได้")) return;
  try {
    // เอกสารที่บันทึกก่อนมี roundId ต้องประทับรอบปัจจุบันก่อน rules ถึงยอมให้ลบ (ทำได้เฉพาะตอนมีรอบเปิดอยู่)
    const existing = evaluationsForPlayer.find((e) => e.id === currentEvaluationId);
    if (existing && !existing.roundId) {
      await updateDoc(doc(db, "playerEvaluations", currentEvaluationId), { roundId: activeMascRoundId });
    }
    await deleteDoc(doc(db, "playerEvaluations", currentEvaluationId));
    // ลบเอกสารทิ้งแล้วไม่มีทางประเมินครบสมบูรณ์อีก (ถ้าเคยอยู่ในลิสต์นี้) — เอาออกแล้วให้กลับมาแสดงในลิสต์เลือก
    // นักกีฬาได้ตามปกติ ไม่ต้องรอโหลดหน้าใหม่
    completedPlayerIds.delete(currentPlayer.id);
    renderPlayerOptions(ageFilterSelect.value);
    renderProgressSummary();
    await loadHistoryForPlayer(currentPlayer.id);
    startNewEvaluationForCurrentPlayer();
    setStatus("ลบการประเมินแล้ว");
  } catch (err) {
    console.error(err);
    alert("ลบไม่สำเร็จ: " + err.message);
  }
});

printBtn.addEventListener("click", () => window.print());

// ---------- event wiring ----------
positionSelect.addEventListener("change", () => {
  curPosition = positionSelect.value;
  renderForm();
});
ageSelect.addEventListener("change", () => {
  curAgeBracket = ageSelect.value;
  renderForm();
});

// จำรุ่นอายุ/นักกีฬาที่เลือกไว้ใน URL hash (age=..., player=...) เพื่อให้กดรีเฟรชแล้วกลับมาที่นักกีฬาคนเดิม — อัปเดตเฉพาะสอง
// พารามิเตอร์นี้ ไม่แตะ team/ageGroups/coachPosition ที่ผู้ดูแลระบบใช้เข้าหน้านี้ (replaceState ไม่เพิ่มประวัติเบราว์เซอร์)
function setHashParam(name, value) {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  if (value) params.set(name, value);
  else params.delete(name);
  const next = params.toString();
  history.replaceState(null, "", `${window.location.pathname}${window.location.search}${next ? "#" + next : ""}`);
}

ageFilterSelect.addEventListener("change", () => {
  setHashParam("age", ageFilterSelect.value);
  renderProgressSummary();
  renderPlayerOptions(ageFilterSelect.value);
  playerSelect.value = "";
  playerSelect.dispatchEvent(new Event("change"));
});

playerSelect.addEventListener("change", async () => {
  const id = playerSelect.value;
  setHashParam("player", id);
  formWrap.classList.add("hidden");
  historyWrap.classList.add("hidden");
  if (!id) {
    currentPlayer = null;
    periodSelect.disabled = true;
    newBtn.disabled = true;
    return;
  }
  currentPlayer = players.find((p) => p.id === id);
  periodSelect.disabled = false;
  // เริ่มประเมินรอบใหม่ได้เฉพาะตอนมีรอบที่กำลังดำเนินการอยู่จริงเท่านั้น (ดูประวัติเดิมได้เสมอไม่ว่าจะมีรอบหรือไม่)
  newBtn.disabled = isReadOnly || !hasActiveMascRound;
  setStatus("กำลังโหลดประวัติการประเมิน...");
  try {
    await loadHistoryForPlayer(id);
  } catch (err) {
    console.error(err);
    setStatus("โหลดประวัติการประเมินไม่สำเร็จ: " + err.message, true);
    return;
  }
  if (evaluationsForPlayer.length > 0) {
    setStatus(
      hasActiveMascRound
        ? `พบการประเมิน ${evaluationsForPlayer.length} รอบก่อนหน้า — คลิกเพื่อดู หรือกด "+ ประเมินรอบใหม่"`
        : `พบการประเมิน ${evaluationsForPlayer.length} รอบก่อนหน้า — คลิกเพื่อดู (เริ่มรอบใหม่ไม่ได้จนกว่าผู้ดูแลระบบจะกำหนดรอบ)`
    );
  } else {
    setStatus(
      hasActiveMascRound
        ? 'ยังไม่มีการประเมินของนักกีฬาคนนี้ — กด "+ ประเมินรอบใหม่" เพื่อเริ่ม'
        : "ยังไม่มีการประเมินของนักกีฬาคนนี้ — ต้องรอผู้ดูแลระบบกำหนดรอบก่อนจึงจะเริ่มประเมินได้"
    );
  }
});

newBtn.addEventListener("click", startNewEvaluationForCurrentPlayer);

// รีเฟรชแล้วกลับมาที่รุ่นอายุ/นักกีฬาเดิม (ถ้ายังอยู่ในรายการ — คนที่ประเมินครบสมบูรณ์แล้วจะไม่อยู่ในรายการแล้ว จึงกลับไปที่ตัวเลือกว่าง)
function restoreSelectionFromHash() {
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const age = params.get("age");
  const playerId = params.get("player");
  if (age && Array.from(ageFilterSelect.options).some((o) => o.value === age)) {
    ageFilterSelect.value = age;
    renderPlayerOptions(age);
    renderProgressSummary();
  }
  if (playerId && Array.from(playerSelect.options).some((o) => o.value === playerId)) {
    playerSelect.value = playerId;
    playerSelect.dispatchEvent(new Event("change"));
  }
}

// ---------- ล็อกอิน / สิทธิ์การเข้าถึง ----------
onAuthStateChanged(auth, async (user) => {
  if (!user || user.isAnonymous) {
    statusEl.textContent = "";
    accessGate.classList.remove("hidden");
    accessGateMessage.textContent = "ต้องเข้าสู่ระบบด้วยบัญชีที่มีทีมก่อน จึงจะสร้างการประเมิน MASC ได้";
    mascContent.classList.add("hidden");
    return;
  }
  try {
    const coachDoc = await getDoc(doc(db, "coaches", user.uid));
    const data = coachDoc.exists() ? coachDoc.data() : null;
    if (!data || data.status !== "approved") {
      accessGate.classList.remove("hidden");
      accessGateMessage.textContent = "บัญชีนี้ยังไม่ได้รับการอนุมัติจากผู้ดูแลระบบ";
      mascContent.classList.add("hidden");
      return;
    }

    if (data.role === "admin") {
      const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
      const teamParam = hashParams.get("team");
      if (!teamParam) {
        accessGate.classList.remove("hidden");
        accessGateMessage.innerHTML = 'ผู้ดูแลระบบต้องระบุทีมก่อน — เข้าผ่านลิงก์ <code>masc.html#team=ชื่อทีม</code> จากหน้ารายชื่อโค้ช';
        mascContent.classList.add("hidden");
        return;
      }
      myTeam = teamParam;
      // ถ้าเข้ามาจากโหมด "สวมบทบาทเป็นโค้ชคนใดคนหนึ่ง" ในหน้า attendance (คลิกชื่อโค้ชคนนั้นโดยตรง) จะมี
      // ageGroups/coachPosition แนบมาใน URL ด้วย — ใช้จำกัดรายชื่อนักกีฬาให้ตรงกับที่โค้ชคนนั้นเห็นจริง 100%
      // เหมือนกับทุกเมนูอื่นในโหมดสวมบทบาท ถ้าเข้าแบบ "จัดการทีมนี้" แบบกว้าง (ไม่เจาะจงโค้ช) จะไม่มี 2 พารามิเตอร์
      // นี้มา จึงเห็นนักกีฬาทุกรุ่น/ทุกตำแหน่งของทีมเหมือนเดิม (ดู loadPlayers() ด้านล่างที่กรองตาม ageGroups)
      const scopedAgeGroups = hashParams.get("ageGroups");
      myCoachDoc = {
        role: "admin",
        name: data.name || user.email,
        team: teamParam,
        ageGroups: scopedAgeGroups ? scopedAgeGroups.split(",").filter(Boolean) : [],
        coachPosition: hashParams.get("coachPosition") || null
      };
      isReadOnly = false;
    } else if (data.role === "executive") {
      myTeam = data.team;
      myCoachDoc = data;
      isReadOnly = true;
    } else {
      myTeam = data.team;
      myCoachDoc = data;
      isReadOnly = false;
    }

    if (!myTeam) {
      accessGate.classList.remove("hidden");
      accessGateMessage.textContent = "บัญชีนี้ยังไม่ได้รับมอบหมายทีม กรุณาติดต่อผู้ดูแลระบบ";
      mascContent.classList.add("hidden");
      return;
    }

    accessGate.classList.add("hidden");
    mascContent.classList.remove("hidden");
    statusEl.textContent = "";
    printBtn.classList.remove("hidden");

    // ต้องรู้ก่อนว่ามีรอบที่กำลังดำเนินการอยู่หรือไม่ ถึงจะตัดสินใจได้ว่าปุ่ม "บันทึก" ควรโชว์หรือไม่ (isReadOnly
    // เดิมมาจากบทบาทผู้บริหารทีมอย่างเดียว ตอนนี้ต้องรวมเงื่อนไขรอบการประเมินเข้าไปด้วย)
    await loadMascRoundBanner();
    saveBtn.classList.toggle("hidden", isReadOnly || !hasActiveMascRound);
    if (isReadOnly) {
      setStatus("บัญชีนี้ดูข้อมูลได้อย่างเดียว (ผู้บริหารทีม) ไม่สามารถบันทึกการประเมินได้");
    } else if (!hasActiveMascRound) {
      setStatus("ยังไม่มีรอบการประเมิน MASC ที่กำลังดำเนินการอยู่ในขณะนี้ — ดูประวัติย้อนหลังได้ตามปกติ แต่จะเริ่ม/บันทึกการประเมินใหม่ไม่ได้จนกว่าผู้ดูแลระบบจะกำหนดรอบ");
    }

    // ต้องรู้ว่าใครประเมินครบสมบูรณ์แล้วในรอบนี้ก่อน renderPlayerOptions() (เรียกจาก loadPlayers()) จะได้ซ่อน
    // นักกีฬาคนนั้นออกจากลิสต์ตั้งแต่ครั้งแรกที่แสดงผล
    await loadCompletedEvaluationsForActiveRound();
    await loadPlayers();
    restoreSelectionFromHash();
  } catch (err) {
    console.error(err);
    statusEl.textContent = "โหลดข้อมูลไม่สำเร็จ: " + err.message;
  }
});
