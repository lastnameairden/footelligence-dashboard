// หน้า Training Library: ผูก DOM + Firestore + Storage (ตรรกะ/HTML อยู่ที่ training-library.js, ตัวดึงภาพอยู่ที่ pdf-images.js)
import { collection, deleteDoc, doc, getDoc, getDocs, serverTimestamp, setDoc } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { getDownloadURL, ref as storageRef, uploadBytes } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-storage.js";
import { auth, db, storage } from "./firebase-init.js";
import { extractPdfImages } from "./pdf-images.js";
import { escapeHtml, todayBangkok } from "./ui-utils.js";
import { LIBRARY_DAYS, bracketsForAges, daysHtml, defaultDayFocus, entryId, fileInfoHtml, findEntry, guessFromFileName, libraryHtml, matchMainPart, planRoundHint, roundFor, roundFormHtml, validateEntry, weekFormHtml } from "./training-library.js";
import { MAIN_PART_BY_BRACKET, PLAN_PHASE_OPTIONS } from "./training-plan-topics.js";

const CACHE_CONTROL = "public,max-age=31536000";

let data = null; // { entries, starts }
let loading = null;
let view = { bracket: null, week: undefined, ages: [], canSubmit: true, isAdmin: false };
let editor = null; // ฟอร์มใส่/แก้แผนที่เปิดอยู่ (แอดมิน) — ค่าทั้งหมดอยู่ที่นี่ วาดใหม่แล้วไม่หาย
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
  part(root, "view").innerHTML = libraryHtml({ entries: data.entries, brackets, bracket: view.bracket, openWeek: view.week, round, canSubmit: view.canSubmit, canEdit: view.isAdmin, editor: view.isAdmin && editor?.bracket === view.bracket ? { week: editor.week, html: weekFormHtml(editor) } : null });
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

const releasePreviews = (draft) => (draft?.images || []).forEach((img) => URL.revokeObjectURL(img.preview));

// ปิดฟอร์มที่เปิดอยู่ — ถ้าเลือกไฟล์ไว้แล้วยังไม่บันทึกให้ถามก่อน
function closeEditor({ ask = true } = {}) {
  if (ask && editor?.file && !window.confirm(`ยังไม่ได้บันทึก ${editor.bracket} สัปดาห์ ${editor.week} ทิ้งไฟล์ที่เลือกไว้?`)) return false;
  releasePreviews(editor);
  editor = null;
  return true;
}

