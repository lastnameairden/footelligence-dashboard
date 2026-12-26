import test from "node:test";
import assert from "node:assert/strict";
import zlib from "node:zlib";
import { extractPdfImages } from "../js/pdf-images.js";

// PDF จำลองโครงสร้างเดียวกับที่ Keynote ส่งออก: [id, พจนานุกรม, ข้อมูล stream?]
function pdf(objects) {
  const parts = [Buffer.from("%PDF-1.3\n")];
  for (const [id, dict, stream] of objects) {
    if (stream) parts.push(Buffer.from(`${id} 0 obj\n<< ${dict} /Length ${stream.length} >>\nstream\n`), stream, Buffer.from("\nendstream\nendobj\n"));
    else parts.push(Buffer.from(`${id} 0 obj\n<< ${dict} >>\nendobj\n`));
  }
  parts.push(Buffer.from("trailer\n<< /Root 1 0 R >>\n%%EOF"));
  return new Uint8Array(Buffer.concat(parts));
}

const image = (w, h, extra = "") => `/Type /XObject /Subtype /Image /Width ${w} /Height ${h} /BitsPerComponent 8 /Filter /FlateDecode ${extra}`;

test("ดึงภาพพร้อมเลขหน้า: ข้ามโลโก้เล็ก ภาพซ้ำนับครั้งเดียว และส่วนโปร่งใสเป็นสีขาว", async () => {
  const rgb = Buffer.alloc(200 * 200 * 3, 10);
  const alpha = Buffer.alloc(200 * 200, 255);
  alpha[0] = 0; // พิกเซลแรกโปร่งใส
  const file = pdf([
    [1, "/Type /Catalog /Pages 2 0 R"],
    [2, "/Type /Pages /Count 3 /Kids [ 3 0 R 9 0 R 6 0 R ]"],
    [3, "/Type /Page /Parent 2 0 R /Resources << /ProcSet [ /PDF ] >>"],
    [9, "/Type /Page /Parent 2 0 R /Resources << /XObject << /Im1 4 0 R /Logo 8 0 R >> >>"],
    [6, "/Type /Page /Parent 2 0 R /Resources 7 0 R"],
    [7, "/XObject << /Im1 4 0 R >>"],
    [4, image(200, 200, "/ColorSpace /DeviceRGB /SMask 5 0 R"), zlib.deflateSync(rgb)],
    [5, image(200, 200, "/ColorSpace /DeviceGray"), zlib.deflateSync(alpha)],
    [8, image(10, 10, "/ColorSpace /DeviceGray"), zlib.deflateSync(Buffer.alloc(100))]
  ]);
  const { pageCount, images, skipped } = await extractPdfImages(file);
  assert.equal(pageCount, 3);
  assert.equal(skipped, 0);
  assert.equal(images.length, 1);
  const [img] = images;
  assert.deepEqual([img.page, img.width, img.height, img.type], [2, 200, 200, "rgba"]);
  assert.deepEqual([...img.data.slice(0, 8)], [255, 255, 255, 255, 10, 10, 10, 255]);
});

test("PNG predictor (ภาพที่บีบอัดแบบทีละแถว) ถอดค่าเดิมกลับได้", async () => {
  // 2×2 เทา: แถว 1 ใช้ Sub, แถว 2 ใช้ Up → ค่าจริง [5, 8] / [6, 10]
  const filtered = Buffer.from([1, 5, 3, 2, 1, 2]);
  const file = pdf([
    [1, "/Type /Catalog /Pages 2 0 R"],
    [2, "/Type /Pages /Count 1 /Kids [ 3 0 R ]"],
    [3, "/Type /Page /Resources << /XObject << /Im1 4 0 R >> >>"],
    [4, image(2, 2, "/ColorSpace /DeviceGray /DecodeParms << /Predictor 15 /Colors 1 /Columns 2 >>"), zlib.deflateSync(filtered)]
  ]);
  const { images } = await extractPdfImages(file, { minSize: 1 });
  assert.deepEqual([0, 4, 8, 12].map((i) => images[0].data[i]), [5, 8, 6, 10]);
});

test("ไฟล์ที่ไม่ใช่ PDF แจ้งข้อผิดพลาด", async () => {
  await assert.rejects(extractPdfImages(new Uint8Array(Buffer.from("hello"))), /ไม่ใช่ไฟล์ PDF/);
});
