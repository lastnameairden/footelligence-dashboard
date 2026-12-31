import {
  collection,
  getDocs,
  getDoc,
  doc,
  query,
  where
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import { db, auth } from "./firebase-init.js";
import {
  teamLogoImg,
  statCard,
  applyDataLabels,
  isRecordOfCoach,
  matchResultBadge,
  injurySeverityBadge,
  injuryStatusBadge,
  ageGroupSortKey,
  ageGroupNumber,
  escapeHtml,
  monthDateRange,
  teamDateRangeQuery,
  thisMonthBangkok,
  todayBangkok
} from "./ui-utils.js";
import { staffCan } from "./staff-perms.js";
import { injuryStatsHtml } from "./injury-stats-view.js";
import { TEAM_THEMES, applyTeamTheme } from "./team-theme.js";
import { PRINT_SECTIONS, pctTone, readPrintOptions, contentsFor, sectionPageBreaks, sortCoachRows, topAttention } from "./print-coach-summary.js";
import { coachMonth, deltaHtml, meetingsHtml, nextMonthEvents, nextMonthHtml, quotaDeductions, quotaDeductionsHtml, reportedCoaches, summaryHtml, summaryLines, topAthletes, topAthletesHtml } from "./print-report-model.js";
import { addMonthsToMonth } from "./coach-meetings.js";
import { eventMonthStats } from "./team-events.js";

const statusEl = document.getElementById("status-message");
const accessGate = document.getElementById("access-gate");
const accessGateMessage = document.getElementById("access-gate-message");
const printContent = document.getElementById("print-content");
const printScopeLabel = document.getElementById("print-scope-label");
const printGeneratedAt = document.getElementById("print-generated-at");
const printBtn = document.getElementById("print-btn");
const printMonthSelect = document.getElementById("print-month-select");
const printMonthLoadBtn = document.getElementById("print-month-load-btn");
const printKpiCards = document.getElementById("print-kpi-cards");
const printSummary = document.getElementById("print-summary");
const printQuotaNote = document.getElementById("print-quota-note");
const printQuotaDeductions = document.getElementById("print-quota-deductions");
const printAthletes = document.getElementById("print-athletes");
const printMeetings = document.getElementById("print-meetings");
const printEventsTitle = document.getElementById("print-events-title");
const printAttention = document.getElementById("print-attention");
const printEventBody = document.getElementById("print-event-body");
const printCoachBody = document.getElementById("print-coach-body");
const printTrainingPlanQuotaBar = document.getElementById("print-training-plan-quota-bar");
const printTrainingPlanTrend = document.getElementById("print-training-plan-trend");
const printTrainingPlanTopicsPlayer = document.getElementById("print-training-plan-topics-player");
const printTrainingPlanTopicsGk = document.getElementById("print-training-plan-topics-gk");
const printCheckinTrend = document.getElementById("print-checkin-trend");
const printReportTrend = document.getElementById("print-report-trend");
const printMatchCards = document.getElementById("print-match-cards");
const printMatchSummaryCards = document.getElementById("print-match-summary-cards");
const printMatchBody = document.getElementById("print-match-body");
const printInjuryCards = document.getElementById("print-injury-cards");
const printInjuryStats = document.getElementById("print-injury-stats");
const printInjurySummaryCards = document.getElementById("print-injury-summary-cards");
const printInjuryBody = document.getElementById("print-injury-body");

let currentPrintTeam = null;
let currentPrintAgeGroup = null;
let currentCoachRows = []; // แถวผลงานโค้ชที่รวมแล้ว (เรียงใหม่ได้ทันทีเมื่อเปลี่ยนตัวเลือก ไม่ต้องโหลดข้อมูลใหม่)

// ตัวเลือกส่วนที่จะพิมพ์ — จำไว้ในเครื่องนี้ ส่วนที่ไม่ได้ติ๊กซ่อนทั้งบนหน้าจอและในใบพิมพ์ (ซ่อนอย่างเดียว ข้อมูลยังโหลดชุดเดียวกัน)
const PRINT_OPTIONS_KEY = "footelligence-print-options";
const optionInput = (key) => document.getElementById(key === "byAge" ? "print-opt-by-age" : `print-opt-${key}`);
let printOptions = readPrintOptions(safeStorageGet());
function safeStorageGet() {
  try {
    return localStorage.getItem(PRINT_OPTIONS_KEY);
  } catch {
    return null;
  }
}
function applyPrintOptions() {
  const breaks = sectionPageBreaks(printOptions);
  for (const key of PRINT_SECTIONS) {
    const el = document.getElementById(`print-sec-${key}`);
    el?.classList.toggle("hidden", !printOptions[key]);
    el?.classList.toggle("print-page-section", breaks[key]); // หัวข้อแรกที่แสดงอยู่ติดกับหัวรายงาน ที่เหลือขึ้นหน้าใหม่
  }
  renderCoachSummary();
  // เลขหน้าหัวข้อตรงกับสารบัญ
  contentsFor(printOptions).forEach((c, i) => document.querySelectorAll(`[data-report-no="${c.key}"]`).forEach((el) => (el.textContent = String(i + 1))));
  // สารบัญหน้าแรก: เฉพาะหัวข้อที่เลือกพิมพ์
  document.getElementById("print-contents-list").innerHTML = contentsFor(printOptions)
    .map((c, i) => `<li><span class="report-contents-no">${i + 1}</span><span><strong>${escapeHtml(c.title)}</strong> <span class="report-contents-desc">— ${escapeHtml(c.desc)}</span></span></li>`)
    .join("");
}
for (const key of [...PRINT_SECTIONS, "byAge"]) {
  optionInput(key).checked = printOptions[key];
  optionInput(key).addEventListener("change", () => {
    printOptions = { ...printOptions, [key]: optionInput(key).checked };
    try {
      localStorage.setItem(PRINT_OPTIONS_KEY, JSON.stringify(printOptions));
    } catch {
      // จำค่าไม่ได้ (เช่น โหมดส่วนตัว) ก็ยังใช้ได้ตามปกติในครั้งนี้
    }
    applyPrintOptions();
  });
}

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.className = isError ? "text-sm text-red-600 no-print" : "text-sm text-slate-500 no-print";
}

function showAccessGate(message) {
  accessGateMessage.textContent = message;
  accessGate.classList.remove("hidden");
  printContent.classList.add("hidden");
  setStatus("");
}

