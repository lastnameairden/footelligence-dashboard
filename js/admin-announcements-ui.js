// หน้าแอดมิน "ประกาศถึงทีมหลังบ้าน": เขียนประกาศที่ทีมหลังบ้านเห็นที่ Home ของหน้าทีม (ตรรกะ/การ์ดอยู่ที่ staff-announcements.js)
import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { db } from "./firebase-init.js";
import { escapeHtml } from "./ui-utils.js";
import { announcementFoldHtml, sortAnnouncements, validateAnnouncement } from "./staff-announcements.js";

const el = (id) => document.getElementById(id);
let list = [];
let initialized = false;
let authorName = () => "ผู้ดูแลระบบ";

function setStatus(text, isError = false) {
  el("announce-status").textContent = text;
  el("announce-status").className = isError ? "text-sm text-red-600" : "text-sm text-slate-500";
}

let openIds = null; // ประกาศที่กางอยู่ (null = ยังไม่เคยวาด → กางอันล่าสุด)
let loaded = false; // โหลดซ้ำ (หลังประกาศ/ลบ) คงรายการเดิมไว้ หน้าจะได้ไม่เด้ง

function renderList() {
  el("announce-count").textContent = list.length ? `ประกาศทั้งหมด ${list.length} รายการ` : "";
  if (list.length === 0) {
    el("announce-list").innerHTML = '<p class="text-sm text-slate-400">ยังไม่มีประกาศ</p>';
    return;
  }
  if (!openIds) openIds = new Set([list[0].id]);
  el("announce-list").innerHTML = list.map((a) => announcementFoldHtml(a, { open: openIds.has(a.id) })).join("");
}

async function load() {
  try {
    const snap = await getDocs(query(collection(db, "staffAnnouncements"), orderBy("createdAt", "desc"), limit(50)));
    list = sortAnnouncements(snap.docs.map((d) => ({ id: d.id, ...d.data() })));
    loaded = true;
    renderList();
  } catch (err) {
    console.error(err);
    const message = `โหลดประกาศไม่สำเร็จ: ${err.message}`;
    if (loaded) setStatus(message, true);
    else el("announce-list").innerHTML = `<p class="text-sm text-red-600">${escapeHtml(message)}</p>`;
  }
}

function showForm(show) {
  el("announce-form").classList.toggle("hidden", !show);
  el("announce-new").setAttribute("aria-expanded", String(show));
  el("announce-new").textContent = show ? "ปิดฟอร์ม" : "+ เขียนประกาศ";
}

function init() {
  initialized = true;
  el("announce-new").addEventListener("click", () => {
    setStatus("");
    showForm(el("announce-form").classList.contains("hidden"));
  });
  // จำว่าอันไหนกางอยู่ (toggle ไม่ bubble จึงรับแบบ capture)
  el("announce-list").addEventListener("toggle", (e) => {
    const id = e.target.dataset?.announce;
    if (id && openIds) openIds[e.target.open ? "add" : "delete"](id);
  }, true);
  el("announce-submit").addEventListener("click", async () => {
    const { value, error } = validateAnnouncement({ title: el("announce-title").value, message: el("announce-message").value });
    if (error) return setStatus(error, true);
    el("announce-submit").disabled = true;
    try {
      setStatus("กำลังประกาศ...");
      await addDoc(collection(db, "staffAnnouncements"), { ...value, createdBy: authorName(), createdAt: serverTimestamp() });
      el("announce-title").value = "";
      el("announce-message").value = "";
      setStatus("ประกาศแล้ว — ทีมหลังบ้านเห็นที่ Home ของหน้าทีม");
      openIds = null; // กางประกาศใหม่ให้ตรวจดู
      await load();
    } catch (err) {
      console.error(err);
      setStatus("ประกาศไม่สำเร็จ: " + err.message, true);
    } finally {
      el("announce-submit").disabled = false;
    }
  });
  el("announce-list").addEventListener("click", async (e) => {
    const btn = e.target.closest("[data-announce-delete]");
    if (!btn) return;
    const a = list.find((x) => x.id === btn.dataset.announceDelete);
    if (!a || !confirm(`ลบประกาศ "${a.title}"?\nทีมหลังบ้านจะไม่เห็นประกาศนี้อีก`)) return;
    try {
      await deleteDoc(doc(db, "staffAnnouncements", a.id));
      setStatus("ลบประกาศแล้ว");
      await load();
    } catch (err) {
      console.error(err);
      setStatus("ลบไม่สำเร็จ: " + err.message, true);
    }
  });
}

export function openAdminAnnouncements(opts = {}) {
  if (opts.authorName) authorName = opts.authorName;
  if (!initialized) init();
  setStatus("");
  showForm(false);
  openIds = null;
  loaded = false;
  el("announce-count").textContent = "";
  el("announce-list").innerHTML = '<p class="text-sm text-slate-400">กำลังโหลด...</p>';
  return load();
}