function openEditor(root, week) {
  if (!closeEditor()) return;
  const entry = findEntry(data.entries, view.bracket, week);
  editor = {
    bracket: view.bracket,
    week,
    topic: entry?.topic ?? "",
    phase: entry?.phase ?? PLAN_PHASE_OPTIONS[0],
    days: entry?.days ? Object.fromEntries(LIBRARY_DAYS.map((d) => [d, [...(entry.days[d] ?? [])]])) : defaultDayFocus(view.bracket),
    entry,
    file: null,
    fileName: "",
    images: [],
    skipped: 0,
    reading: false,
    error: ""
  };
  renderView(root);
  root.querySelector("[data-week-editor]")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderFileInfo(root) {
  const box = root.querySelector("[data-library-file-info]");
  if (box) box.innerHTML = fileInfoHtml(editor);
}

async function readFile(root, input) {
  const file = input.files[0];
  if (!file || !editor) return;
  const draft = editor;
  releasePreviews(draft);
  Object.assign(draft, { file: null, fileName: file.name, images: [], skipped: 0, reading: true, error: "" });
  renderFileInfo(root);
  try {
    const result = await extractPdfImages(new Uint8Array(await file.arrayBuffer()));
    const images = [];
    for (const image of result.images) {
      const blob = await toPng(image);
      images.push({ page: image.page, width: image.width, height: image.height, blob, preview: URL.createObjectURL(blob), use: true });
    }
    Object.assign(draft, { file, images, skipped: result.skipped });
    // ยังไม่ได้เลือกหัวข้อ → เดาจากชื่อไฟล์
    draft.topic ||= matchMainPart(guessFromFileName(file.name).topic, MAIN_PART_BY_BRACKET[draft.bracket]);
  } catch (err) {
    console.error(err);
    draft.error = `อ่านไฟล์ไม่สำเร็จ: ${err.message}`;
  }
  draft.reading = false;
  if (draft !== editor) return releasePreviews(draft); // ปิดฟอร์มไปแล้วระหว่างอ่าน
  renderFileInfo(root);
  const topic = root.querySelector('[data-editor-field="topic"]');
  if (topic) topic.value = draft.topic;
}

async function upload(path, blob, contentType) {
  const ref = storageRef(storage, path);
  await uploadBytes(ref, blob, { contentType, cacheControl: CACHE_CONTROL });
  return getDownloadURL(ref);
}

async function saveWeek(root, button) {
  const draft = editor;
  const status = root.querySelector("[data-week-status]");
  if (!draft || draft.reading) return setStatus(status, "รอให้อ่านไฟล์เสร็จก่อน", true);
  const { bracket, week, topic, phase, days, file } = draft;
  const errors = validateEntry({ bracket, week, topic, phase, size: file?.size });
  if (errors.length) return setStatus(status, errors.join(" · "), true);
  button.disabled = true;
  try {
    await load({ fresh: true });
    const id = entryId(bracket, week);
    const old = findEntry(data.entries, bracket, week);
    if (old && !draft.entry && !window.confirm(`มีแผน ${bracket} สัปดาห์ ${week} อยู่แล้ว บันทึกทับ?`)) return;
    // ไม่เลือกไฟล์ใหม่ = คงไฟล์และภาพเดิมไว้
    let files = { fileName: old?.fileName ?? null, pdfUrl: old?.pdfUrl ?? null, pdfPath: old?.pdfPath ?? null, images: old?.images ?? [] };
    if (file) {
      const folder = `trainingLibrary/${id}/${Date.now()}`;
      setStatus(status, "กำลังอัปโหลด PDF...");
      const pdfPath = `${folder}/plan.pdf`;
      const pdfUrl = await upload(pdfPath, file, "application/pdf");
      const chosen = draft.images.filter((img) => img.use);
      const images = [];
      for (const [i, img] of chosen.entries()) {
        setStatus(status, `กำลังอัปโหลดภาพ ${i + 1}/${chosen.length}...`);
        const path = `${folder}/p${img.page}-${i + 1}.png`;
        images.push({ url: await upload(path, img.blob, "image/png"), path, page: img.page, width: img.width, height: img.height });
      }
      files = { fileName: draft.fileName, pdfUrl, pdfPath, images };
    }
    setStatus(status, "กำลังบันทึก...");
    await setDoc(doc(db, "trainingLibrary", id), {
      bracket,
      week,
      topic: topic.trim(),
      phase,
      days: Object.fromEntries(LIBRARY_DAYS.map((d) => [d, days[d] ?? []])),
      ...files,
      createdAt: old?.createdAt ?? serverTimestamp(),
      createdBy: old?.createdBy ?? auth.currentUser?.uid ?? null,
      updatedAt: serverTimestamp(),
      updatedBy: auth.currentUser?.uid ?? null
    });
    if (editor === draft) closeEditor({ ask: false });
    view = { ...view, bracket, week };
    await refresh(root, { fresh: true });
    setStatus(part(root, "status"), `บันทึก ${bracket} สัปดาห์ ${week} แล้ว`);
  } catch (err) {
    console.error(err);
    setStatus(status, `บันทึกไม่สำเร็จ: ${err.message}`, true);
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
    else if ((el = hit("[data-week-edit]"))) openEditor(root, Number(el.dataset.weekEdit));
    else if (hit("[data-week-cancel]")) {
      if (closeEditor()) renderView(root);
    } else if ((el = hit("[data-week-save]"))) saveWeek(root, el);
    else if ((el = hit("[data-day-remove]")) && editor) {
      editor.days[el.dataset.dayRemove] = editor.days[el.dataset.dayRemove].filter((v) => v !== el.dataset.value);
      root.querySelector("[data-week-days]").innerHTML = daysHtml(editor);
    }
    else if (hit("[data-library-save-starts]")) saveStarts(root);
  });
  root.addEventListener("change", (e) => {
    if (!editor) return;
    const t = e.target;
    if (t.matches("[data-library-file]")) readFile(root, t);
    else if (t.dataset.editorField) editor[t.dataset.editorField] = t.value;
    else if (t.dataset.draftImage !== undefined) editor.images[Number(t.dataset.draftImage)].use = t.checked;
    else if (t.dataset.dayAdd && t.value) {
      editor.days[t.dataset.dayAdd] = [...(editor.days[t.dataset.dayAdd] ?? []), t.value];
      root.querySelector("[data-week-days]").innerHTML = daysHtml(editor);
    }
  });
}

// ages = รุ่นที่ผู้ใช้ดูแล ([] = ทุกช่วง) · isAdmin = ใส่/แก้/ลบแผนและตั้งวันเริ่มรอบ · open = { bracket, week } เปิดสัปดาห์ที่ระบุ
export async function showTrainingLibrary(root, { ages = [], isAdmin = false, canSubmit = true, open = null, onSubmit }) {
  onSubmitPlan = onSubmit || onSubmitPlan;
  if (!wired.has(root)) {
    root.innerHTML = '<div data-lib="view"><p class="library-status">กำลังโหลด...</p></div><p class="library-status" data-lib="status" role="status"></p><div data-lib="admin"></div>';
    wire(root);
  }
  closeEditor({ ask: false });
  view = { ...view, ages: isAdmin ? [] : ages, isAdmin, canSubmit, week: undefined, ...(open ? { bracket: open.bracket, week: open.week } : {}) };
  setStatus(part(root, "status"), "");
  const admin = part(root, "admin");
  if (!isAdmin) admin.innerHTML = "";
  await refresh(root, { fresh: true });
  if (isAdmin && data) {
    admin.innerHTML = roundFormHtml(data.starts);
  }
}
