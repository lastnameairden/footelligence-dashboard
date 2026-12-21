// ไฟล์แผนการฝึกซ้อมซ้ำ (เทียบจากเนื้อหาไฟล์ด้วย SHA-256) — ตรรกะล้วนๆ ไม่พึ่ง DOM/Firebase เทสต์ใน Node ได้
//   trainingPlans: fileHash, duplicateFile, duplicateOf { team, date, fileName, submittedAt }
//   ดัชนี: planFileHashes/{hash}/uses/{planId} { team, date, fileName, coachName, submittedAt } — อ่านได้เมื่อรู้ hash เท่านั้น
// จับได้เฉพาะไฟล์ที่เหมือนกันทุกไบต์ (รูปที่ถูกบีบอัดใหม่หรือ PDF ที่บันทึกใหม่จะได้ hash คนละค่า)

export async function sha256Hex(buffer) {
  const digest = await globalThis.crypto.subtle.digest("SHA-256", buffer);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const millis = (ts) => (typeof ts?.toDate === "function" ? ts.toDate().getTime() : 0);

// การส่งครั้งอื่นที่ใช้ไฟล์เดียวกัน (ไม่นับแผนที่กำลังแก้) เรียงจากครั้งแรกสุด
export function otherUses(uses, planId = null) {
  return uses.filter((u) => u.id !== planId).sort((a, b) => millis(a.submittedAt) - millis(b.submittedAt));
}

const pickOriginal = (u) => ({ team: u.team ?? null, date: u.date ?? null, fileName: u.fileName ?? null, submittedAt: u.submittedAt ?? null });

// ฟิลด์ที่เก็บกับแผนเมื่อแนบไฟล์ใหม่
export function duplicateFields(hash, uses) {
  const duplicate = Boolean(hash) && uses.length > 0;
  return { fileHash: hash ?? null, duplicateFile: duplicate, duplicateOf: duplicate ? pickOriginal(uses[0]) : null };
}

const thaiDate = (date) =>
  /^\d{4}-\d{2}-\d{2}$/.test(date ?? "") ? new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`)) : "-";
const thaiDateTime = (ts) =>
  millis(ts) ? new Intl.DateTimeFormat("th-TH", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Bangkok" }).format(new Date(millis(ts))) : "-";

// ข้อความเตือนก่อนส่ง: เคยส่งเมื่อไร ทีมไหน ชื่อไฟล์อะไร
export function describeUse(u) {
  return `ส่งเมื่อ ${thaiDateTime(u.submittedAt)} · ทีม ${u.team ?? "-"} · ไฟล์ ${u.fileName ?? "-"} (แผนของวันที่ ${thaiDate(u.date)})`;
}

export function duplicateSummary(original) {
  if (!original) return "";
  return `ซ้ำกับ ${original.team ?? "-"} · แผน ${thaiDate(original.date)} · ${original.fileName ?? "-"}`;
}

export const useFromPlan = (p) => ({
  team: p.team ?? null,
  date: p.date ?? null,
  fileName: p.fileName ?? null,
  coachName: p.coachName ?? null,
  submittedAt: p.createdAt ?? p.updatedAt ?? null
});

// คำนวณย้อนหลัง: plans = แผนทั้งหมด, hashes = Map planId → hash ที่เพิ่งคำนวณ
// คืน { entries: ดัชนีของทุกแผนที่มี hash, updates: ฟิลด์ที่ต้องเติมในแผน } — ฉบับแรกสุดของแต่ละไฟล์คือต้นฉบับ
// ไม่แตะ updatedAt (ใช้ตัดสินว่าส่งตรงเวลาหรือสาย) และไม่ลบป้ายที่ติดไว้แล้ว
export function backfillChanges(plans, hashes) {
  const known = plans
    .map((p) => ({ plan: p, hash: p.fileHash || hashes.get(p.id) || null }))
    .filter((x) => x.hash)
    .sort((a, b) => millis(useFromPlan(a.plan).submittedAt) - millis(useFromPlan(b.plan).submittedAt) || String(a.plan.date).localeCompare(String(b.plan.date)) || a.plan.id.localeCompare(b.plan.id));
  const originals = new Map();
  const entries = [];
  const updates = [];
  for (const { plan, hash } of known) {
    const original = originals.get(hash);
    if (!original) originals.set(hash, plan);
    const fields = {};
    if (!plan.fileHash) fields.fileHash = hash;
    if (original && plan.duplicateFile !== true) Object.assign(fields, { duplicateFile: true, duplicateOf: pickOriginal(useFromPlan(original)) });
    if (Object.keys(fields).length > 0) updates.push({ id: plan.id, fields });
    entries.push({ planId: plan.id, hash, use: useFromPlan(plan) });
  }
  return { entries, updates };
}