printBtn.addEventListener("click", () => window.print());

printMonthLoadBtn.addEventListener("click", () => {
  if (!currentPrintTeam || !printMonthSelect.value) return;
  // อัปเดต hash ใน URL ด้วยเพื่อให้ลิงก์ที่แชร์/บันทึกไว้ชี้ไปที่เดือนที่กำลังดูอยู่จริง
  window.location.hash = `team=${encodeURIComponent(currentPrintTeam)}&ageGroup=${encodeURIComponent(currentPrintAgeGroup)}&month=${encodeURIComponent(printMonthSelect.value)}`;
  loadPrintSummary(currentPrintTeam, currentPrintAgeGroup, printMonthSelect.value);
});

// รายงานนี้เน้นการทำงานของโค้ช ข้อมูลรายบุคคลของนักกีฬามีเฉพาะนักกีฬาดีเด่นรุ่นละ 1 คนและรายชื่อที่บาดเจ็บ
// (ไม่ใช่ตารางนักกีฬาทุกคน) — ตัวเลขและ HTML ของแต่ละหัวข้ออยู่ใน print-report-model.js
// ชื่อทีมและเดือนที่มุมล่างซ้ายของทุกหน้าพิมพ์ (เลขหน้าอยู่มุมขวาใน print.html)
function setRunningFooter(text) {
  let style = document.querySelector("style[data-running-footer]");
  if (!style) {
    style = document.createElement("style");
    style.dataset.runningFooter = "";
    document.head.appendChild(style);
  }
  style.textContent = `@page { @bottom-left { content: ${JSON.stringify(text)}; font-size: 9pt; color: #555; } }`;
}

async function loadPrintSummary(team, ageGroup, month) {
  setStatus("กำลังโหลดข้อมูล...");
  currentPrintTeam = team;
  currentPrintAgeGroup = ageGroup;
  printMonthSelect.value = month;

  const monthLabel = new Date(`${month}-01T00:00:00`).toLocaleDateString("th-TH", { year: "numeric", month: "long" });
  const scopeText =
    ageGroup === "__ALL__" ? `ทีม ${team} — ทุกรุ่นอายุ — เดือน${monthLabel}` : `ทีม ${team} — รุ่นอายุ ${ageGroup} — เดือน${monthLabel}`;
  // ใบรายงานใช้สีประจำทีม (หัวเว็บ แถบหัวรายงาน หัวตาราง ไฮไลต์) — ทีมที่ไม่รู้จักใช้ธีมเริ่มต้นของระบบ
  applyTeamTheme(team);
  document.getElementById("print-team-logo").innerHTML = teamLogoImg(team, "report-logo-img");
  document.getElementById("print-team-name").textContent = team;
  document.getElementById("print-report-title").textContent = `รายงานผลประจำเดือน${monthLabel}`;
  printScopeLabel.textContent = ageGroup === "__ALL__" ? "ทุกรุ่นอายุ" : `รุ่นอายุ ${ageGroup}`;
  printGeneratedAt.textContent = `สร้างสรุปเมื่อ ${new Date().toLocaleString("th-TH", { dateStyle: "long", timeStyle: "short", timeZone: "Asia/Bangkok" })}`;
  document.title = `FOOTELLIGENCE DATA — สรุป ${scopeText}`;

  setRunningFooter(`${team} · ${monthLabel}`);

  await loadPrintExtras(team, ageGroup, month);
  applyPrintOptions();

  setStatus("โหลดข้อมูลสำเร็จ");
}

// กราฟแท่งซ้อน (stacked bar) แสดงสัดส่วนโค้ชที่ตรงเวลา/สาย/ไม่ได้ทำในแต่ละวัน — ความสูงรวมของทุกแท่งเท่ากันเสมอ
// (=จำนวนโค้ชทั้งหมดในขอบเขต) เพราะโค้ชแต่ละคนอยู่ในสถานะใดสถานะหนึ่งเสมอ กราฟนี้จึงแสดง "สัดส่วน" ที่เปลี่ยนไป
// ในแต่ละวัน ไม่ใช่ปริมาณรวม — ใช้ดูภาพรวมว่าช่วงไหนของเดือนทีมโค้ชทำงานดี/แย่กว่ากัน
// รับ dailyCounts เป็น array ของ {date, onTime, late, none} ตามลำดับวันที่ต้องการแสดง — ไม่จำเป็นต้องครบทุกวันที่
// ในเดือน (เช่นกราฟเช็คชื่อจะมีแค่วันที่มีวันฝึกซ้อมจริงเท่านั้น) label วันที่ดึงจากท้าย date string ของแต่ละ
// entry เองเสมอ ไม่ได้อิงตำแหน่ง index+1 = วันที่ กันป้ายวันที่เพี้ยนเมื่อข้อมูลไม่ครบทุกวัน
function buildCoachDailyTrendSvg(dailyCounts, totalCoaches, options = {}) {
  const noneLabel = options.noneLabel || "ยังไม่ส่ง";
  const verb = options.verb || "ส่ง";
  if (totalCoaches === 0 || dailyCounts.length === 0) {
    return '<p class="text-xs text-slate-400 text-center py-6">ไม่มีข้อมูลสำหรับแสดงกราฟ</p>';
  }
  const width = 760;
  const height = 170;
  const padTop = 8;
  const padBottom = 24;
  const padLeft = 26;
  const padRight = 8;
  const chartW = width - padLeft - padRight;
  const chartH = height - padTop - padBottom;
  const n = dailyCounts.length;
  const slotW = chartW / n;
  const barGap = slotW * 0.15;
  const barWidth = slotW - barGap;
  const maxY = totalCoaches;
  const baselineY = padTop + chartH;

  const gridLines = [0.5, 1]
    .map((frac) => {
      const y = padTop + chartH - frac * chartH;
      return `<line x1="${padLeft}" y1="${y.toFixed(1)}" x2="${width - padRight}" y2="${y.toFixed(1)}" stroke="#e2e8f0" stroke-width="1"/>
              <text x="${padLeft - 4}" y="${(y + 2.5).toFixed(1)}" font-size="7" fill="#94a3b8" text-anchor="end">${Math.round(frac * maxY)}</text>`;
    })
    .join("");

  const bars = dailyCounts
    .map((d, i) => {
      const x = padLeft + i * slotW + barGap / 2;
      let yCursor = baselineY;
      return [
        { count: d.onTime, color: "#10b981" },
        { count: d.late, color: "#f59e0b" },
        { count: d.none, color: "#cbd5e1" }
      ]
        .map((seg) => {
          if (seg.count <= 0) return "";
          const segH = (seg.count / maxY) * chartH;
          const y = yCursor - segH;
          yCursor = y;
          return `<rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barWidth.toFixed(1)}" height="${segH.toFixed(1)}" fill="${seg.color}"><title>${escapeHtml(d.date)}: ${verb}ตรงเวลา ${d.onTime} · ${verb}สาย ${d.late} · ${noneLabel} ${d.none}</title></rect>`;
        })
        .join("");
    })
    .join("");

  // ป้ายวันที่: เว้นระยะให้เหลือไม่เกิน ~10 ป้าย ไม่ว่า n จะมากหรือน้อย กันป้ายทับกันตอนมีหลายแท่ง
  const labelEvery = Math.max(1, Math.ceil(n / 10));
  const dayLabels = dailyCounts
    .map((d, i) => {
      if (i % labelEvery !== 0 && i !== n - 1) return "";
      const x = padLeft + i * slotW + slotW / 2;
      const dayText = (d.date || "").slice(-2).replace(/^0/, "");
      return `<text x="${x.toFixed(1)}" y="${height - 6}" font-size="7" fill="#64748b" text-anchor="middle">${dayText}</text>`;
    })
    .join("");

  return `
    <svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:${width}px; display:block; margin:0 auto;">
      ${gridLines}
      <line x1="${padLeft}" y1="${baselineY.toFixed(1)}" x2="${width - padRight}" y2="${baselineY.toFixed(1)}" stroke="#cbd5e1" stroke-width="1"/>
      ${bars}
      ${dayLabels}
    </svg>
    <div class="text-[10px] text-slate-500 flex flex-wrap justify-center gap-x-3 gap-y-1 mt-1">
      <span class="inline-flex items-center gap-1"><span class="inline-block w-2 h-2 rounded-full" style="background:#10b981"></span>${verb}ตรงเวลา</span>
      <span class="inline-flex items-center gap-1"><span class="inline-block w-2 h-2 rounded-full" style="background:#f59e0b"></span>${verb}สาย</span>
      <span class="inline-flex items-center gap-1"><span class="inline-block w-2 h-2 rounded-full" style="background:#cbd5e1"></span>${noneLabel}</span>
    </div>
  `;
}

