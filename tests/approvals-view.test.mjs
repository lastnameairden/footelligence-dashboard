import { test } from "node:test";
import assert from "node:assert/strict";
import { approvalCardHtml } from "../js/approvals-view.js";
import { announcementFoldHtml } from "../js/staff-announcements.js";

const options = { teams: ["THAWEE SC", "THAMMASATHIT"], permissions: [{ key: "view", label: "ดู" }, { key: "coaches", label: "โค้ช" }] };

test("คำขอลงทะเบียน: โค้ชเลือกทีมด้วยปุ่ม ปุ่มอนุมัติบอกทีมที่เลือก และชื่อถูก escape", () => {
  const request = { id: "r1", name: "<ก>", email: "a@example.com", role: "coach" };
  const none = approvalCardHtml(request, options);
  assert.match(none, /&lt;ก&gt;/);
  assert.match(none, /ไม่มีข้อมูลเวลา/);
  assert.doesNotMatch(none, /is-attended|อนุมัติเข้า/);
  const picked = approvalCardHtml(request, { ...options, team: "THAWEE SC" });
  assert.match(picked, /อนุมัติเข้า THAWEE SC/);
  assert.equal(picked.match(/is-attended/g).length, 1);
});

test("คำขอลงทะเบียน: ทีมหลังบ้านติ๊กสิทธิ์ (ไม่เลือกทีม) และจำที่ติ๊กไว้", () => {
  const html = approvalCardHtml({ id: "r2", name: "ข", role: "staff" }, { ...options, checked: new Set(["coaches"]) });
  assert.doesNotMatch(html, /data-approval-action="team"/);
  assert.match(html, /data-approval-perm="coaches" data-id="r2" checked/);
  assert.match(html, /data-approval-perm="view" data-id="r2" \/>/);
  assert.match(html, /อนุมัติ \+ บันทึกสิทธิ์/);
});

test("ประกาศ: กางเฉพาะอันที่กำหนด และข้อความถูก escape", () => {
  const a = { id: "n1", title: "หยุด<ซ้อม>", message: "บรรทัด", createdBy: "แอดมิน", createdAt: 1798000000000 };
  assert.match(announcementFoldHtml(a, { open: true }), /data-announce="n1" open>/);
  assert.match(announcementFoldHtml(a), /data-announce="n1">/);
  assert.match(announcementFoldHtml(a), /หยุด&lt;ซ้อม&gt;/);
  assert.match(announcementFoldHtml(a), /data-announce-delete="n1"/);
});
