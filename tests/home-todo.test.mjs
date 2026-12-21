import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTodoItems, todoListHtml } from "../js/home-todo.js";

const note = { id: "n1", refLabel: "MASC 2/2569", message: "เริ่มรอบประเมิน", type: "masc_round", createdBy: "แอดมิน", postedAt: "23 พ.ย. 2569" };

test("buildTodoItems: order is Event → meeting tasks → unread notes; nothing pending → no items", () => {
  const items = buildTodoItems({
    event: { monthLabel: "ธันวาคม 2569", deadlineLabel: "25 พ.ย.", leftText: "เหลืออีก 2 วัน" },
    meetingTasks: [{ dateLabel: "19 พ.ย.", deadlineLabel: "28 พ.ย.", leftText: "เหลือ 5 วัน", overdue: false }],
    notes: [note]
  });
  assert.deepEqual(items.map((i) => i.key), ["event", "meeting-0", "note-n1"]);
  assert.deepEqual(buildTodoItems(), []);
});

test("buildTodoItems: Event and meeting wording", () => {
  const [ev, mt, od] = buildTodoItems({
    event: { monthLabel: "ธันวาคม 2569", deadlineLabel: "25 พ.ย.", leftText: "เหลืออีก 2 วัน" },
    meetingTasks: [
      { dateLabel: "19 พ.ย.", deadlineLabel: "28 พ.ย.", leftText: "เหลือ 5 วัน", overdue: false },
      { dateLabel: "5 พ.ย.", deadlineLabel: "28 พ.ย.", leftText: "เหลือ 5 วัน", overdue: true }
    ]
  });
  assert.equal(ev.title, "ยังไม่ได้แจ้ง Event ของเดือนธันวาคม 2569");
  assert.equal(ev.detail, "กรอกภายใน 25 พ.ย.");
  assert.deepEqual(ev.chip, { text: "เหลืออีก 2 วัน", tone: "warn" });
  assert.equal(mt.detail, "ยังไม่ส่ง · ส่งได้ถึง 28 พ.ย.");
  assert.deepEqual(mt.chip, { text: "เหลือ 5 วัน", tone: "warn" });
  assert.deepEqual(od.chip, { text: "เลยกำหนด", tone: "bad" });
  assert.deepEqual(mt.actions, [{ label: "ไปกรอกเลย →", go: "meeting" }]);
});

test("buildTodoItems: only MASC notes get a go-to-evaluate action; every note can be marked read", () => {
  const [masc, plain] = buildTodoItems({ notes: [note, { id: "n2", message: "ข้อความทั่วไป", type: "coach" }] });
  assert.deepEqual(masc.actions.map((a) => a.go ?? `read:${a.readId}`), ["masc", "read:n1"]);
  assert.deepEqual(plain.actions.map((a) => a.go ?? `read:${a.readId}`), ["read:n2"]);
  assert.equal(plain.title, "ข้อความจากผู้ดูแลระบบ");
  assert.match(plain.meta, /^จาก ผู้ดูแลระบบ/);
});

test("todoListHtml: nothing waiting = no box; otherwise a counted list with its buttons", () => {
  assert.equal(todoListHtml([]), "");
  const html = todoListHtml(buildTodoItems({ notes: [note, { id: "n2", message: "ทั่วไป" }] }));
  assert.match(html, /รออยู่ 2 เรื่อง/);
  assert.equal((html.match(/data-todo-read/g) || []).length, 2);
  assert.equal((html.match(/data-todo-go/g) || []).length, 1);
});

test("todoListHtml: escapes message text", () => {
  const html = todoListHtml(buildTodoItems({ notes: [{ id: "x", refLabel: "<b>a</b>", message: "<img src=x onerror=1>", type: "coach" }] }));
  assert.doesNotMatch(html, /<img|<b>/);
});
