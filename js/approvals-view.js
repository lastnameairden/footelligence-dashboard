// หน้า "คำขอลงทะเบียนรออนุมัติ" — HTML การ์ดรายคน (ตรรกะล้วน) · การอนุมัติ/ปฏิเสธอยู่ที่ attendance.js
import { escapeHtml } from "./ui-utils.js";
import { requestSentLabel } from "./registration.js";
import { icon } from "./icons.js";

const ROLE_BADGES = {
  admin: ["badge badge-info", "ผู้ดูแลระบบ"],
  executive: ["badge badge-neutral", "ผู้บริหารทีม"],
  staff: ["badge badge-warning", "ทีมหลังบ้าน"],
  coach: ["badge badge-success", "โค้ช"]
};

export function roleBadgeHtml(role) {
  const [badgeClass, text] = ROLE_BADGES[role] ?? ROLE_BADGES.coach;
  return `<span class="${badgeClass}">${text}</span>`;
}

// คำขอทีมหลังบ้าน: ติ๊กสิทธิ์รายข้อ (ไม่ผูกทีม) · บทบาทอื่น: เลือกทีมด้วยปุ่ม · team/checked = ที่เลือกค้างไว้
export function approvalCardHtml(request, { teams, permissions, team = "", checked = new Set() }, now = new Date()) {
  const id = escapeHtml(request.id);
  const sent = requestSentLabel(request.createdAt, now);
  const isStaff = request.role === "staff";
  let choice;
  if (isStaff) {
    const boxes = permissions.map(
      (p) => `<label class="approval-perm"><input type="checkbox" data-approval-perm="${escapeHtml(p.key)}" data-id="${id}"${checked.has(p.key) ? " checked" : ""} /> <span>${escapeHtml(p.label)}</span></label>`
    );
    choice = `<p class="meet-sub">เลือกสิทธิ์การใช้งาน</p><div class="space-y-1">${boxes.join("")}</div>`;
  } else {
    const buttons = teams.map((name) => {
      const buttonClass = name === team ? "is-attended" : "";
      return `<button type="button" class="${buttonClass}" data-approval-action="team" data-id="${id}" data-team="${escapeHtml(name)}" aria-pressed="${name === team}">${escapeHtml(name)}</button>`;
    });
    choice = `<p class="meet-sub">เลือกทีมที่สังกัด</p><div class="meet-seg">${buttons.join("")}</div>`;
  }
  const approveLabel = isStaff ? "อนุมัติ + บันทึกสิทธิ์" : team ? `อนุมัติเข้า ${team}` : "อนุมัติ";
  return `<div class="card card-pad space-y-3" data-approval-card="${id}">
      <div class="fitness-round-head">
        <div>
          <p class="meet-school">${escapeHtml(request.name ?? "-")} ${roleBadgeHtml(request.role)}</p>
          <p class="meet-sub">${escapeHtml(request.email ?? "-")}</p>
        </div>
        <p class="meet-sub">${sent ? `ส่งเมื่อ ${escapeHtml(sent.date)} · ${escapeHtml(sent.time)} · ${escapeHtml(sent.ago)}` : "ไม่มีข้อมูลเวลา"}</p>
      </div>
      <div class="approval-choice space-y-2">${choice}</div>
      <div class="window-foot">
        <button type="button" class="btn btn-success btn-sm" data-approval-action="approve" data-id="${id}">${icon("check")} ${escapeHtml(approveLabel)}</button>
        <button type="button" class="btn btn-danger-soft btn-sm" data-approval-action="reject" data-id="${id}">ปฏิเสธ</button>
      </div>
    </div>`;
}
