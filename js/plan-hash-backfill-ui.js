// ปุ่มของแอดมินหลัก: คำนวณ hash ย้อนหลังให้ไฟล์แผนเดิมของทุกทีม — ตรวจนับก่อน (ไม่เขียน) แล้วจึงสำรองและบันทึก
// ต้องดาวน์โหลดไฟล์จาก Storage ในเบราว์เซอร์ จึงต้องตั้ง CORS ของ bucket ไว้ก่อน (ดู storage-cors.json)
import { collection, doc, getDocs, setDoc, updateDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { db } from "./firebase-init.js";
import { escapeHtml, todayBangkok } from "./ui-utils.js";
import { backfillChanges, sha256Hex } from "./plan-files.js";

let pending = null; // ผลตรวจนับรอบล่าสุด { plans, hashes, changes }
let running = false;

const card = (body) => `<div class="card card-pad space-y-2">
  <p class="font-semibold text-slate-900">ตรวจไฟล์ซ้ำของแผนเก่า (ทุกทีม)</p>
  <p class="text-sm text-slate-500">คำนวณรหัสจากเนื้อหาไฟล์ที่เคยส่ง เพื่อให้การเตือนไฟล์ซ้ำเทียบกับไฟล์เก่าได้ ทำครั้งเดียวหลังเปิดใช้ (กดซ้ำได้)</p>
  ${body}
</div>`;
const startButton = '<button type="button" class="btn btn-secondary btn-sm" data-backfill-scan>ตรวจนับก่อน (ยังไม่เขียนข้อมูล)</button>';

async function scan(root) {
  const status = (text) => (root.innerHTML = card(`<p class="text-sm text-slate-600">${escapeHtml(text)}</p>`));
  status("กำลังโหลดรายการแผน...");
  const snap = await getDocs(collection(db, "trainingPlans"));
  const plans = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  const todo = plans.filter((p) => p.fileUrl && !p.fileHash);
  const hashes = new Map();
  const failed = [];
  for (const [i, plan] of todo.entries()) {
    status(`กำลังอ่านไฟล์ ${i + 1}/${todo.length} (อย่าปิดหน้านี้)`);
    try {
      const res = await fetch(plan.fileUrl);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      hashes.set(plan.id, await sha256Hex(await res.arrayBuffer()));
    } catch (err) {
      console.warn("อ่านไฟล์ไม่สำเร็จ", plan.id, err);
      failed.push(plan);
    }
  }
  const changes = backfillChanges(plans, hashes);
  pending = { plans, changes };
  const duplicates = changes.updates.filter((u) => u.fields.duplicateFile).length;
  const corsHint = todo.length > 0 && hashes.size === 0 ? '<p class="text-sm text-red-600">อ่านไฟล์ไม่ได้เลย — ตรวจว่าตั้งค่า CORS ของ Storage แล้ว</p>' : "";
  const failedList = failed.length
    ? `<p class="text-sm text-red-600">อ่านไม่ได้ ${failed.length} ไฟล์: ${escapeHtml(failed.slice(0, 5).map((p) => `${p.team} ${p.date}`).join(", "))}${failed.length > 5 ? " ..." : ""}</p>`
    : "";
  root.innerHTML = card(`<p class="text-sm text-slate-700">แผนทั้งหมด ${plans.length} · อ่านไฟล์เก่าได้ ${hashes.size}/${todo.length} · จะติดป้าย "ไฟล์ซ้ำ" ${duplicates} รายการ</p>
    ${corsHint}${failedList}
    <div class="flex flex-wrap gap-2">
      ${changes.entries.length ? '<button type="button" class="btn btn-primary btn-sm" data-backfill-save>ดาวน์โหลดไฟล์สำรอง แล้วบันทึก</button>' : ""}
      ${startButton}
    </div>`);
}

function downloadBackup({ plans, changes }) {
  const ids = new Set(changes.updates.map((u) => u.id));
  const blob = new Blob([JSON.stringify(plans.filter((p) => ids.has(p.id)), null, 2)], { type: "application/json" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `training-plans-backup-${todayBangkok()}.json`;
  link.click();
  URL.revokeObjectURL(link.href);
}

async function save(root, onDone) {
  const { changes } = pending;
  downloadBackup(pending);
  const status = (text) => (root.innerHTML = card(`<p class="text-sm text-slate-600">${escapeHtml(text)}</p>`));
  for (const [i, u] of changes.updates.entries()) {
    status(`กำลังบันทึกแผน ${i + 1}/${changes.updates.length}`);
    await updateDoc(doc(db, "trainingPlans", u.id), u.fields); // เติมเฉพาะฟิลด์ใหม่ ไม่แตะ updatedAt
  }
  for (const [i, e] of changes.entries.entries()) {
    status(`กำลังบันทึกดัชนีไฟล์ ${i + 1}/${changes.entries.length}`);
    await setDoc(doc(db, "planFileHashes", e.hash, "uses", e.planId), e.use, { merge: true });
  }
  pending = null;
  root.innerHTML = card(`<p class="text-sm text-emerald-600">บันทึกแล้ว ${changes.updates.length} แผน · ดัชนี ${changes.entries.length} ไฟล์</p>${startButton}`);
  onDone?.();
}

export function initPlanHashBackfill(root, { onDone } = {}) {
  root.innerHTML = card(startButton);
  root.addEventListener("click", async (e) => {
    const action = e.target.closest("[data-backfill-scan]") ? "scan" : e.target.closest("[data-backfill-save]") ? "save" : null;
    if (!action || running) return;
    running = true;
    try {
      if (action === "scan") await scan(root);
      else await save(root, onDone);
    } catch (err) {
      console.error(err);
      root.innerHTML = card(`<p class="text-sm text-red-600">ไม่สำเร็จ: ${escapeHtml(err.message)}</p>${startButton}`);
    } finally {
      running = false;
    }
  });
}
