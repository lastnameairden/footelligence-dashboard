// "เรื่องอื่นที่รออยู่" บนหน้า Home ของโค้ช — Event ประจำเดือน งานหลังประชุม และข้อความที่ยังไม่อ่าน เรียงเป็นรายการ
// ตรรกะล้วนๆ (สร้างรายการ + HTML) ไม่แตะ DOM/Firestore — การดึงข้อมูลและผูกปุ่มอยู่ที่ attendance.js
// งานประจำวัน (เช็คชื่อ/แผน/รายงาน) อยู่ที่ coach-home.js · เรื่องที่เสร็จแล้วไม่ถูกส่งเข้ามา

import { escapeHtml } from "./ui-utils.js";
import { icon } from "./icons.js";

// event = { monthLabel, deadlineLabel, leftText } หรือ null
// meetingTasks = [{ dateLabel, deadlineLabel, leftText, overdue }] · notes = [{ id, refLabel, message, type, createdBy, postedAt }] (ยังไม่อ่าน)
// ลำดับ: Event → งานหลังประชุม → ข้อความที่ยังไม่อ่าน
export function buildTodoItems({ event = null, meetingTasks = [], notes = [] } = {}) {
  const items = [];
  if (event) {
    items.push({
      key: "event",
      tone: "warning",
      icon: "trophy",
      title: `ยังไม่ได้แจ้ง Event ของเดือน${event.monthLabel}`,
      detail: `กรอกภายใน ${event.deadlineLabel} · ${event.leftText}`,
      meta: "",
      actions: [{ label: "ไปกรอกเลย →", go: "event" }]
    });
  }
  meetingTasks.forEach((t, i) => {
    items.push({
      key: `meeting-${i}`,
      tone: "warning",
      icon: "users",
      title: `งานหลังประชุมเมื่อ ${t.dateLabel}`,
      detail: `ยังไม่ส่ง · ${t.overdue ? "เลยกำหนดแล้ว" : t.leftText} (ส่งได้ถึง ${t.deadlineLabel})`,
      meta: "",
      actions: [{ label: "ไปกรอกเลย →", go: "meeting" }]
    });
  });
  for (const n of notes) {
    const actions = [];
    if (n.type === "masc_round") actions.push({ label: "ไปประเมิน →", go: "masc" });
    actions.push({ label: "อ่านแล้ว", readId: n.id });
    items.push({
      key: `note-${n.id}`,
      tone: "info",
      icon: "mail",
      title: n.refLabel || "ข้อความจากผู้ดูแลระบบ",
      detail: n.message || "-",
      meta: `จาก ${n.createdBy || "ผู้ดูแลระบบ"} • ${n.postedAt || "-"}`,
      actions
    });
  }
  return items;
}

function rowHtml(item) {
  const buttons = item.actions
    .map((a) =>
      a.readId !== undefined
        ? `<button type="button" class="btn btn-ghost btn-sm" data-todo-read="${escapeHtml(a.readId)}">อ่านแล้ว</button>`
        : `<button type="button" class="btn btn-secondary btn-sm" data-todo-go="${escapeHtml(a.go)}">${escapeHtml(a.label)}</button>`
    )
    .join("");
  return `<div class="coach-other coach-other-${item.tone}" data-todo-key="${escapeHtml(item.key)}">
    <span class="coach-other-icon">${icon(item.icon)}</span>
    <div class="coach-other-text">
      <p class="coach-other-title">${escapeHtml(item.title)}</p>
      <p class="coach-other-detail">${escapeHtml(item.detail)}</p>
      ${item.meta ? `<p class="coach-other-meta">${escapeHtml(item.meta)}</p>` : ""}
    </div>
    <div class="coach-other-actions">${buttons}</div>
  </div>`;
}

// ไม่มีเรื่องรอ = ไม่แสดงกล่องเลย (ความคืบหน้างานวันนี้อยู่ที่แถบทีมแล้ว)
export function todoListHtml(items) {
  if (items.length === 0) return "";
  return `<div class="card card-pad"><h3 class="section-title">เรื่องอื่นที่รออยู่ (${items.length})</h3>${items.map(rowHtml).join("")}</div>`;
}