// นับจำนวนครั้งที่แต่ละหัวข้อหลัก (mainPart) ถูกใช้ในแผนการฝึกซ้อม เรียงจากใช้บ่อยไปหาน้อย — ข้าม "-"/ว่างเปล่า
// (บางแผนของผู้รักษาประตูไม่ได้ระบุหัวข้อหลัก) เพราะไม่ใช่หัวข้อจริง นับรวมแล้วจะดูเหมือนหัวข้อยอดฮิตผิดๆ
function countPlanTopics(planList) {
  const counts = new Map();
  for (const p of planList) {
    const topic = (p.mainPart || "").trim();
    if (!topic || topic === "-") continue;
    counts.set(topic, (counts.get(topic) || 0) + 1);
  }
  return Array.from(counts.entries())
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
}

// กราฟแท่งแนวนอน 1 แท่งต่อ 1 หัวข้อ — เลือกแนวนอนเพราะชื่อหัวข้อฝึกซ้อมมักยาว (เช่น "Build up (Playing
// through high press)") ขึ้นป้ายแนวตั้งใต้แท่งจะอ่านไม่ออก
function buildTopicBarChartSvg(topics, color) {
  if (topics.length === 0) {
    return '<p class="text-xs text-slate-400 text-center py-4">ไม่มีข้อมูลหัวข้อการฝึกซ้อม</p>';
  }
  const rowH = 20;
  const padTop = 4;
  const padBottom = 4;
  const labelW = 175;
  const barAreaW = 230;
  const countW = 26;
  const width = labelW + barAreaW + countW;
  const height = padTop + padBottom + topics.length * rowH;
  const maxCount = Math.max(...topics.map((t) => t.count));

  const rows = topics
    .map((t, i) => {
      const y = padTop + i * rowH;
      const midY = (y + rowH / 2 + 3).toFixed(1);
      const barW = Math.max((t.count / maxCount) * barAreaW, 2);
      const label = t.topic.length > 32 ? `${t.topic.slice(0, 31)}…` : t.topic;
      return `
        <text x="${labelW - 6}" y="${midY}" font-size="9" fill="#334155" text-anchor="end">${escapeHtml(label)}<title>${escapeHtml(t.topic)}</title></text>
        <rect x="${labelW}" y="${(y + 3).toFixed(1)}" width="${barW.toFixed(1)}" height="${rowH - 8}" rx="2" fill="${color}"><title>${escapeHtml(t.topic)}: ${t.count} ครั้ง</title></rect>
        <text x="${(labelW + barW + 4).toFixed(1)}" y="${midY}" font-size="9" fill="#475569">${t.count}</text>`;
    })
    .join("");

  return `<svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:${width}px; display:block;">${rows}</svg>`;
}

