// ทดสอบ firestore.rules + storage.rules ของจริงกับ Firebase Emulator (ข้อมูลจำลอง โปรเจกต์ demo- ไม่แตะฐานข้อมูลจริง)
// ไม่อยู่ในชุดเทสต์ปกติ (tests/) เพราะต้องมี Java + emulator และแพ็กเกจ npm ที่ติดตั้งไว้นอกโปรเจกต์
//
// เตรียมครั้งเดียว (โฟลเดอร์ใดก็ได้นอกโปรเจกต์):  npm install @firebase/rules-unit-testing firebase
// ในโฟลเดอร์เดียวกันมี firebase.json ที่เปิด emulators firestore (8080) และ storage (9199) แล้วรัน:
//   firebase emulators:exec --project demo-footelligence --only firestore,storage "node <โปรเจกต์>/tools/test-rules.mjs"
// โดยตั้ง RULES_TEST_MODULES เป็นโฟลเดอร์ที่ติดตั้งแพ็กเกจไว้

import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const modules = process.env.RULES_TEST_MODULES || process.cwd();
const require = createRequire(path.join(modules, "package.json"));
const { initializeTestEnvironment, assertSucceeds, assertFails } = require("@firebase/rules-unit-testing");

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const K = "KHAMPHEE FOOTBALL";
const T = "THAWEE SC";
const account = (role, extra = {}) => ({ role, status: "approved", name: role, email: `${role}@demo.test`, ...extra });
const ACCOUNTS = {
  admin: account("admin"),
  coachK: account("coach", { team: K }),
  coachK2: account("coach", { team: K }),
  coachT: account("coach", { team: T }),
  execK: account("executive", { team: K }),
  staffView: account("staff", { permissions: ["view"] }),
  staffCoaches: account("staff", { permissions: ["coaches"] }),
  staffMeet: account("staff", { permissions: ["meetings"] }),
  staffNone: account("staff", { permissions: [] }),
  pending: { role: "coach", status: "pending", name: "pending", email: "pending@demo.test" }
};
// "stranger" = ล็อกอินได้แต่ไม่มีโปรไฟล์ (สมัครค้าง/ถูกลบ/ถูกปฏิเสธ)

const env = await initializeTestEnvironment({
  projectId: "demo-footelligence",
  firestore: { rules: read("firestore.rules") },
  storage: { rules: read("storage.rules") }
});
await env.clearFirestore();
await env.clearStorage();

const token = (uid) => ({ email: `${uid}@demo.test`, firebase: { sign_in_provider: "password" } });
const ctx = (uid) => (uid === "nobody" ? env.unauthenticatedContext() : env.authenticatedContext(uid, token(uid)));
const db = (uid) => ctx(uid).firestore();
const bucket = (uid) => ctx(uid).storage();

const FILES = {
  playerPhoto: `players/${K}/p.jpg`,
  playerPhotoT: `players/${T}/p.jpg`,
  coachPhoto: "coachPhotos/coachK/me.jpg",
  planFile: `trainingPlans/${K}/plan.pdf`,
  reportPhoto: `trainingReports/${T}/r.jpg`,
  meetingFile: "coachMeetings/2026-12_2_2/agenda.pdf"
};
const bytes = new Uint8Array([1, 2, 3]);
const upload = (uid, p) => new Promise((resolve, reject) => bucket(uid).ref(p).put(bytes).then(resolve, reject));

await env.withSecurityRulesDisabled(async (admin) => {
  const store = admin.firestore();
  for (const [uid, data] of Object.entries(ACCOUNTS)) await store.doc(`coaches/${uid}`).set(data);
  await store.doc("players/pk").set({ team: K, nickname: "k" });
  await store.doc("players/pt").set({ team: T, nickname: "t" });
  const files = admin.storage();
  for (const p of Object.values(FILES)) await new Promise((resolve, reject) => files.ref(p).put(bytes).then(resolve, reject));
});

const results = [];
async function expect(group, name, allowed, action) {
  try {
    await (allowed ? assertSucceeds(action()) : assertFails(action()));
    results.push({ group, name, allowed, ok: true });
  } catch (err) {
    results.push({ group, name, allowed, ok: false, why: String(err.message || err).split("\n")[0] });
  }
}

