// หน้า Training Library: ผูก DOM + Firestore + Storage (ตรรกะ/HTML อยู่ที่ training-library.js, ตัวดึงภาพอยู่ที่ pdf-images.js)
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { getDownloadURL, ref as storageRef, uploadBytes } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-storage.js";
import { auth, db, storage } from "./firebase-init.js";
import { extractPdfImages } from "./pdf-images.js";
import { escapeHtml, todayBangkok } from "./ui-utils.js";
import { bracketsForAges, draftHtml, entryId, findEntry, guessFromFileName, libraryHtml, planRoundHint, roundFor, roundFormHtml, uploadFormHtml, validateEntry } from "./training-library.js";

const CACHE_CONTROL = "public,max-age=31536000";

let data = null; // { entries, starts }
let loading = null;
let view = { bracket: null, week: undefined, ages: [], canSubmit: true, isAdmin: false };
let drafts = [];
let onSubmitPlan = () => {};
const wired = new WeakSet();

async function fetchData() {
  const [entries, settings] = await Promise.all([
    getDocs(collection(db, "trainingLibrary")),
    getDoc(doc(db, "curriculumSettings", "phases")).catch((err) => (console.warn("อ่านวันเริ่มรอบไม่สำเร็จ:", err), null))
  ]);
  return { entries: entries.docs.map((d) => ({ id: d.id, ...d.data() })), starts: settings?.exists() ? settings.data().starts || {} : {} };
}

// อ่านครั้งเดียวต่อการเปิดหน้าเว็บ (fresh = อ่านใหม่) — ล้มเหลวไม่จำค่าไว้ เรียกครั้งหน้าลองใหม่
function load({ fresh = false } = {}) {
  if (data && !fresh) return Promise.resolve(data);
  loading ??= fetchData()
    .then((result) => (data = result))
    .finally(() => (loading = null));
  return loading;
}

// หัวข้อของรอบสำหรับฟอร์มส่งแผน — อ่านคลังไม่ได้ (เช่น ยังไม่เผยแพร่ rules) ต้องไม่ทำให้ส่งแผนไม่ได้
export async function getPlanRoundHint({ date, ageGroups }) {
  if (!date || !ageGroups?.length) return null;
  try {
    const { entries, starts } = await load();
    return planRoundHint({ date, ageGroups, starts, entries });
  } catch (err) {
    console.warn("อ่านคลังแผนกลางไม่สำเร็จ:", err);
    return null;
  }
}

const part = (root, name) => root.querySelector(`[data-lib="${name}"]`);
function setStatus(el, text, isError = false) {
  if (!el) return;
  el.textContent = text;
  el.classList.toggle("is-error", isError);
}

function renderView(root) {
  const brackets = bracketsForAges(view.ages);
  if (!brackets.includes(view.bracket)) view.bracket = brackets[0];
  const round = roundFor(todayBangkok(), data.starts);
  // ครั้งแรกของช่วงอายุ: เปิดสัปดาห์ปัจจุบัน ไม่มีไฟล์/ยังไม่มีรอบ = สัปดาห์แรกที่มีไฟล์
  if (view.week === undefined) {
    const current = round?.state === "running" && findEntry(data.entries, view.bracket, round.week) ? round.week : null;
    const first = data.entries.filter((e) => e.bracket === view.bracket).map((e) => Number(e.week)).sort((a, b) => a - b)[0] ?? null;
    view.week = current ?? first;
  }
  part(root, "view").innerHTML = libraryHtml({ entries: data.entries, brackets, bracket: view.bracket, openWeek: view.week, round, canSubmit: view.canSubmit, canDelete: view.isAdmin });
}

async function refresh(root, { fresh = false } = {}) {
  try {
    await load({ fresh });
    renderView(root);
  } catch (err) {
    console.error(err);
    part(root, "view").innerHTML = `<p class="library-status is-error">โหลดคลังแผนกลางไม่สำเร็จ: ${escapeHtml(err.message)}</p>`;
  }
}

// ---------- คัดลอก/บันทึกภาพ ----------
const fetchImage = async (url) => {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`ดาวน์โหลดภาพไม่สำเร็จ (${res.status})`);
  return res.blob();
};
const MANUAL_HINT = "คลิกขวา (มือถือ: กดค้าง) ที่ภาพ แล้วเลือกคัดลอกหรือบันทึกภาพ";

async function copyImage(url, status) {
  try {
    // ส่ง Promise เข้า ClipboardItem เพื่อให้ Safari ยอมรับว่ายังอยู่ในจังหวะคลิกของผู้ใช้
    await navigator.clipboard.write([new ClipboardItem({ "image/png": fetchImage(url) })]);
    setStatus(status, "คัดลอกภาพแล้ว นำไปวางใน logbook ได้เลย");
  } catch (err) {
    console.warn("คัดลอกภาพไม่สำเร็จ:", err);
    setStatus(status, `คัดลอกอัตโนมัติไม่ได้ — ${MANUAL_HINT}`, true);
  }
}

