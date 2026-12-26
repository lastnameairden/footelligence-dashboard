// หน้าแอดมิน "เปิดสมุดพกให้โค้ช": กำหนดช่วงวันที่ที่โค้ชเปิด Athlete Results ได้ (ตรรกะ/ตารางอยู่ที่ athlete-windows.js)
import { collection, addDoc, getDocs, doc, updateDoc, deleteDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { db, auth } from "./firebase-init.js";
import { escapeHtml, thisMonthBangkok, todayBangkok } from "./ui-utils.js";
import { ALL_TEAMS, teamTilesHtml, teamWindowsHtml, validateWindowForm, windowLabel } from "./athlete-windows.js";
import { addMonthsToMonth, thaiMonthLabel } from "./coach-meetings.js";
import { monthsBack } from "./plan-report-data.js";

const el = (id) => document.getElementById(id);
let windows = [];
let initialized = false;
let teams = [];
let onlyTeam = null; // หน้าทีม: เห็น/เปิดช่วงสมุดพกเฉพาะทีมนี้ (ช่วงของ "ทุกทีม" ที่ตั้งไว้ส่วนกลางแสดงให้ดูอย่างเดียว)

function setStatus(text, isError = false) {
  el("athlete-window-status").textContent = text;
  el("athlete-window-status").className = isError ? "text-sm text-red-600" : "text-sm text-slate-500";
}

let viewTeam = null; // โรงเรียนที่กำลังดู
let loaded = false; // โหลดซ้ำ (หลังกดปุ่ม) คงรายการเดิมไว้ หน้าจะได้ไม่เด้ง

function renderList() {
  const today = todayBangkok();
  const list = onlyTeam ? [onlyTeam] : teams;
  if (!list.includes(viewTeam)) viewTeam = list[0] ?? null;
  el("athlete-window-tiles").innerHTML = teamTilesHtml(windows, list, viewTeam, today);
  const { current, past, pastCount } = teamWindowsHtml(windows, viewTeam, today, { readOnly: (w) => !!onlyTeam && w.team !== onlyTeam });
  el("athlete-window-current").innerHTML = current || '<p class="meet-sub">ไม่มีช่วงที่เปิดหรือรอเปิด — กด "+ เปิดสมุดพกใหม่" เพื่อเปิดให้โค้ช</p>';
  el("athlete-window-current").classList.remove("hidden");
  el("athlete-window-past-count").textContent = `${pastCount} ครั้ง`;
  el("athlete-window-past-body").innerHTML = past;
  el("athlete-window-past").classList.toggle("hidden", pastCount === 0);
}

async function loadWindows() {
  el("athlete-window-list-status").textContent = "";
  try {
    const snap = await getDocs(collection(db, "athleteResultsWindows"));
    windows = snap.docs.map((d) => ({ id: d.id, ...d.data() })).filter((w) => !onlyTeam || w.team === onlyTeam || w.team === ALL_TEAMS);
    loaded = true;
    renderList();
  } catch (err) {
    console.error(err);
    if (!loaded) el("athlete-window-tiles").innerHTML = "";
    el("athlete-window-list-status").textContent = "โหลดไม่สำเร็จ: " + err.message;
  }
}

function showForm(show) {
  el("athlete-window-form").classList.toggle("hidden", !show);
  el("athlete-window-new").setAttribute("aria-expanded", String(show));
  el("athlete-window-new").textContent = show ? "ปิดฟอร์ม" : "+ เปิดสมุดพกใหม่";
}

// ตัวเลือกทีมในฟอร์ม: ปกติ "ทุกทีม" + ทุกทีม · หน้าทีมมีเฉพาะทีมที่เลือก (ไม่เปิดช่วงของทุกทีมจากหน้าทีมเดียว)
function renderTeamOptions() {
  const list = onlyTeam ? [onlyTeam] : teams;
  el("athlete-window-team").innerHTML = (onlyTeam ? "" : `<option value="${ALL_TEAMS}">ทุกทีม</option>`) + list.map((t) => `<option value="${escapeHtml(t)}">${escapeHtml(t)}</option>`).join("");
}

function init() {
  initialized = true;
  const thisMonth = thisMonthBangkok();
  // เดือนย้อนหลัง 18 เดือนถึงเดือนนี้ — ค่าเริ่มต้นสมุดพกย้อนหลัง 3 เดือนนับถึงเดือนนี้ (เหมือนหน้าสร้างสมุดพกของแอดมิน)
  const options = monthsBack(thisMonth, 18).map((m) => `<option value="${m}">${escapeHtml(thaiMonthLabel(m))}</option>`).join("");
  el("athlete-window-start").innerHTML = options;
  el("athlete-window-end").innerHTML = options;
  el("athlete-window-start").value = addMonthsToMonth(thisMonth, -2);
  el("athlete-window-end").value = thisMonth;
  el("athlete-window-open").value = todayBangkok();

  el("athlete-window-submit").addEventListener("click", async () => {
    const form = {
      team: el("athlete-window-team").value,
      startMonth: el("athlete-window-start").value,
      endMonth: el("athlete-window-end").value,
      openDate: el("athlete-window-open").value,
      closeDate: el("athlete-window-close").value
    };
    const problem = validateWindowForm(form, windows, todayBangkok());
    if (problem) return setStatus(problem, true);
    el("athlete-window-submit").disabled = true;
    try {
      setStatus("กำลังบันทึก...");
      await addDoc(collection(db, "athleteResultsWindows"), { ...form, status: "open", createdBy: auth.currentUser.uid, createdAt: serverTimestamp() });
      setStatus(`เปิดสมุดพกช่วง ${windowLabel(form)} ให้โค้ชแล้ว ✓`);
      await loadWindows();
    } catch (err) {
      console.error(err);
      setStatus("บันทึกไม่สำเร็จ: " + err.message, true);
    } finally {
      el("athlete-window-submit").disabled = false;
    }
  });

  el("athlete-window-new").addEventListener("click", () => {
    setStatus("");
    showForm(el("athlete-window-form").classList.contains("hidden"));
  });

  el("admin-athlete-windows-section").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-window-action]");
    if (!btn) return;
    const { windowAction: action, id, team } = btn.dataset;
    if (action === "team") {
      viewTeam = team;
      renderList();
      return;
    }
    const w = windows.find((x) => x.id === id);
    if (!w) return;
    const deleting = action === "delete";
    if (deleting && !confirm(`ลบช่วงเปิดสมุดพก ${windowLabel(w)}? การลบนี้ไม่สามารถย้อนกลับได้`)) return;
    if (action === "close" && !confirm(`ปิดช่วงสมุดพก ${windowLabel(w)} ตอนนี้? โค้ชจะเปิดดูไม่ได้ทันที (เปิดอีกครั้งได้ถ้ายังไม่พ้นวันสุดท้าย)`)) return;
    btn.disabled = true;
    try {
      if (deleting) await deleteDoc(doc(db, "athleteResultsWindows", id));
      else await updateDoc(doc(db, "athleteResultsWindows", id), { status: action === "close" ? "closed" : "open", updatedAt: serverTimestamp() });
      await loadWindows();
    } catch (err) {
      console.error(err);
      el("athlete-window-list-status").textContent = "อัปเดตไม่สำเร็จ: " + err.message;
      btn.disabled = false;
    }
  });
}

// c = { teams: [ชื่อทีม], onlyTeam?: ทีมเดียวที่ให้เห็น/เปิดได้ }
export function openAdminAthleteWindows(c) {
  teams = c.teams;
  onlyTeam = c.onlyTeam ?? null;
  if (!initialized) init();
  renderTeamOptions();
  setStatus("");
  showForm(false);
  viewTeam = null;
  loaded = false;
  el("athlete-window-past").open = false;
  el("athlete-window-tiles").innerHTML = '<p class="meet-sub">กำลังโหลด...</p>';
  el("athlete-window-current").classList.add("hidden");
  el("athlete-window-past").classList.add("hidden");
  return loadWindows();
}