// แถบสัดส่วนรวมทีมเดียวแบบ 100%-stacked แนวนอน แทนกราฟวงกลมเดิม — วงกลมกะสัดส่วนด้วยตาเปล่ายากเมื่อสัดส่วนเบ้มาก
// (เช่น 90% เป็นสถานะเดียว) แถบเทียบความยาวตรงๆ แม่นยำกว่า และย่อพื้นที่หน้าพิมพ์ลงได้มากกว่าวงกลม
function buildQuotaProportionBarHtml(totalOnTime, totalLate, totalMissing) {
  const total = totalOnTime + totalLate + totalMissing;
  if (total === 0) {
    return '<p class="text-xs text-slate-400 text-center py-4">ไม่มีข้อมูล</p>';
  }
  const width = 600;
  const height = 26;
  const segs = [
    { value: totalOnTime, color: "#10b981", label: "ตรงเวลา" },
    { value: totalLate, color: "#f59e0b", label: "สาย" },
    { value: totalMissing, color: "#cbd5e1", label: "ไม่ส่ง" }
  ];
  let x = 0;
  const rects = segs
    .map((s) => {
      if (s.value <= 0) return "";
      const w = (s.value / total) * width;
      const rect = `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${height}" fill="${s.color}"><title>${s.label}: ${s.value} (${Math.round((s.value / total) * 100)}%)</title></rect>`;
      x += w;
      return rect;
    })
    .join("");
  const legend = segs
    .map((s) => {
      const pct = Math.round((s.value / total) * 100);
      return `<span class="inline-flex items-center gap-1.5"><span class="inline-block w-2.5 h-2.5 rounded-full" style="background:${s.color}"></span>${s.label} ${pct}% (${s.value})</span>`;
    })
    .join("");

  // สำคัญ: ห้ามใส่ height="${height}" เป็น attribute ตายตัวคู่กับ width="100%" — สัดส่วนกล่อง SVG ที่ได้ (เต็ม
  // ความกว้าง container x สูงคงที่) จะไม่ตรงกับสัดส่วนของ viewBox แล้ว browser จะ letterbox (ย่อเนื้อหาให้พอดี
  // แล้ววางกึ่งกลาง) เหลือพื้นที่ว่าง 2 ข้างเป็นสีพื้นหลังของ div ครอบ ดูเหมือนแท่งสีเทาโผล่มาก่อน/หลังแท่งจริง
  // ทั้งที่โค้ดคำนวณตำแหน่งถูกต้อง (เจอบั๊กนี้จริงตอนทดสอบ) ใช้ style="max-width" แทนเพื่อให้สัดส่วนคงที่เสมอ
  return `
    <div style="border-radius:6px; overflow:hidden; background:#e2e8f0;">
      <svg viewBox="0 0 ${width} ${height}" width="100%" style="max-width:${width}px; display:block;">${rects}</svg>
    </div>
    <div class="text-xs text-slate-500 flex flex-wrap justify-center gap-x-4 gap-y-1.5 mt-3">${legend}</div>
  `;
}

// แถบสัดส่วนขนาดเล็กในแต่ละแถวของตาราง (ตรงเวลา/สาย/ไม่ส่ง เทียบกับเกณฑ์ที่ต้องส่งของโค้ชคนนั้น) แทนกราฟแท่งแยก
// รายโค้ชแบบเดิมที่เคยอยู่คนละที่กับตาราง — เห็นสัดส่วนพร้อมตัวเลขในแถวเดียวกันเลย ไม่ต้องสลับดูกราฟแยก
function buildInlineQuotaBarSvg(onTime, late, missing, quota) {
  const width = 120;
  const height = 10;
  const denom = Math.max(quota, onTime + late + missing, 1);
  const segs = [
    { value: onTime, color: "#10b981" },
    { value: late, color: "#f59e0b" },
    { value: missing, color: "#94a3b8" }
  ];
  let x = 0;
  const rects = segs
    .map((s) => {
      if (s.value <= 0) return "";
      const w = (s.value / denom) * width;
      const rect = `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${height}" fill="${s.color}"/>`;
      x += w;
      return rect;
    })
    .join("");
  return `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><rect x="0" y="0" width="${width}" height="${height}" rx="2" fill="#eef0ec"/>${rects}</svg>`;
}

// แถบผลต่างประตูวิ่งจากกึ่งกลาง (diverging bar) — เขียวไปทางขวาเมื่อได้มากกว่าเสีย แดงไปทางซ้ายเมื่อเสียมากกว่าได้
// เห็นทิศทาง "รุกดี/รับดี" ได้ทันทีโดยไม่ต้องคำนวณลบเลขเอง ความยาวแท่งเทียบกับ maxAbsDiff (ผลต่างที่มากที่สุด
// ในบรรดารุ่นอายุที่แสดง) เพื่อให้เทียบขนาดข้ามการ์ดกันได้
function buildGoalDiffBarSvg(diff, maxAbsDiff) {
  const cx = 120;
  const trackHalf = 90;
  const rawLen = maxAbsDiff > 0 ? (Math.abs(diff) / maxAbsDiff) * trackHalf : 0;
  const barLen = diff === 0 ? 0 : Math.max(rawLen, 2);
  const color = diff > 0 ? "#059669" : diff < 0 ? "#dc2626" : "#94a3b8";
  const diffText = diff > 0 ? `+${diff}` : `${diff}`;
  // ป้ายตัวเลขวางต่อท้ายปลายแท่งจริงเสมอ (ไม่ใช่ตำแหน่งคงที่ริมกรอบ) กันตัวเลขไปทับแท่งตอนแท่งยาวใกล้สุดทาง
  // (เคยเกิดจริง — ค่าผลต่างมากๆ ทำให้แท่งยาวจนป้ายเลข (สีเดียวกับแท่ง) ซ้อนทับแท่งจนตัวเลขบางส่วนมองไม่เห็น)
  const onRight = diff >= 0;
  const textX = onRight ? cx + barLen + 6 : cx - barLen - 6;
  const barX = onRight ? cx : cx - barLen;
  return `
    <svg viewBox="0 0 240 28" width="100%" style="max-width:240px; display:block;">
      <line x1="${cx}" y1="2" x2="${cx}" y2="24" stroke="#e2e8f0"/>
      ${barLen > 0 ? `<rect x="${barX.toFixed(1)}" y="9" width="${barLen.toFixed(1)}" height="10" rx="2" fill="${color}"><title>ผลต่างประตู: ${diffText}</title></rect>` : ""}
      <text x="${textX.toFixed(1)}" y="18.5" font-size="11" font-weight="700" fill="${color}" text-anchor="${onRight ? "start" : "end"}">${diffText}</text>
    </svg>`;
}

