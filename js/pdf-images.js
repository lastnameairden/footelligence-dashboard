// ดึงภาพที่ฝังอยู่ใน PDF พร้อมเลขหน้า (ใช้ตอนแอดมินอัปโหลดแผนกลาง) — ตรรกะล้วนๆ เทสต์ใน Node ได้ ไม่พึ่งไลบรารีภายนอก
// รองรับ PDF โครงสร้างคลาสสิกแบบที่ Keynote/macOS ส่งออก: ไม่เข้ารหัส ไม่เก็บ object ใน object stream
// ภาพที่รองรับ: FlateDecode 8 บิต (เทา/RGB รวมหน้ากากโปร่งใส SMask) และ JPEG (DCTDecode) ชนิดอื่นนับเป็น "ข้าม"

async function inflate(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

// ถอด PNG predictor (/Predictor 10 ขึ้นไป) — แต่ละแถวขึ้นต้นด้วยชนิดตัวกรอง 1 ไบต์
function unpredict(data, columns, colors) {
  const stride = columns * colors;
  const rows = Math.floor(data.length / (stride + 1));
  const out = new Uint8Array(rows * stride);
  for (let y = 0; y < rows; y++) {
    const filter = data[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const raw = data[y * (stride + 1) + 1 + x];
      const left = x >= colors ? out[y * stride + x - colors] : 0;
      const up = y > 0 ? out[(y - 1) * stride + x] : 0;
      const corner = y > 0 && x >= colors ? out[(y - 1) * stride + x - colors] : 0;
      let add = 0;
      if (filter === 1) add = left;
      else if (filter === 2) add = up;
      else if (filter === 3) add = (left + up) >> 1;
      else if (filter === 4) {
        const p = left + up - corner;
        const pa = Math.abs(p - left), pb = Math.abs(p - up), pc = Math.abs(p - corner);
        add = pa <= pb && pa <= pc ? left : pb <= pc ? up : corner;
      }
      out[y * stride + x] = (raw + add) & 255;
    }
  }
  return out;
}

// พจนานุกรม << ... >> ที่เริ่มตำแหน่ง from (นับวงเล็บซ้อน)
function balanced(text, from) {
  let depth = 0;
  for (let i = from; i < text.length - 1; i++) {
    if (text[i] === "<" && text[i + 1] === "<") { depth++; i++; }
    else if (text[i] === ">" && text[i + 1] === ">") { depth--; i++; if (depth === 0) return text.slice(from, i + 1); }
  }
  return null;
}

function openPdf(bytes) {
  // ถอดเป็นสตริง 1 ไบต์ = 1 ตัวอักษร ตำแหน่งในสตริงจึงตรงกับตำแหน่งไบต์
  const text = new TextDecoder("latin1").decode(bytes);
  if (!text.startsWith("%PDF")) throw new Error("ไม่ใช่ไฟล์ PDF");
  if (/\/Encrypt\s+\d+\s+\d+\s+R/.test(text)) throw new Error("PDF นี้ตั้งรหัสผ่านไว้");

  const offsets = new Map();
  for (const m of text.matchAll(/(?:^|[\r\n])(\d+) \d+ obj\b/g)) offsets.set(Number(m[1]), m.index + m[0].length);

  function object(id) {
    const start = offsets.get(id);
    if (start === undefined) return null;
    const end = text.indexOf("endobj", start);
    const streamAt = text.indexOf("stream", start);
    if (streamAt === -1 || streamAt > end) return { dict: text.slice(start, end), data: null };
    const dict = text.slice(start, streamAt);
    let from = streamAt + 6;
    if (text[from] === "\r") from++;
    if (text[from] === "\n") from++;
    const ref = dict.match(/\/Length\s+(\d+)\s+\d+\s+R/);
    const direct = dict.match(/\/Length\s+(\d+)/);
    let length = ref ? Number(object(Number(ref[1]))?.dict.trim()) : Number(direct?.[1]);
    if (!Number.isFinite(length)) length = text.indexOf("endstream", from) - from;
    return { dict, data: bytes.subarray(from, from + length) };
  }

  // ค่าของคีย์ที่เป็นพจนานุกรม ไม่ว่าจะเขียนติดมาเลยหรืออ้างไป object อื่น
  function dictOf(dict, key) {
    const m = new RegExp(`/${key}(?![A-Za-z])\\s*`).exec(dict || "");
    if (!m) return null;
    const at = m.index + m[0].length;
    if (dict.startsWith("<<", at)) return balanced(dict, at);
    const ref = /^(\d+)\s+\d+\s+R/.exec(dict.slice(at, at + 30));
    return ref ? object(Number(ref[1]))?.dict ?? null : null;
  }
  const refOf = (dict, key) => {
    const m = new RegExp(`/${key}(?![A-Za-z])\\s+(\\d+)\\s+\\d+\\s+R`).exec(dict || "");
    return m ? Number(m[1]) : null;
  };

  // หน้าเรียงตามลำดับในเอกสาร (ต้นไม้ /Pages → /Kids) — /Resources ที่หน้าไม่มีสืบทอดจากโหนดแม่
  function pages() {
    const root = /\/Root\s+(\d+)\s+\d+\s+R/.exec(text);
    const rootId = root ? refOf(object(Number(root[1]))?.dict, "Pages") : null;
    if (!rootId) throw new Error("อ่านโครงสร้างหน้าของ PDF ไม่ได้");
    const list = [];
    const seen = new Set();
    const walk = (id, inherited) => {
      if (seen.has(id)) return;
      seen.add(id);
      const dict = object(id)?.dict || "";
      const resources = dictOf(dict, "Resources") ?? inherited;
      const kids = /\/Kids\s*\[([^\]]*)\]/.exec(dict);
      if (kids) for (const k of kids[1].matchAll(/(\d+)\s+\d+\s+R/g)) walk(Number(k[1]), resources);
      else list.push(resources);
    };
    walk(rootId, null);
    return list;
  }

  // id ของภาพทั้งหมดที่ resources ชุดนี้อ้างถึง (รวมภาพที่ซ้อนใน Form XObject)
  function imageIds(resources, seen = new Set()) {
    const xobjects = dictOf(resources, "XObject");
    const ids = [];
    for (const m of (xobjects || "").matchAll(/\/[^\s/<>[\]()]+\s+(\d+)\s+\d+\s+R/g)) {
      const id = Number(m[1]);
      if (seen.has(id)) continue;
      seen.add(id);
      const dict = object(id)?.dict || "";
      if (/\/Subtype\s*\/Image/.test(dict)) ids.push(id);
      else if (/\/Subtype\s*\/Form/.test(dict)) ids.push(...imageIds(dictOf(dict, "Resources"), seen));
    }
    return ids;
  }

  return { object, pages, imageIds, refOf, dictOf };
}