// ---------- ข้อมูลบัญชี (coaches) ----------
const get = (uid, id) => () => db(uid).doc(`coaches/${id}`).get();
const list = (uid, ...filters) => () => filters.reduce((q, [f, v]) => q.where(f, "==", v), db(uid).collection("coaches")).get();
const G1 = "accounts";
for (const uid of ["admin", "coachK", "execK", "staffNone", "pending", "stranger"]) await expect(G1, `${uid} reads own profile`, true, get(uid, uid));
await expect(G1, "coach reads a teammate", true, get("coachK", "coachK2"));
await expect(G1, "coach reads another team's account", false, get("coachK", "coachT"));
await expect(G1, "coach lists own team", true, list("coachK", ["team", K]));
await expect(G1, "coach lists another team", false, list("coachK", ["team", T]));
await expect(G1, "coach lists every account", false, list("coachK"));
await expect(G1, "executive lists own team coaches", true, list("execK", ["team", K], ["role", "coach"]));
await expect(G1, "executive lists another team", false, list("execK", ["team", T]));
await expect(G1, "admin lists every account", true, list("admin"));
await expect(G1, "admin lists pending requests", true, list("admin", ["status", "pending"]));
await expect(G1, "staff(view) lists every account", true, list("staffView"));
await expect(G1, "staff(coaches) lists pending requests", true, list("staffCoaches", ["status", "pending"]));
await expect(G1, "staff(meetings) lists coaches", true, list("staffMeet", ["role", "coach"]));
await expect(G1, "staff without permissions lists accounts", false, list("staffNone"));
for (const uid of ["pending", "stranger", "nobody"]) {
  await expect(G1, `${uid} reads someone else's profile`, false, get(uid, "coachK"));
  await expect(G1, `${uid} lists a team`, false, list(uid, ["team", K]));
}
await expect(G1, "stranger files a pending request for self", true, () =>
  db("stranger2").doc("coaches/stranger2").set({ name: "ใหม่", email: "stranger2@demo.test", role: "executive", status: "pending", createdAt: new Date() }));

// ---------- ข้อมูลทีม (ของเดิม ต้องไม่เปลี่ยน) ----------
const players = (uid, team) => () => db(uid).collection("players").where("team", "==", team).get();
await expect("team data", "coach reads own team players", true, players("coachK", K));
await expect("team data", "coach reads another team's players", false, players("coachK", T));
await expect("team data", "executive reads another team's players", false, players("execK", T));
await expect("team data", "pending account reads players", false, players("pending", K));

// ---------- ไฟล์ (Storage) ----------
const G3 = "files";
const url = (uid, p) => () => bucket(uid).ref(p).getDownloadURL();
const remove = (uid, p) => () => bucket(uid).ref(p).delete();
const put = (uid, p) => () => upload(uid, p);
for (const [uid, p] of [["coachK", FILES.playerPhoto], ["coachK", FILES.coachPhoto], ["coachK", FILES.planFile], ["coachT", FILES.reportPhoto], ["admin", FILES.meetingFile], ["staffMeet", FILES.meetingFile], ["execK", FILES.coachPhoto]]) {
  await expect(G3, `${uid} uploads ${p.split("/")[0]}`, true, put(uid, p));
  await expect(G3, `${uid} opens ${p.split("/")[0]}`, true, url(uid, p));
}
await expect(G3, "coach deletes own team's plan file", true, remove("coachK", FILES.planFile));
await expect(G3, "other team uploads report photos (feature is THAWEE only)", false, put("coachK", `trainingReports/${K}/r.jpg`));
for (const uid of ["pending", "stranger", "nobody"]) {
  await expect(G3, `${uid} opens a player photo`, false, url(uid, FILES.playerPhoto));
  await expect(G3, `${uid} uploads a player photo`, false, put(uid, `players/${K}/new-${uid}.jpg`));
  await expect(G3, `${uid} overwrites a player photo`, false, put(uid, FILES.playerPhoto));
  await expect(G3, `${uid} deletes a player photo`, false, remove(uid, FILES.playerPhoto));
}
for (const uid of ["admin", "coachK", "pending", "stranger"]) {
  await expect(G3, `${uid} lists a team's files`, false, () => bucket(uid).ref(`players/${T}`).listAll());
}
// ยังไม่แยกทีมในชั้น Storage (ขั้นถัดไป) — บันทึกไว้ให้เห็นว่าทำได้อยู่
await expect("known gap", "coach opens another team's file when the exact path is known", true, url("coachK", FILES.playerPhotoT));

