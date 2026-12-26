// หน้าแอดมิน "รอบทดสอบสมรรถภาพ": เปิดรอบ (Baseline/Monitoring/Re-evaluation/Final, Full/Selective, วันเปิด-ปิด, รายการที่ใช้) และปิด/เปิดรอบ
// ตรรกะล้วนอยู่ที่ fitness-calc.js — โค้ชกรอกผลเฉพาะรอบที่เปิดอยู่ (กฎ Firestore บังคับช่วงวันที่ที่ฝั่งเซิร์ฟเวอร์ด้วย)
import {
  collection,
  addDoc,
  getDocs,
  doc,
  updateDoc,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { db, auth } from "./firebase-init.js";
import { teamLogoImg, todayBangkok } from "./ui-utils.js";
import {
  FITNESS_TESTS,
  MAKEUP_DAYS,
  ROUND_MODES,
  ROUND_TYPES,
  ROUND_TYPE_BY_KEY,
  addDays,
  bestSeasonFor,
  datesFromOpen,
  defaultRoundDates,
  defaultTestCodes,
  roundLabel,
  seasonLabelFor,
  seasonStartYear,
  thaiDateShort,
  validateRoundForm
} from "./fitness-calc.js";
import {
  defaultFitnessRound,
  fitnessProgressHtml,
  fitnessTilesHtml,
  progressTally,
  roundHeadHtml,
  roundProgress,
  roundTestsHtml,
  seasonOfDate,
  seasonOfRound,
  seasonTiles
} from "./fitness-rounds-view.js";

const seasonSelect = document.getElementById("fitness-round-season");
const typeSelect = document.getElementById("fitness-round-type");
const modeWrap = document.getElementById("fitness-round-mode");
const openInput = document.getElementById("fitness-round-open");
const closeInput = document.getElementById("fitness-round-close");
const makeupEl = document.getElementById("fitness-round-makeup");
const testsWrap = document.getElementById("fitness-round-tests");
const submitBtn = document.getElementById("fitness-round-submit");
const statusEl = document.getElementById("fitness-round-status");
const sectionEl = document.getElementById("admin-fitness-rounds-section");
const formEl = document.getElementById("fitness-round-form");
const newBtn = document.getElementById("fitness-round-new-btn");
const prevSeasonBtn = document.getElementById("fitness-season-prev");
const nextSeasonBtn = document.getElementById("fitness-season-next");
const seasonLabelEl = document.getElementById("fitness-season-label");
const listStatusEl = document.getElementById("fitness-list-status");
const tilesEl = document.getElementById("fitness-round-tiles");
const progressEl = document.getElementById("fitness-round-progress");
const detailEl = document.getElementById("fitness-round-detail");
const detailCountEl = document.getElementById("fitness-round-detail-count");
const detailBodyEl = document.getElementById("fitness-round-detail-body");

let mode = "full";
let selectedCodes = new Set(defaultTestCodes("full"));
let rounds = [];
let initialized = false;

// สิ่งที่กำลังดู: ปีการศึกษา · รอบ · ทีม — และข้อมูลที่โหลดแล้ว (โหลดซ้ำคงหน้าเดิมไว้จนได้ข้อมูลใหม่ หน้าจะได้ไม่เด้ง)
let viewSeason = "";
let viewRoundId = null;
let viewTeam = null;
let teamNames = [];
let scopeTeam = null; // หน้าทีม = ดูเฉพาะทีมนั้น
let players = null;
const resultsByRound = new Map();
let loadRequest = 0;

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.className = isError ? "text-sm text-red-600" : "text-sm text-slate-500";
}

// ปีการศึกษาที่เลือกได้: ปีปัจจุบัน และสองปีถัดไป (ปีการศึกษาเริ่ม พ.ค.)
function initSeasonOptions() {
  const today = todayBangkok();
  const [y, m] = today.split("-").map(Number);
  const current = m >= 5 ? y : y - 1;
  seasonSelect.innerHTML = [current, current + 1, current + 2]
    .map((yr) => `<option value="${seasonLabelFor(yr)}">${seasonLabelFor(yr)}</option>`)
    .join("");
  typeSelect.innerHTML = ROUND_TYPES.map((t) => `<option value="${t.key}">${t.label} (${t.hint})</option>`).join("");
}