// การ์ดสรุปผลการแข่งขันแยกรายรุ่นอายุ (อัตราชนะ/สถิติชนะ-เสมอ-แพ้/ผลต่างประตู รวมไว้ในการ์ดเดียวต่อรุ่น) แทน
// กราฟแท่งแยก 2 กราฟแบบเดิม (ผลแพ้ชนะ + ประตูได้เสียคนละกราฟ ต้องลบเลขเองถึงจะรู้ผลต่าง) — ใช้เกณฑ์สีอัตราชนะ
// เดียวกับ badge ตารางอื่นในหน้านี้ (>=80% เขียว, >=50% เหลือง, ต่ำกว่านั้นแดง)
function buildMatchSummaryCardsHtml(matches) {
  if (matches.length === 0) {
    return '<p class="text-xs text-slate-400 text-center py-6">ไม่มีข้อมูลผลการแข่งขัน</p>';
  }
  const groups = new Map();
  for (const m of matches) {
    const ag = m.ageGroup || "ไม่ระบุรุ่น";
    if (!groups.has(ag)) groups.set(ag, { win: 0, draw: 0, loss: 0, for: 0, against: 0 });
    const g = groups.get(ag);
    if (m.result === "ชนะ") g.win += 1;
    else if (m.result === "เสมอ") g.draw += 1;
    else if (m.result === "แพ้") g.loss += 1;
    g.for += Number(m.scoreUs) || 0;
    g.against += Number(m.scoreThem) || 0;
  }
  const ageGroups = Array.from(groups.keys()).sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b));
  const maxAbsDiff = Math.max(1, ...ageGroups.map((ag) => Math.abs(groups.get(ag).for - groups.get(ag).against)));

  const cards = ageGroups
    .map((ag) => {
      const g = groups.get(ag);
      const total = g.win + g.draw + g.loss;
      const winRate = total > 0 ? Math.round((g.win / total) * 100) : 0;
      const badgeClass = winRate >= 80 ? "badge-success" : winRate >= 50 ? "badge-warning" : "badge-danger";
      const diff = g.for - g.against;
      return `
        <div class="card card-pad flex flex-col gap-2">
          <div class="flex items-baseline justify-between">
            <h4 class="font-semibold text-slate-800">${escapeHtml(ag)}</h4>
            <span class="text-xs text-slate-400">${total} นัด</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="badge ${badgeClass} text-base">${winRate}%</span>
            <span class="text-xs text-slate-500">อัตราชนะ</span>
          </div>
          <p class="text-xs text-slate-500">${g.win} ชนะ · ${g.draw} เสมอ · ${g.loss} แพ้</p>
          <div class="border-t border-slate-100 pt-2 mt-1">
            <p class="text-xs text-slate-400 mb-1">ผลต่างประตู (${g.for} ได้ / ${g.against} เสีย)</p>
            ${buildGoalDiffBarSvg(diff, maxAbsDiff)}
          </div>
        </div>`;
    })
    .join("");

  return `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${cards}</div>`;
}

// การ์ดสรุปอาการบาดเจ็บแยกรายรุ่นอายุ (จำนวนรวม/สัดส่วนความรุนแรง รวมไว้ในการ์ดเดียวต่อรุ่น) แทนกราฟแท่งกลุ่ม
// แบบเดิม — ใช้หลักการเดียวกับการ์ดผลการแข่งขันด้านบน (สีของแต่ละระดับความรุนแรงยังใช้สีเดิมของกราฟเก่าเพื่อความ
// ต่อเนื่อง) การ์ดที่มีเคส "รุนแรง" อย่างน้อย 1 รายจะมีขอบสีแดงเน้นให้สังเกตง่ายกว่าตัวเลขเฉยๆ
function buildInjurySummaryCardsHtml(injuries) {
  if (injuries.length === 0) {
    return '<p class="text-xs text-slate-400 text-center py-6">ไม่มีข้อมูลอาการบาดเจ็บ</p>';
  }
  const groups = new Map();
  for (const i of injuries) {
    const ag = i.ageGroup || "ไม่ระบุรุ่น";
    if (!groups.has(ag)) groups.set(ag, { mild: 0, moderate: 0, severe: 0 });
    const g = groups.get(ag);
    if (i.severity === "รุนแรง") g.severe += 1;
    else if (i.severity === "ปานกลาง") g.moderate += 1;
    else g.mild += 1;
  }
  const ageGroups = Array.from(groups.keys()).sort((a, b) => ageGroupNumber(a) - ageGroupNumber(b));

  const cards = ageGroups
    .map((ag) => {
      const g = groups.get(ag);
      const total = g.mild + g.moderate + g.severe;
      const cardBorder = g.severe > 0 ? "border: 1.5px solid #fecaca;" : "";
      const segs = [
        { value: g.mild, color: "#94a3b8" },
        { value: g.moderate, color: "#f59e0b" },
        { value: g.severe, color: "#ef4444" }
      ];
      let x = 0;
      const barWidth = 200;
      const rects = segs
        .map((s) => {
          if (s.value <= 0) return "";
          const w = (s.value / total) * barWidth;
          const rect = `<rect x="${x.toFixed(1)}" y="0" width="${w.toFixed(1)}" height="10" fill="${s.color}"/>`;
          x += w;
          return rect;
        })
        .join("");
      return `
        <div class="card card-pad flex flex-col gap-2" style="${cardBorder}">
          <div class="flex items-baseline justify-between">
            <h4 class="font-semibold text-slate-800">${escapeHtml(ag)}</h4>
            <span class="text-xs text-slate-400">${total} ราย</span>
          </div>
          <p class="text-xs text-slate-500">${g.mild} เล็กน้อย · ${g.moderate} ปานกลาง · ${g.severe} รุนแรง</p>
          <svg viewBox="0 0 ${barWidth} 10" width="100%" style="max-width:${barWidth}px; display:block;"><rect width="${barWidth}" height="10" rx="2" fill="#eef0ec"/>${rects}</svg>
        </div>`;
    })
    .join("");

  return `
    <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">${cards}</div>
    <div class="text-xs text-slate-500 flex flex-wrap justify-center gap-x-4 gap-y-1 mt-3">
      <span class="inline-flex items-center gap-1"><span class="inline-block w-2 h-2 rounded-full" style="background:#94a3b8"></span>เล็กน้อย</span>
      <span class="inline-flex items-center gap-1"><span class="inline-block w-2 h-2 rounded-full" style="background:#f59e0b"></span>ปานกลาง</span>
      <span class="inline-flex items-center gap-1"><span class="inline-block w-2 h-2 rounded-full" style="background:#ef4444"></span>รุนแรง</span>
    </div>
  `;
}

// สรุปแผนการฝึกซ้อม/ผลการแข่งขัน/อาการบาดเจ็บ ของทีม+เดือน+รุ่นอายุเดียวกับตารางผู้เล่นด้านบน — ให้สรุป
// สำหรับพิมพ์มีข้อมูลครบรูปแบบเดียวกับหน้า Dashboard
// ช่องหนึ่งของตารางผลงานโค้ช: ส่งจริง / ที่ต้องส่ง · ป้าย % ตรงเวลา + แถบสัดส่วน (ตรงเวลา/สาย/ยังไม่ส่ง)
function coachMetricCell(m, quota) {
  const pct = m.pct === null ? "-" : `${m.pct}%`;
  return `<div class="coach-metric"><span>${m.submitted} / ${quota}</span> <span class="badge badge-${pctTone(m.pct)}">${pct}</span></div>${buildInlineQuotaBarSvg(m.onTime, m.late, m.missing, quota)}`;
}