// ---------- ดัชนีไฟล์แผนซ้ำ (planFileHashes) ----------
const uses = (uid) => db(uid).collection("planFileHashes/h1/uses");
const G4 = "plan file hashes";
const entry = (team) => ({ team, date: "2026-12-14", fileName: "w.pdf", coachName: "c", submittedAt: new Date() });
await expect(G4, "coach lists uses of a hash that has none", true, () => uses("coachK").get());
await expect(G4, "coach records own team's submission", true, () => uses("coachK").doc("planK").set(entry(K), { merge: true }));
await expect(G4, "coach of another team sees that submission", true, () => uses("coachT").get());
await expect(G4, "coach updates own team's entry", true, () => uses("coachK").doc("planK").set({ team: K, date: "2026-12-15" }, { merge: true }));
await expect(G4, "coach writes an entry in another team's name", false, () => uses("coachT").doc("planX").set(entry(K)));
await expect(G4, "coach takes over another team's entry", false, () => uses("coachT").doc("planK").set(entry(T)));
await expect(G4, "coach adds unexpected fields", false, () => uses("coachK").doc("planZ").set({ ...entry(K), note: "x" }));
await expect(G4, "coach deletes another team's entry", false, () => uses("coachT").doc("planK").delete());
await expect(G4, "coach deletes own team's entry", true, () => uses("coachK").doc("planK").delete());
await expect(G4, "admin backfills an entry for any team", true, () => uses("admin").doc("planT").set(entry(T), { merge: true }));
await expect(G4, "staff(view) reads entries", true, () => uses("staffView").get());
for (const uid of ["execK", "staffMeet", "pending", "stranger", "nobody"]) await expect(G4, `${uid} reads entries`, false, () => uses(uid).get());
await expect(G4, "coach cannot read other teams' plans", false, () => db("coachK").collection("trainingPlans").where("team", "==", T).get());

// ---------- คลังแผนกลาง (trainingLibrary) และวันเริ่มรอบ (curriculumSettings) ----------
const G5 = "training library";
const libDoc = (uid) => db(uid).doc("trainingLibrary/U9-12_w1");
const settings = (uid) => db(uid).doc("curriculumSettings/phases");
await expect(G5, "admin publishes a week", true, () => libDoc("admin").set({ bracket: "U9-12", week: 1 }));
await expect(G5, "admin replaces a week", true, () => libDoc("admin").set({ bracket: "U9-12", week: 1, topic: "Passing" }));
await expect(G5, "admin sets round dates", true, () => settings("admin").set({ starts: { 1: "2027-05-17" } }));
for (const uid of ["coachK", "execK", "staffView", "staffNone"]) {
  await expect(G5, `${uid} lists the library`, true, () => db(uid).collection("trainingLibrary").get());
  await expect(G5, `${uid} reads round dates`, true, () => settings(uid).get());
  await expect(G5, `${uid} writes the library`, false, () => libDoc(uid).set({ topic: "x" }));
  await expect(G5, `${uid} writes round dates`, false, () => settings(uid).set({ starts: {} }));
}
for (const uid of ["pending", "stranger", "nobody"]) {
  await expect(G5, `${uid} lists the library`, false, () => db(uid).collection("trainingLibrary").get());
  await expect(G5, `${uid} reads round dates`, false, () => settings(uid).get());
}
const libFile = "trainingLibrary/U9-12_w1/1/plan.pdf";
const libPut = (uid, p) => () => upload(uid, p);
await expect(G5, "admin uploads a library file", true, libPut("admin", libFile));
await expect(G5, "coach opens a library file", true, () => bucket("coachK").ref(libFile).getDownloadURL());
await expect(G5, "coach overwrites a library file", false, libPut("coachK", libFile));
await expect(G5, "admin overwrites a library file (new path each time instead)", false, libPut("admin", libFile));
await expect(G5, "coach deletes a library file", false, () => bucket("coachK").ref(libFile).delete());
await expect(G5, "nobody opens a library file", false, () => bucket("nobody").ref(libFile).getDownloadURL());
await expect(G5, "nobody uploads a library file", false, libPut("nobody", "trainingLibrary/x/y.pdf"));
await expect(G5, "coach lists library files", false, () => bucket("coachK").ref("trainingLibrary/U9-12_w1/1").listAll());
await expect("known gap", "coach uploads a new file into the library folder (not shown: the list comes from Firestore)", true, libPut("coachK", "trainingLibrary/x/new.pdf"));
await expect(G5, "admin removes a week", true, () => libDoc("admin").delete());

await env.cleanup();

const failed = results.filter((r) => !r.ok);
let group = "";
for (const r of results) {
  if (r.group !== group) console.log(`\n[${(group = r.group)}]`);
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.allowed ? "allow" : "deny "}  ${r.name}${r.ok ? "" : `   <- ${r.why}`}`);
}
console.log(`\n${results.length - failed.length}/${results.length} passed`);
process.exit(failed.length ? 1 : 0);