function renderModeButtons() {
  modeWrap.innerHTML = "";
  for (const m of ROUND_MODES) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = m.label;
    btn.className = "segmented-btn" + (m.key === mode ? " active" : "");
    btn.addEventListener("click", () => {
      mode = m.key;
      selectedCodes = new Set(defaultTestCodes(mode)); // เปลี่ยนรูปแบบ = ติ๊กรายการให้ตามรูปแบบใหม่ (แก้เองได้ต่อ)
      renderModeButtons();
      renderTestChips();
    });
    modeWrap.appendChild(btn);
  }
}

function renderTestChips() {
  testsWrap.innerHTML = "";
  for (const t of FITNESS_TESTS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "chip-toggle" + (selectedCodes.has(t.code) ? " active" : "");
    btn.textContent = `${t.label} (U${t.minAge}–U${t.maxAge})`;
    btn.addEventListener("click", () => {
      if (selectedCodes.has(t.code)) selectedCodes.delete(t.code);
      else selectedCodes.add(t.code);
      renderTestChips();
    });
    testsWrap.appendChild(btn);
  }
}

function updateMakeupText() {
  makeupEl.textContent = closeInput.value
    ? `ทดสอบซ่อมได้ถึง ${thaiDateShort(addDays(closeInput.value, MAKEUP_DAYS))} (วันปิดรอบ + ${MAKEUP_DAYS} วัน คำนวณให้เอง)`
    : "";
}

// เลือกปีการศึกษา/รอบ → ตั้งวันเปิด-ปิด และรูปแบบตั้งต้นตามรอบนั้น (แก้ต่อได้)
function applyDefaults() {
  const dates = defaultRoundDates(typeSelect.value, seasonSelect.value);
  if (!dates) return;
  openInput.value = dates.openDate;
  closeInput.value = dates.closeDate;
  mode = ROUND_TYPE_BY_KEY[typeSelect.value].defaultMode;
  selectedCodes = new Set(defaultTestCodes(mode));
  renderModeButtons();
  renderTestChips();
  updateMakeupText();
}

seasonSelect.addEventListener("change", applyDefaults);
// เปลี่ยนรอบ → เลือกปีการศึกษาที่รอบนั้นยังไม่พ้นให้ก่อน (เช่น Baseline ช่วง ต.ค. 2026 → 2027/28) แล้วตั้งวันที่ตามนั้น
typeSelect.addEventListener("change", () => {
  seasonSelect.value = bestSeasonFor(typeSelect.value, todayBangkok());
  applyDefaults();
});
openInput.addEventListener("change", () => {
  if (openInput.value) closeInput.value = datesFromOpen(openInput.value).closeDate;
  updateMakeupText();
});
closeInput.addEventListener("change", updateMakeupText);

submitBtn.addEventListener("click", async () => {
  const form = {
    season: seasonSelect.value,
    roundType: typeSelect.value,
    mode,
    openDate: openInput.value,
    closeDate: closeInput.value,
    testCodes: FITNESS_TESTS.filter((t) => selectedCodes.has(t.code)).map((t) => t.code)
  };
  const problem = validateRoundForm(form, rounds);
  if (problem) {
    setStatus(problem, true);
    return;
  }
  submitBtn.disabled = true;
  try {
    setStatus("กำลังเปิดรอบ...");
    const created = await addDoc(collection(db, "fitnessRounds"), {
      ...form,
      makeupUntil: addDays(form.closeDate, MAKEUP_DAYS),
      status: "open",
      createdBy: auth.currentUser.uid,
      createdAt: serverTimestamp()
    });
    setStatus("เปิดรอบทดสอบแล้ว ✓");
    viewSeason = form.season;
    viewRoundId = created.id;
    viewTeam = null;
    await loadRounds();
  } catch (err) {
    console.error(err);
    setStatus("เปิดรอบไม่สำเร็จ: " + err.message, true);
  } finally {
    submitBtn.disabled = false;
  }
});

