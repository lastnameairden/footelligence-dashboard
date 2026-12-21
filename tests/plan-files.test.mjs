import test from "node:test";
import assert from "node:assert/strict";
import { backfillChanges, describeUse, duplicateFields, duplicateSummary, otherUses, sha256Hex } from "../js/plan-files.js";
import { planDataHtml } from "../js/plan-report-data.js";

const ts = (iso) => ({ toDate: () => new Date(iso) });
const bytes = (text) => new TextEncoder().encode(text);

test("hash มาจากเนื้อหา ไม่ใช่ชื่อไฟล์", async () => {
  assert.equal(await sha256Hex(bytes("abc")), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.notEqual(await sha256Hex(bytes("abc")), await sha256Hex(bytes("abd")));
});

test("ไม่นับแผนที่กำลังแก้ว่าซ้ำกับตัวเอง · ต้นฉบับ = ส่งครั้งแรกสุด", () => {
  const uses = [
    { id: "b", team: "THAMMASATHIT", submittedAt: ts("2026-12-15T10:00:00+07:00") },
    { id: "a", team: "THAWEE SC", date: "2026-12-14", fileName: "w3.pdf", submittedAt: ts("2026-12-14T10:12:00+07:00") }
  ];
  assert.deepEqual(otherUses(uses, "a").map((u) => u.id), ["b"]);
  const fields = duplicateFields("h", otherUses(uses));
  assert.equal(fields.duplicateFile, true);
  assert.equal(fields.duplicateOf.team, "THAWEE SC");
  assert.match(describeUse(uses[1]), /14 ธ\.ค\. 2569.*ทีม THAWEE SC · ไฟล์ w3\.pdf/);
  assert.deepEqual(duplicateFields("h", []), { fileHash: "h", duplicateFile: false, duplicateOf: null });
  assert.deepEqual(duplicateFields(null, []), { fileHash: null, duplicateFile: false, duplicateOf: null });
});

test("ย้อนหลัง: ติดป้ายเฉพาะฉบับหลัง เติมเฉพาะฟิลด์ใหม่ ไม่แตะ updatedAt", () => {
  const plans = [
    { id: "late", team: "THAWEE SC", date: "2026-12-10", fileName: "x.pdf", fileUrl: "u", createdAt: ts("2026-12-10T09:00:00+07:00") },
    { id: "first", team: "THAWEE SC", date: "2026-12-03", fileName: "x.pdf", fileUrl: "u", createdAt: ts("2026-12-03T09:00:00+07:00") },
    { id: "new", team: "THAMMASATHIT", date: "2026-12-18", fileUrl: "u", fileHash: "h2", createdAt: ts("2026-12-18T09:00:00+07:00") },
    { id: "nofile", team: "THAWEE SC", date: "2026-12-11" }
  ];
  const { entries, updates } = backfillChanges(plans, new Map([["late", "h1"], ["first", "h1"]]));
  assert.deepEqual(entries.map((e) => e.planId), ["first", "late", "new"]); // แผนที่มี hash แล้วก็เติมดัชนีให้
  assert.deepEqual(updates.map((u) => u.id), ["first", "late"]);
  assert.deepEqual(updates[0].fields, { fileHash: "h1" });
  assert.equal(updates[1].fields.duplicateFile, true);
  assert.equal(updates[1].fields.duplicateOf.date, "2026-12-03");
  assert.ok(updates.every((u) => !("updatedAt" in u.fields) && !("createdAt" in u.fields)));
});

test("ตารางแผนแสดงป้ายไฟล์ซ้ำเฉพาะรายการที่ซ้ำ และ escape ชื่อไฟล์", () => {
  const duplicateOf = { team: "THAWEE SC", date: "2026-12-14", fileName: "<b>.pdf" };
  const html = planDataHtml([{ month: "2026-12", items: [{ id: "a", date: "2026-12-16", duplicateFile: true, duplicateOf }, { id: "b", date: "2026-12-17" }] }], {});
  assert.equal(html.split("ไฟล์ซ้ำ").length - 1, 1);
  assert.ok(html.includes("&lt;b&gt;.pdf") && !html.includes("<b>.pdf"));
  assert.match(duplicateSummary(duplicateOf), /ซ้ำกับ THAWEE SC · แผน 14 ธ\.ค\. 2569/);
});