async function saveImage(url, name, status) {
  try {
    const href = URL.createObjectURL(await fetchImage(url));
    const a = document.createElement("a");
    a.href = href;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 10000);
    setStatus(status, `บันทึกภาพ ${name} แล้ว`);
  } catch (err) {
    console.warn("บันทึกภาพไม่สำเร็จ:", err);
    setStatus(status, `บันทึกอัตโนมัติไม่ได้ — ${MANUAL_HINT}`, true);
  }
}

// ---------- อัปโหลด (แอดมิน) ----------
async function toPng(image) {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (image.type === "jpeg") ctx.drawImage(await createImageBitmap(new Blob([image.data], { type: "image/jpeg" })), 0, 0);
  else ctx.putImageData(new ImageData(image.data, image.width, image.height), 0, 0);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("สร้างภาพไม่สำเร็จ"))), "image/png"));
}

async function readDraft(file) {
  const draft = { file, fileName: file.name, ...guessFromFileName(file.name), images: [], skipped: 0, error: "" };
  try {
    const result = await extractPdfImages(new Uint8Array(await file.arrayBuffer()));
    draft.skipped = result.skipped;
    for (const image of result.images) {
      const blob = await toPng(image);
      draft.images.push({ page: image.page, width: image.width, height: image.height, blob, preview: URL.createObjectURL(blob), use: true });
    }
  } catch (err) {
    console.error(err);
    draft.error = `อ่านไฟล์ไม่สำเร็จ: ${err.message}`;
  }
  return draft;
}

function renderDrafts(root) {
  const box = root.querySelector("[data-library-drafts]");
  if (box) box.innerHTML = drafts.map((d, i) => (d ? draftHtml(d, i) : "")).join("");
}

async function readFiles(root, input) {
  const files = [...input.files];
  input.value = "";
  const box = root.querySelector("[data-library-drafts]");
  for (const [i, file] of files.entries()) {
    box.insertAdjacentHTML("beforeend", `<p class="library-status" data-reading>กำลังอ่าน ${escapeHtml(file.name)} (${i + 1}/${files.length})...</p>`);
    drafts.push(await readDraft(file));
    renderDrafts(root);
  }
}

async function upload(path, blob, contentType) {
  const ref = storageRef(storage, path);
  await uploadBytes(ref, blob, { contentType, cacheControl: CACHE_CONTROL });
  return getDownloadURL(ref);
}

async function publishDraft(root, index, button) {
  const draft = drafts[index];
  const status = button.closest("[data-draft]").querySelector("[data-draft-status]");
  const week = Number(draft.week);
  const errors = validateEntry({ bracket: draft.bracket, week, topic: draft.topic, size: draft.file.size });
  if (errors.length) return setStatus(status, errors.join(" · "), true);
  button.disabled = true;
  try {
    await load({ fresh: true });
    const id = entryId(draft.bracket, week);
    if (findEntry(data.entries, draft.bracket, week) && !window.confirm(`มีแผน ${draft.bracket} สัปดาห์ ${week} อยู่แล้ว แทนที่ด้วยไฟล์นี้?`)) return;
    const folder = `trainingLibrary/${id}/${Date.now()}`;
    setStatus(status, "กำลังอัปโหลด PDF...");
    const pdfPath = `${folder}/plan.pdf`;
    const pdfUrl = await upload(pdfPath, draft.file, "application/pdf");
    const chosen = draft.images.filter((img) => img.use);
    const images = [];
    for (const [i, img] of chosen.entries()) {
      setStatus(status, `กำลังอัปโหลดภาพ ${i + 1}/${chosen.length}...`);
      const path = `${folder}/p${img.page}-${i + 1}.png`;
      images.push({ url: await upload(path, img.blob, "image/png"), path, page: img.page, width: img.width, height: img.height });
    }
    await setDoc(doc(db, "trainingLibrary", id), {
      bracket: draft.bracket,
      week,
      topic: draft.topic.trim(),
      fileName: draft.fileName,
      pdfUrl,
      pdfPath,
      images,
      createdAt: serverTimestamp(),
      createdBy: auth.currentUser?.uid ?? null
    });
    for (const img of draft.images) URL.revokeObjectURL(img.preview);
    drafts[index] = null; // เว้นช่องไว้ ลำดับของการ์ดอื่นไม่เลื่อน
    renderDrafts(root);
    view = { ...view, bracket: draft.bracket, week };
    await refresh(root, { fresh: true });
    setStatus(part(root, "status"), `เผยแพร่ ${draft.bracket} สัปดาห์ ${week} แล้ว`);
  } catch (err) {
    console.error(err);
    setStatus(status, `อัปโหลดไม่สำเร็จ: ${err.message}`, true);
  } finally {
    button.disabled = false;
  }
}