function renderCoachSummary() {
  if (!printCoachBody) return;
  if (currentCoachRows.length === 0) {
    printCoachBody.innerHTML = '<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">ไม่มีโค้ชในขอบเขตที่เลือก</td></tr>';
    return;
  }
  printCoachBody.innerHTML = sortCoachRows(currentCoachRows, printOptions.byAge)
    .map((r) => {
      const flags = r.flags.length ? r.flags.map((f) => `<span class="badge badge-${f.tone}">${escapeHtml(f.text)}</span>`).join(" ") : '<span class="badge badge-success">ครบถ้วน</span>';
      const complete = r.completePercent === null ? "-" : `${r.completePercent}%`;
      return `
        <tr>
          <td class="emphasis">${escapeHtml(r.coach.name ?? "-")}</td>
          <td>${escapeHtml((r.coach.ageGroups || []).join(", ") || "-")}</td>
          <td>${coachMetricCell(r.plan, r.quota)}</td>
          <td>${coachMetricCell(r.checkin, r.quota)}</td>
          <td>${coachMetricCell(r.report, r.quota)}</td>
          <td><span class="badge badge-${pctTone(r.completePercent)}">${complete}</span></td>
          <td>${flags}</td>
        </tr>`;
    })
    .join("");
  applyDataLabels(printCoachBody);
}

const docsOf = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

// ข้อมูลของทีมในเดือนเดียว (ใช้ทั้งเดือนที่รายงานและเดือนก่อนสำหรับเทียบ) — ดึงเฉพาะเดือนนั้นที่ query เลย
async function loadMonthData(team, month) {
  const { start, end } = monthDateRange(month);
  const byDate = (name) => getDocs(teamDateRangeQuery(name, team, start, end)).then(docsOf);
  const [sessions, attendance, plans, reports, matchReports, injuries, eventDocs] = await Promise.all([
    byDate("sessions"),
    byDate("attendance"),
    byDate("trainingPlans"),
    byDate("trainingReports"),
    byDate("matchReports"),
    byDate("injuryReports"),
    // Event ของเดือนนั้นใช้หักวันงดซ้อม (ดึงไม่สำเร็จ = นับตามปฏิทินไปก่อน และแจ้งในหมายเหตุเกณฑ์)
    getDocs(query(collection(db, "monthlyEvents"), where("team", "==", team), where("month", "==", month))).then(docsOf).catch((err) => (console.error(err), null))
  ]);
  return { sessions, attendance, plans, reports, matchReports, injuries, eventDocs: eventDocs ?? [], eventsFailed: eventDocs === null };
}

const orNull = (promise) => promise.catch((err) => (console.error(err), null));