function showForm(show) {
  formEl.classList.toggle("hidden", !show);
  newBtn.setAttribute("aria-expanded", String(show));
  newBtn.textContent = show ? "ปิดฟอร์ม" : "+ เปิดรอบใหม่";
}

const currentSeason = () => seasonOfDate(todayBangkok());

// ปีที่เลื่อนดูได้: ตั้งแต่ปีของรอบเก่าสุด ถึงสองปีข้างหน้า (เท่ากับตัวเลือกในฟอร์ม)
function seasonBounds() {
  const current = seasonStartYear(currentSeason());
  return [Math.min(current, ...rounds.map((r) => seasonStartYear(seasonOfRound(r)))), current + 2];
}

const teamPlayers = () => players.filter((p) => teamNames.includes(p.team) && (!scopeTeam || p.team === scopeTeam));

function renderView() {
  const today = todayBangkok();
  const [first, last] = seasonBounds();
  seasonLabelEl.textContent = `ปีการศึกษา ${viewSeason}`;
  prevSeasonBtn.disabled = seasonStartYear(viewSeason) <= first;
  nextSeasonBtn.disabled = seasonStartYear(viewSeason) >= last;

  const inSeason = rounds.filter((r) => seasonOfRound(r) === viewSeason);
  if (!inSeason.some((r) => r.id === viewRoundId)) viewRoundId = defaultFitnessRound(inSeason, today)?.id ?? null;
  const round = inSeason.find((r) => r.id === viewRoundId) ?? null;

  const listed = teamPlayers();
  const rowsByRound = new Map(inSeason.filter((r) => resultsByRound.has(r.id)).map((r) => [r.id, roundProgress(r, listed, resultsByRound.get(r.id))]));
  const tallies = new Map([...rowsByRound].map(([id, rows]) => [id, progressTally(rows)]));
  tilesEl.innerHTML = fitnessTilesHtml(seasonTiles(rounds, viewSeason, today), viewRoundId, tallies, today);

  if (!round) {
    progressEl.classList.add("hidden");
    detailEl.classList.add("hidden");
    return;
  }
  const rows = rowsByRound.get(round.id);
  let body = '<p class="meet-sub">กำลังโหลดผลการทดสอบ...</p>';
  if (rows) {
    const byTeam = new Map(teamNames.map((t) => [t, rows.filter((r) => r.player.team === t)]).filter(([, list]) => list.length > 0));
    if (!byTeam.has(viewTeam)) viewTeam = ([...byTeam].find(([, list]) => progressTally(list).pending > 0) ?? [...byTeam][0])?.[0] ?? null;
    body = fitnessProgressHtml({ byTeam, team: viewTeam, logo: teamLogoImg });
  }
  progressEl.innerHTML = roundHeadHtml(round, today) + body;
  progressEl.classList.remove("hidden");
  detailCountEl.textContent = `${(round.testCodes || []).length} รายการ`;
  detailBodyEl.innerHTML = roundTestsHtml(round);
  detailEl.classList.remove("hidden");
}

// ผลการทดสอบโหลดเฉพาะรอบของปีที่กำลังดู
async function loadSeasonResults() {
  const request = loadRequest;
  const missing = rounds.filter((r) => seasonOfRound(r) === viewSeason && !resultsByRound.has(r.id));
  if (missing.length === 0) return;
  try {
    const snaps = await Promise.all(missing.map((r) => getDocs(query(collection(db, "fitnessResults"), where("roundId", "==", r.id)))));
    if (request !== loadRequest) return;
    missing.forEach((r, i) => resultsByRound.set(r.id, snaps[i].docs.map((d) => d.data())));
    renderView();
  } catch (err) {
    console.error(err);
    listStatusEl.textContent = "โหลดผลการทดสอบไม่สำเร็จ: " + err.message;
  }
}