async function saveStarts(root) {
  const status = root.querySelector("[data-library-starts-status]");
  const starts = {};
  for (const input of root.querySelectorAll("[data-library-start]")) if (input.value) starts[input.dataset.libraryStart] = input.value;
  const dates = Object.keys(starts).sort().map((k) => starts[k]);
  if (dates.some((d, i) => i > 0 && d <= dates[i - 1])) return setStatus(status, "วันเริ่มของรอบถัดไปต้องอยู่หลังรอบก่อนหน้า", true);
  try {
    await setDoc(doc(db, "curriculumSettings", "phases"), { starts, updatedAt: serverTimestamp(), updatedBy: auth.currentUser?.uid ?? null });
    await refresh(root, { fresh: true });
    setStatus(status, "บันทึกแล้ว");
  } catch (err) {
    console.error(err);
    setStatus(status, `บันทึกไม่สำเร็จ: ${err.message}`, true);
  }
}

async function removeEntry(root, id) {
  if (!window.confirm(`นำ ${id.replace("_w", " สัปดาห์ ")} ออกจากคลัง? โค้ชจะไม่เห็นอีก (ไฟล์ยังเก็บไว้ในที่เก็บไฟล์)`)) return;
  try {
    await deleteDoc(doc(db, "trainingLibrary", id));
    await refresh(root, { fresh: true });
    setStatus(part(root, "status"), "นำออกแล้ว");
  } catch (err) {
    console.error(err);
    setStatus(part(root, "status"), `ลบไม่สำเร็จ: ${err.message}`, true);
  }
}

function wire(root) {
  wired.add(root);
  root.addEventListener("click", (e) => {
    const hit = (sel) => e.target.closest(sel);
    const status = part(root, "status");
    let el;
    if ((el = hit("[data-library-bracket]"))) {
      view = { ...view, bracket: el.dataset.libraryBracket, week: undefined };
      renderView(root);
    } else if ((el = hit("[data-library-week]"))) {
      const week = Number(el.dataset.libraryWeek);
      view.week = view.week === week ? null : week;
      renderView(root);
    } else if ((el = hit("[data-library-copy]"))) copyImage(el.dataset.libraryCopy, status);
    else if ((el = hit("[data-library-save]"))) saveImage(el.dataset.librarySave, el.dataset.name, status);
    else if (hit("[data-library-submit]")) onSubmitPlan();
    else if ((el = hit("[data-library-delete]"))) removeEntry(root, el.dataset.libraryDelete);
    else if (hit("[data-library-save-starts]")) saveStarts(root);
    else if ((el = hit("[data-draft-publish]"))) publishDraft(root, Number(el.dataset.draftPublish), el);
  });
  root.addEventListener("change", (e) => {
    if (e.target.matches("[data-library-files]")) return readFiles(root, e.target);
    const draft = drafts[e.target.closest("[data-draft]")?.dataset.draft];
    if (!draft) return;
    if (e.target.dataset.draftField) draft[e.target.dataset.draftField] = e.target.value;
    else if (e.target.dataset.draftImage !== undefined) draft.images[Number(e.target.dataset.draftImage)].use = e.target.checked;
  });
}

// ages = รุ่นที่ผู้ใช้ดูแล ([] = ทุกช่วง) · isAdmin = แสดงส่วนอัปโหลด/ตั้งวันเริ่มรอบ/ลบ · open = { bracket, week } เปิดสัปดาห์ที่ระบุ
export async function showTrainingLibrary(root, { ages = [], isAdmin = false, canSubmit = true, open = null, onSubmit }) {
  onSubmitPlan = onSubmit || onSubmitPlan;
  if (!wired.has(root)) {
    root.innerHTML = '<div data-lib="view"><p class="library-status">กำลังโหลด...</p></div><p class="library-status" data-lib="status" role="status"></p><div data-lib="admin"></div>';
    wire(root);
  }
  view = { ...view, ages, isAdmin, canSubmit, week: undefined, ...(open ? { bracket: open.bracket, week: open.week } : {}) };
  setStatus(part(root, "status"), "");
  const admin = part(root, "admin");
  if (!isAdmin) admin.innerHTML = "";
  await refresh(root, { fresh: true });
  if (isAdmin && data) {
    admin.innerHTML = uploadFormHtml() + roundFormHtml(data.starts);
    renderDrafts(root);
  }
}