async function decode(pdf, id) {
  const { dict, data } = pdf.object(id);
  const width = Number(/\/Width\s+(\d+)/.exec(dict)?.[1]);
  const height = Number(/\/Height\s+(\d+)/.exec(dict)?.[1]);
  const filters = [...(/\/Filter\s*(\[[^\]]*\]|\/\w+)/.exec(dict)?.[1] ?? "").matchAll(/\/(\w+)/g)].map((m) => m[1]);
  if (!data || /\/ImageMask\s+true/.test(dict) || filters.length > 1) return null;
  if (filters[0] === "DCTDecode") return { width, height, type: "jpeg", data };
  if (filters.length && filters[0] !== "FlateDecode") return null;
  if (Number(/\/BitsPerComponent\s+(\d+)/.exec(dict)?.[1] ?? 8) !== 8) return null;
  if (/\/Indexed/.test(dict)) return null;
  let raw = filters.length ? await inflate(data) : data;
  const parms = pdf.dictOf(dict, "DecodeParms") || "";
  const predictor = Number(/\/Predictor\s+(\d+)/.exec(parms)?.[1] ?? 1);
  if (predictor >= 10) raw = unpredict(raw, Number(/\/Columns\s+(\d+)/.exec(parms)?.[1] ?? width), Number(/\/Colors\s+(\d+)/.exec(parms)?.[1] ?? 1));
  else if (predictor !== 1) return null;
  const channels = Math.floor(raw.length / (width * height));
  if (channels !== 1 && channels !== 3) return null;
  return { width, height, type: "raw", channels, data: raw };
}

// แปลงเป็น RGBA (ใส่ canvas ได้เลย) — ส่วนโปร่งใสตาม SMask ผสมกับพื้นขาว
function toRgba(image, mask) {
  const { width, height, channels, data } = image;
  const out = new Uint8ClampedArray(width * height * 4);
  const useMask = mask && mask.type === "raw" && mask.channels === 1 && mask.width === width && mask.height === height;
  for (let i = 0; i < width * height; i++) {
    const alpha = useMask ? mask.data[i] / 255 : 1;
    for (let c = 0; c < 3; c++) out[i * 4 + c] = data[i * channels + (channels === 3 ? c : 0)] * alpha + 255 * (1 - alpha);
    out[i * 4 + 3] = 255;
  }
  return out;
}

// คืน { pageCount, images: [{ page, width, height, type: "rgba"|"jpeg", data }], skipped }
// ภาพเล็กกว่า minSize (โลโก้/ไอคอน) ไม่นับ และภาพเดียวกันที่ใช้หลายหน้าเก็บครั้งเดียว (หน้าแรกที่พบ)
export async function extractPdfImages(bytes, { minSize = 200 } = {}) {
  const pdf = openPdf(bytes);
  const resources = pdf.pages();
  const images = [];
  const done = new Set();
  let skipped = 0;
  for (let p = 0; p < resources.length; p++) {
    for (const id of pdf.imageIds(resources[p])) {
      if (done.has(id)) continue;
      done.add(id);
      const dict = pdf.object(id).dict;
      const width = Number(/\/Width\s+(\d+)/.exec(dict)?.[1]);
      const height = Number(/\/Height\s+(\d+)/.exec(dict)?.[1]);
      if (width < minSize || height < minSize) continue;
      const image = await decode(pdf, id);
      if (!image) { skipped++; continue; }
      if (image.type === "jpeg") {
        images.push({ page: p + 1, width: image.width, height: image.height, type: "jpeg", data: image.data });
        continue;
      }
      const maskId = pdf.refOf(dict, "SMask");
      const mask = maskId ? await decode(pdf, maskId) : null;
      images.push({ page: p + 1, width: image.width, height: image.height, type: "rgba", data: toRgba(image, mask) });
    }
  }
  return { pageCount: resources.length, images, skipped };
}