async function loadRounds() {
  const request = ++loadRequest;
  listStatusEl.textContent = "";
  try {
    const [roundSnap, playerSnap] = await Promise.all([getDocs(collection(db, "fitnessRounds")), getDocs(collection(db, "players"))]);
    if (request !== loadRequest) return;
    rounds = [];
    roundSnap.forEach((d) => rounds.push({ id: d.id, ...d.data() }));
    players = playerSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
    resultsByRound.clear();
    if (!viewSeason) {
      const start = defaultFitnessRound(rounds, todayBangkok());
      viewSeason = start ? seasonOfRound(start) : currentSeason();
      viewRoundId = start?.id ?? null;
    }
    renderView();
    await loadSeasonResults();
  } catch (err) {
    console.error(err);
    if (request !== loadRequest) return;
    if (!players) tilesEl.innerHTML = "";
    listStatusEl.textContent = "โหลดรอบทดสอบไม่สำเร็จ: " + err.message;
  }
}

function changeSeason(delta) {
  if (!players) return;
  viewSeason = seasonLabelFor(seasonStartYear(viewSeason) + delta);
  viewRoundId = null;
  viewTeam = null;
  renderView();
  loadSeasonResults();
}
prevSeasonBtn.addEventListener("click", () => changeSeason(-1));
nextSeasonBtn.addEventListener("click", () => changeSeason(1));

newBtn.addEventListener("click", () => {
  setStatus("");
  showForm(formEl.classList.contains("hidden"));
});

async function setRoundStatus(id, status, btn) {
  const round = rounds.find((r) => r.id === id);
  if (!round) return;
  if (status === "closed" && !confirm(`ปิดรอบ "${roundLabel(round)}" ตอนนี้? โค้ชจะกรอกหรือแก้ผลของรอบนี้ไม่ได้อีก (เปิดอีกครั้งได้ถ้ายังไม่พ้นช่วงทดสอบซ่อม)`)) return;
  btn.disabled = true;
  try {
    await updateDoc(doc(db, "fitnessRounds", id), { status, updatedAt: serverTimestamp() });
    await loadRounds();
  } catch (err) {
    console.error(err);
    listStatusEl.textContent = "อัปเดตรอบไม่สำเร็จ: " + err.message;
    btn.disabled = false;
  }
}

sectionEl.addEventListener("click", (e) => {
  const el = e.target.closest("[data-fitness-action]");
  if (!el) return;
  const { fitnessAction: action, id, team, type } = el.dataset;
  if (action === "close") setRoundStatus(id, "closed", el);
  else if (action === "reopen") setRoundStatus(id, "open", el);
  else if (action === "round") {
    viewRoundId = id;
    viewTeam = null;
    renderView();
  } else if (action === "team") {
    viewTeam = team;
    renderView();
  } else if (action === "new-type") {
    // ช่องว่างของรอบที่ยังไม่เปิด → กางฟอร์มพร้อมค่าตั้งต้นของรอบนั้นในปีที่ดูอยู่
    typeSelect.value = type;
    seasonSelect.value = viewSeason;
    applyDefaults();
    setStatus("");
    showForm(true);
    formEl.scrollIntoView({ behavior: "smooth", block: "center" });
  }
});

export function openAdminFitnessRounds({ teams = [], team = null } = {}) {
  if (!initialized) {
    initialized = true;
    initSeasonOptions();
    seasonSelect.value = bestSeasonFor(typeSelect.value, todayBangkok());
    applyDefaults();
  }
  setStatus("");
  showForm(false);
  teamNames = teams;
  scopeTeam = team;
  viewSeason = "";
  viewRoundId = null;
  viewTeam = null;
  players = null;
  resultsByRound.clear();
  detailEl.open = false;
  seasonLabelEl.textContent = "";
  tilesEl.innerHTML = '<p class="meet-sub">กำลังโหลด...</p>';
  progressEl.classList.add("hidden");
  detailEl.classList.add("hidden");
  return loadRounds();
}