async function loadPrintExtras(team, ageGroup, month) {
  const prevMonth = addMonthsToMonth(month, -1);
  const nextMonth = addMonthsToMonth(month, 1);
  const byTeamMonth = (name, m) => getDocs(query(collection(db, name), where("team", "==", team), where("month", "==", m))).then(docsOf);
  const [data, prevData, coachSnap, playersSnap, nextDocs, meetings, recapDocs] = await Promise.all([
    loadMonthData(team, month),
    orNull(loadMonthData(team, prevMonth)),
    getDocs(query(collection(db, "coaches"), where("team", "==", team), where("role", "==", "coach"))),
    getDocs(query(collection(db, "players"), where("team", "==", team))),
    orNull(byTeamMonth("monthlyEvents", nextMonth)),
    orNull(byTeamMonth("coachMeetings", month)),
    orNull(byTeamMonth("coachMeetingRecaps", month))
  ]);

  const teamCoaches = docsOf(coachSnap);
  const scopedCoaches = teamCoaches
    .filter((c) => ageGroup === "__ALL__" || (c.ageGroups || []).includes(ageGroup))
    .sort((a, b) => ageGroupSortKey(a.ageGroups) - ageGroupSortKey(b.ageGroups) || (a.name ?? "").localeCompare(b.name ?? ""));
  const coaches = reportedCoaches(scopedCoaches);
  const noAgeCount = scopedCoaches.length - coaches.length;
  const allPlayers = docsOf(playersSnap);
  const scopedPlayers = ageGroup === "__ALL__" ? allPlayers : allPlayers.filter((p) => p.ageGroup === ageGroup);
  const inScope = (list, key) => (ageGroup === "__ALL__" ? list : list.filter((x) => (key === "ageGroups" ? (x.ageGroups || []).includes(ageGroup) : x.ageGroup === ageGroup)));
  const today = todayBangkok();

  // ---------- ผลงานโค้ช ----------
  const scopedData = (d) => ({ ...d, plans: inScope(d.plans, "ageGroups") });
  const current = coachMonth({ team, month, coaches, players: scopedPlayers, data: scopedData(data), today });
  const previous = prevData ? coachMonth({ team, month: prevMonth, coaches, players: scopedPlayers, data: scopedData(prevData), today }) : null;
  currentCoachRows = current.rows;
  renderCoachSummary();

  const sum = (key) => current.rows.reduce((total, r) => total + r.plan[key], 0);
  printTrainingPlanQuotaBar.innerHTML = buildQuotaProportionBarHtml(sum("onTime"), sum("late"), sum("missing"));
  printTrainingPlanTrend.innerHTML = buildCoachDailyTrendSvg(current.daily.plan, coaches.length);
  printCheckinTrend.innerHTML = buildCoachDailyTrendSvg(current.daily.checkin, coaches.length, { noneLabel: "ยังไม่เช็คชื่อ", verb: "เช็คชื่อ" });
  printReportTrend.innerHTML = buildCoachDailyTrendSvg(current.daily.report, coaches.length, { noneLabel: "ยังไม่ส่งรายงาน" });

  const leaves = eventMonthStats(inScope(data.eventDocs.flatMap((d) => d.events || []), "ageGroups")).leaves;
  const deductions = quotaDeductions({ team, month, coaches, data, today });
  printQuotaDeductions.innerHTML = quotaDeductionsHtml(deductions);
  printQuotaNote.textContent = [
    `เกณฑ์ต้องส่ง = วันซ้อมตามปฏิทิน ${deductions.calendarDays} วัน หักเฉพาะรุ่นที่แจ้งแข่งหรือ Event งดซ้อม`,
    today.startsWith(month) ? `นับถึง ${new Date(`${today}T00:00:00`).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })}` : "",
    data.eventsFailed ? "โหลด Event ไม่สำเร็จ จึงยังไม่ได้หักวันงดซ้อมจาก Event" : `โค้ชลาเดือนนี้ ${leaves} ครั้ง`,
    noAgeCount ? `ไม่รวมโค้ชที่ยังไม่ระบุรุ่นอายุ ${noAgeCount} คน` : ""
  ]
    .filter(Boolean)
    .join(" · ");

  // แผนที่ชื่อโค้ชไม่ตรงกับโค้ชคนใดในทีมเลย (เช่น โค้ชถูกเปลี่ยนชื่อ/ส่งด้วยอีเมล) จะไม่ถูกนับในแถวโค้ชด้านบน —
  // แจ้งให้เห็นชัดใต้ตาราง แทนที่จะหายเงียบจนดูเหมือนโค้ชไม่ได้ส่ง
  const unmatchedPlans = inScope(data.plans, "ageGroups").filter((p) => !teamCoaches.some((tc) => isRecordOfCoach(p, tc)));
  const unmatchedNoteId = "print-training-plan-unmatched";
  document.getElementById(unmatchedNoteId)?.remove();
  if (unmatchedPlans.length > 0) {
    const byName = new Map();
    for (const p of unmatchedPlans) byName.set(p.coachName ?? "-", (byName.get(p.coachName ?? "-") || 0) + 1);
    const note = document.createElement("p");
    note.id = unmatchedNoteId;
    note.className = "text-sm text-amber-700 mt-2";
    note.textContent = `หมายเหตุ: มี ${unmatchedPlans.length} แผนที่ชื่อผู้ส่งไม่ตรงกับรายชื่อโค้ชในทีม (ไม่นับในตารางด้านบน): ${Array.from(
      byName,
      ([n, k]) => `${n} (${k})`
    ).join(", ")}`;
    printCoachBody.closest("table").insertAdjacentElement("afterend", note);
  }

  // หัวข้อการฝึกซ้อมที่ใช้ในเดือนนี้ แยกผู้เล่น/ผู้รักษาประตู (trainingType) — ไม่รวมประเภท "Circuit training"
  // เพราะไม่ใช่ทั้งฝั่งผู้เล่นหรือผู้รักษาประตูโดยเฉพาะ
  const plans = inScope(data.plans, "ageGroups");
  printTrainingPlanTopicsPlayer.innerHTML = buildTopicBarChartSvg(
    countPlanTopics(plans.filter((p) => p.trainingType === "Player")),
    TEAM_THEMES[team]?.accent ?? "#2563eb"
  );
  printTrainingPlanTopicsGk.innerHTML = buildTopicBarChartSvg(
    countPlanTopics(plans.filter((p) => p.trainingType === "Goalkeeper")),
    "#f59e0b"
  );

  // ---------- นักกีฬาดีเด่น / การประชุม ----------
  printAthletes.innerHTML = topAthletesHtml(topAthletes({ players: scopedPlayers, attendance: data.attendance, sessions: data.sessions, month }));
  applyTableLabels(printAthletes);
  printMeetings.innerHTML = meetingsHtml({
    meetings,
    recaps: recapDocs === null ? null : new Map(recapDocs.map((r) => [r.id, r])),
    today,
    coachIds: new Set(scopedCoaches.map((c) => c.id)),
    ageGroup
  });
  applyTableLabels(printMeetings);

  // ---------- รายงานผลการแข่งขัน ----------
  const matches = inScope(data.matchReports, "ageGroup");
  matches.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  printMatchCards.innerHTML =
    statCard("แข่งทั้งหมด", matches.length) +
    statCard("ชนะ", matches.filter((m) => m.result === "ชนะ").length) +
    statCard("แพ้", matches.filter((m) => m.result === "แพ้").length) +
    statCard("เสมอ", matches.filter((m) => m.result === "เสมอ").length);

  printMatchSummaryCards.innerHTML = buildMatchSummaryCardsHtml(matches);

  if (matches.length === 0) {
    printMatchBody.innerHTML =
      '<tr><td colspan="7" class="px-4 py-6 text-center text-slate-400">ยังไม่มีรายการแข่งขันในเดือนนี้</td></tr>';
  } else {
    printMatchBody.innerHTML = matches
      .map(
        (m) => `
        <tr>
          <td class="emphasis">${escapeHtml(m.date ?? "-")}</td>
          <td>${escapeHtml(m.ageGroup ?? "-")}</td>
          <td>${escapeHtml(m.opponent ?? "-")}</td>
          <td>${escapeHtml(m.competitionType ?? "-")}</td>
          <td>${matchResultBadge(m.result)}</td>
          <td class="emphasis">${m.scoreUs} - ${m.scoreThem}</td>
          <td>${escapeHtml(m.competition ?? "-")}</td>
        </tr>`
      )
      .join("");
    applyDataLabels(printMatchBody);
  }

  // ---------- รายงานอาการบาดเจ็บ ----------
  const injuries = inScope(data.injuries, "ageGroup");
  injuries.sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  printInjuryCards.innerHTML =
    statCard("รายการทั้งหมด", injuries.length) +
    statCard("ยังไม่หาย", injuries.filter((i) => i.status !== "หายแล้ว").length) +
    statCard("หายแล้ว", injuries.filter((i) => i.status === "หายแล้ว").length) +
    statCard("รุนแรง", injuries.filter((i) => i.severity === "รุนแรง").length);

  printInjuryStats.innerHTML = injuryStatsHtml(injuries);
  printInjurySummaryCards.innerHTML = buildInjurySummaryCardsHtml(injuries);

  if (injuries.length === 0) {
    printInjuryBody.innerHTML =
      '<tr><td colspan="6" class="px-4 py-6 text-center text-slate-400">ไม่มีรายงานอาการบาดเจ็บในเดือนนี้</td></tr>';
  } else {
    printInjuryBody.innerHTML = injuries
      .map(
        (inj) => `
        <tr>
          <td class="emphasis">${escapeHtml(inj.date ?? "-")}</td>
          <td class="emphasis">${escapeHtml(inj.playerName ?? "-")}</td>
          <td>${escapeHtml(inj.description ?? "-")}</td>
          <td>${injurySeverityBadge(inj.severity)}</td>
          <td>${injuryStatusBadge(inj.status)}</td>
          <td>${escapeHtml(inj.expectedReturn ?? "-")}</td>
        </tr>`
      )
      .join("");
    applyDataLabels(printInjuryBody);
  }

  // หัวข้อที่ไม่มีข้อมูลแสดงบรรทัดเดียว ไม่พิมพ์การ์ดเลข 0 กับตารางว่าง
  showEmpty("match", matches.length === 0);
  showEmpty("injury", injuries.length === 0);

  // ---------- Event เดือนถัดไป ----------
  const next = nextMonthEvents({ team, month: nextMonth, docs: nextDocs, coaches, ageGroup });
  printEventsTitle.textContent = `แผนเดือน${thaiMonth(nextMonth)}`;
  printEventBody.innerHTML = nextMonthHtml(next);
  applyTableLabels(printEventBody);

  // ---------- หน้าแรก: บทสรุป + ตัวเลขหลักเทียบเดือนก่อน + โค้ชที่ต้องติดตาม ----------
  const prevLabel = thaiMonth(prevMonth, "short");
  const prevInjuries = prevData ? inScope(prevData.injuries, "ageGroup").length : null;
  const open = injuries.filter((i) => i.status !== "หายแล้ว").length;
  const top = topAttention(current.rows, 3);
  printSummary.innerHTML = summaryHtml(
    summaryLines({
      completePct: current.completePct,
      prevCompletePct: previous?.completePct ?? null,
      planPct: current.kpi.planPct,
      prevLabel,
      attention: topAttention(current.rows, current.rows.length),
      injuriesOpen: open,
      next
    })
  );
  // ตัวเลข % ของทีมใช้สีตามเกณฑ์เดียวกับป้ายในตาราง (≥ 80 เขียว · 50–79 เหลือง · ต่ำกว่า 50 แดง)
  const kpiCard = (label, key) => {
    const value = current.kpi[key];
    return statCard(label, `<span class="kpi-${pctTone(value)}">${value === null ? "-" : `${value}%`}</span>${deltaHtml(value, previous?.kpi[key] ?? null, prevLabel)}`);
  };
  printKpiCards.innerHTML =
    kpiCard("แผนตรงเวลา", "planPct") +
    kpiCard("เช็คชื่อตรงเวลา", "checkinPct") +
    kpiCard("รายงานตรงเวลา", "reportPct") +
    statCard("บาดเจ็บรายงานใหม่", `${injuries.length}${deltaHtml(injuries.length, prevInjuries, prevLabel, { neutral: true })}`);
  printAttention.innerHTML = top.length
    ? top
        .map(
          (r, i) => `
        <div class="attention-row">
          <span class="attention-rank">${i + 1}</span>
          <div class="attention-main"><strong>${escapeHtml(r.coach.name ?? "-")}</strong> <span class="text-slate-500">${escapeHtml((r.coach.ageGroups || []).join(", ") || "-")}</span></div>
          <div class="attention-flags">${r.flags.map((f) => `<span class="badge badge-${f.tone}">${escapeHtml(f.text)}</span>`).join(" ")}</div>
          <span class="badge badge-${pctTone(r.completePercent)}">ครบทั้ง 3 · ${r.completePercent === null ? "-" : `${r.completePercent}%`}</span>
        </div>`
        )
        .join("")
    : '<p class="text-sm text-emerald-700">เดือนนี้ไม่มีโค้ชที่ต้องติดตาม — ทุกคนส่งงานครบและตรงเวลา</p>';
}

const thaiMonth = (month, style = "long") =>
  new Date(`${month}-01T00:00:00`).toLocaleDateString("th-TH", style === "long" ? { year: "numeric", month: "long" } : { month: "short" });

// ติดชื่อคอลัมน์ให้ทุกตารางในกล่อง (จอแคบแสดงเป็นการ์ด)
function applyTableLabels(container) {
  container.querySelectorAll("tbody").forEach((body) => applyDataLabels(body));
}

function showEmpty(kind, empty) {
  document.getElementById(`print-${kind}-empty`).classList.toggle("hidden", !empty);
  document.getElementById(`print-${kind}-detail`).classList.toggle("hidden", empty);
}

onAuthStateChanged(auth, async (user) => {
  const isCoachSession = !!user && !user.isAnonymous;
  if (!isCoachSession) {
    showAccessGate("ต้องเข้าสู่ระบบด้วยบัญชีผู้ดูแลระบบก่อน จึงจะสร้างสรุปสำหรับพิมพ์ได้");
    return;
  }

  try {
    const coachDoc = await getDoc(doc(db, "coaches", user.uid));
    const data = coachDoc.exists() ? coachDoc.data() : null;

    // ผู้ดูแลระบบ หรือทีมหลังบ้านที่ได้สิทธิ์ดู (อ่านอย่างเดียว) เท่านั้น
    const allowed = data && data.status === "approved" && (data.role === "admin" || (data.role === "staff" && staffCan(data.permissions, "view")));
    if (!allowed) {
      showAccessGate("หน้านี้ใช้ได้เฉพาะบัญชีผู้ดูแลระบบหรือทีมหลังบ้านที่ได้รับสิทธิ์ดูรายงานเท่านั้น");
      return;
    }

    // ใช้ URL hash (#team=...&ageGroup=...&month=...) แทน query string เพราะเซิร์ฟเวอร์ทดสอบในเครื่อง
    // (serve, clean-url) จะ redirect "print.html" ไปเป็น "print" และตัด query string ทิ้งระหว่างทาง
    // แต่ไม่ตัด hash — ใช้ได้ทั้งในเครื่องและบน Vercel เหมือนกัน
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const team = params.get("team");
    const ageGroup = params.get("ageGroup") || "__ALL__";
    const month = params.get("month") || thisMonthBangkok();

    if (!team) {
      showAccessGate("ไม่พบทีมที่ต้องการสรุป กรุณาเลือกทีมจากหน้าเช็คชื่ออีกครั้ง");
      return;
    }

    accessGate.classList.add("hidden");
    printContent.classList.remove("hidden");
    await loadPrintSummary(team, ageGroup, month);
  } catch (err) {
    console.error(err);
    setStatus("โหลดข้อมูลไม่สำเร็จ: " + err.message, true);
  }
});
