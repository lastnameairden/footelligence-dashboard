import { test } from "node:test";
import assert from "node:assert/strict";
import { STAFF_MENU, staffMenuFor } from "../js/staff-menu.js";
import { COACH_MENU, menuItem, menuKeyForScreen } from "../js/coach-menu.js";
import { AGE_FILTER_SCREENS, ageGroupsForFilter, matchesAgeFilter, validFilter } from "../js/age-filter.js";
import { COACH_SCREEN_KEYS } from "../js/screen-route.js";
import { ADMIN_TEAM_MENU } from "../js/admin-menu.js";
import { hasAdminTools, toolGroupsFor, toolsMenuItem } from "../js/admin-tools.js";
import { EXEC_TEAM_MENU } from "../js/exec-menu.js";

test("staff menu: the nine agreed items in order, plus Event", () => {
  assert.deepEqual(STAFF_MENU.map((m) => m.label), ["Home", "Coach Data", "Player Data", "Attendance", "Training", "Match Data", "Evaluation", "Injury/Sick", "Meeting", "Event"]);
  assert.equal(new Set(STAFF_MENU.map((m) => m.key)).size, 10);
});

test("staff menu: view permission sees the eight data menus + Event + Tools, Meeting needs the meetings permission", () => {
  const view = staffMenuFor(["view"]).map((m) => m.key);
  assert.equal(view.includes("meeting"), false);
  assert.equal(view.length, 10);
  assert.equal(view[view.length - 1], "admin-tools");
  assert.ok(view.includes("events"));
  assert.equal(staffMenuFor(["view", "meetings"]).length, 11);
  assert.deepEqual(staffMenuFor(["meetings"]).map((m) => m.key), ["meeting"], "meetings alone has no admin tool, so no Tools menu");
  assert.deepEqual(staffMenuFor([]), []);
  // manageTeams ให้ view ในตัว
  assert.equal(staffMenuFor(["manageTeams"]).length, 10);
  // coaches อย่างเดียว: ไม่มีเมนูข้อมูล มีแต่ Tools (อนุมัติ/รายชื่อโค้ช)
  assert.deepEqual(staffMenuFor(["coaches"]).map((m) => m.key), ["admin-tools"]);
});

test("staff menu: Evaluation is Athlete Results only (no landing, no Physical Test / Footelligence Test)", () => {
  const ev = STAFF_MENU.find((m) => m.key === "evaluation");
  assert.equal(ev.screen, "athlete-results");
  assert.equal(ev.children, undefined);
  for (const s of ["physical-test", "physical-instruction", "physical-form", "footelligence-test", "fitness"]) assert.equal(ev.screens.includes(s), false, s);
});

test("staff menu: only the agreed read-only parts of Training, Match Data and Injury/Sick", () => {
  const training = STAFF_MENU.find((m) => m.key === "training");
  assert.deepEqual(training.children.map((c) => c.screen), ["plan-data", "report-data"]);
  assert.equal(STAFF_MENU.find((m) => m.key === "match-data").screen, "match-history");
  assert.equal(STAFF_MENU.find((m) => m.key === "injury-sick").screen, "injury-results");
  const allScreens = STAFF_MENU.flatMap((m) => m.screens);
  for (const editing of ["plan", "report", "match-form", "injury", "fitness", "player-form", "checkin", "profile", "footelligence-test"]) {
    assert.equal(allScreens.includes(editing), false, `${editing} is a coach editing screen and must not be in the staff menu`);
  }
});

test("menuKeyForScreen / menuItem take an explicit menu and still default to the coach menu", () => {
  assert.equal(menuKeyForScreen("players"), "player-data");
  assert.equal(menuKeyForScreen("plan-data", STAFF_MENU), "training");
  assert.equal(menuKeyForScreen("plan-data"), "training-plan");
  assert.equal(menuKeyForScreen("staff-coaches", COACH_MENU), null);
  assert.equal(menuItem("meeting", STAFF_MENU).screen, "staff-meeting");
  assert.equal(menuItem("meeting").screen, "meeting-menu");
});

test("age filter: '' means all groups, a group maps to the coach-side myAgeGroups shape", () => {
  assert.deepEqual(ageGroupsForFilter(""), []);
  assert.deepEqual(ageGroupsForFilter("U12"), ["U12"]);
  assert.equal(validFilter("U12", ["U10", "U12"]), "U12");
  assert.equal(validFilter("U14", ["U10", "U12"]), "");
  assert.equal(matchesAgeFilter(["U10", "U12"], ""), true);
  assert.equal(matchesAgeFilter(["U10", "U12"], "U12"), true);
  assert.equal(matchesAgeFilter(["U10"], "U12"), false);
  assert.equal(matchesAgeFilter(undefined, "U12"), false);
  assert.equal(matchesAgeFilter(undefined, ""), true);
});

test("every staff-* route key belongs to the staff menu, and every staff menu screen is a known route key", () => {
  const staffScreens = [...STAFF_MENU, ...ADMIN_TEAM_MENU].flatMap((m) => m.screens);
  for (const key of COACH_SCREEN_KEYS.filter((k) => k.startsWith("staff-"))) assert.ok(staffScreens.includes(key), key);
  for (const m of STAFF_MENU) {
    assert.ok(COACH_SCREEN_KEYS.includes(m.screen), `${m.key} → ${m.screen}`);
    assert.ok(m.screens.includes(m.screen));
    for (const c of m.children || []) for (const s of [c.screen, ...(c.children || []).map((g) => g.screen)]) assert.ok(m.screens.includes(s), `${m.key} child ${s}`);
  }
});
test("admin team menu: nine items + Admin, full coach submenus, shared staff pages for Home / Coach Data / Meeting", () => {
  assert.deepEqual(ADMIN_TEAM_MENU.map((m) => m.label), ["Home", "Coach Data", "Player Data", "Attendance", "Training", "Match Data", "Evaluation", "Injury/Sick", "Meeting", "Event", "Admin"]);
  assert.equal(new Set(ADMIN_TEAM_MENU.map((m) => m.key)).size, 11);
  assert.deepEqual(ADMIN_TEAM_MENU.find((m) => m.key === "home").screens, ["staff-home"]);
  assert.equal(ADMIN_TEAM_MENU.find((m) => m.key === "meeting").screen, "staff-meeting");
  const training = ADMIN_TEAM_MENU.find((m) => m.key === "training");
  assert.deepEqual(training.children.slice(0, 4).map((c) => c.screen), ["plan", "plan-data", "report", "report-data"]);
  assert.deepEqual(ADMIN_TEAM_MENU.find((m) => m.key === "match-data").children.map((c) => c.screen), ["match-form", "match-history"]);
  const evaluation = ADMIN_TEAM_MENU.find((m) => m.key === "evaluation");
  assert.deepEqual(evaluation.children.map((c) => c.screen), ["footelligence-test", "physical-test", "athlete-results"]);
  assert.deepEqual(ADMIN_TEAM_MENU.find((m) => m.key === "injury-sick").children.map((c) => c.screen), ["injury", "injury-results"]);
  assert.deepEqual(ADMIN_TEAM_MENU.find((m) => m.key === "attendance").children.map((c) => c.screen), ["attendance-grid", "checkin"]);
  for (const m of ADMIN_TEAM_MENU) {
    assert.ok(COACH_SCREEN_KEYS.includes(m.screen), `${m.key} → ${m.screen}`);
    assert.ok(m.screens.includes(m.screen));
    assert.equal(m.perm, undefined, "the admin menu is not permission-filtered");
    if (m.key === "admin-tools") continue;
  }
  // แต่ละหน้าจออยู่ภายใต้เมนูเดียวเท่านั้น
  const seen = new Map();
  for (const m of ADMIN_TEAM_MENU) for (const s of m.screens) assert.equal(seen.has(s), false, `${s} listed under ${seen.get(s)} and ${m.key}`), seen.set(s, m.key);
  assert.equal(menuKeyForScreen("report", ADMIN_TEAM_MENU), "training");
  assert.equal(menuKeyForScreen("checkin", ADMIN_TEAM_MENU), "attendance");
});
test("admin tools: admin sees every tool in four groups; staff only what the permission allows", () => {
  const all = toolGroupsFor(null);
  assert.deepEqual(all.map((g) => g.key), ["accounts", "monitoring", "evaluation", "other"]);
  assert.equal(all.flatMap((g) => g.tools).length, 11);
  const names = (perms) => toolGroupsFor(perms).flatMap((g) => g.tools.map((t) => t.feature));
  assert.deepEqual(names(["view"]), ["progress", "print", "team-dashboard"]);
  assert.deepEqual(names(["coaches"]), ["approvals", "coaches"]);
  assert.deepEqual(names(["manageTeams"]), ["progress", "print", "player-audit", "team-dashboard"]);
  assert.equal(toolGroupsFor(null).flatMap((g) => g.tools).some((x) => x.feature === "manage-team"), false, "manage-team tool was removed (per-coach view button in Coach Data instead)");
  // ผลแข่งขัน/บาดเจ็บ/สมุดพกของทีมอยู่ในเมนู Match Data / Injury/Sick / Evaluation แล้ว ไม่ซ้ำเป็นเครื่องมือ
  for (const covered of ["matches", "injuries", "report-card"]) assert.equal(toolGroupsFor(null).flatMap((g) => g.tools).some((x) => x.feature === covered), false, covered);
  assert.deepEqual(names(["meetings"]), []);
  assert.equal(hasAdminTools(["meetings"]), false);
  assert.equal(hasAdminTools(["view"]), true);
  for (const adminOnly of ["staff-announcements", "masc-rounds", "fitness-rounds", "athlete-windows", "development"]) assert.equal(names(["view", "coaches", "manageTeams", "meetings"]).includes(adminOnly), false, adminOnly);
  assert.equal(toolsMenuItem(true).label, "Admin");
  assert.equal(toolsMenuItem(false).label, "Tools");
  assert.ok(toolsMenuItem(true).screens.includes("approvals") && toolsMenuItem(true).screens.includes("development"));
});
test("executive menu: ten read-only items, Dashboard after Home, no Tools, only staff data pages", () => {
  assert.deepEqual(EXEC_TEAM_MENU.map((m) => m.label), ["Home", "Dashboard", "Coach Data", "Player Data", "Attendance", "Training", "Match Data", "Evaluation", "Injury/Sick", "Meeting"]);
  assert.equal(new Set(EXEC_TEAM_MENU.map((m) => m.key)).size, 10);
  assert.equal(EXEC_TEAM_MENU.some((m) => m.key === "admin-tools"), false);
  assert.ok(EXEC_TEAM_MENU.every((m) => m.perm === undefined), "no permission filtering for executives");
  const seen = new Map();
  for (const m of EXEC_TEAM_MENU) for (const s of m.screens) assert.equal(seen.has(s), false, `${s} listed twice`), seen.set(s, m.key);
  const editing = ["plan", "report", "match-form", "injury", "fitness", "player-form", "checkin", "profile", "footelligence-test", "physical-form"];
  for (const s of editing) assert.equal(seen.has(s), false, `${s} is a coach editing screen`);
  assert.equal(EXEC_TEAM_MENU.find((m) => m.key === "evaluation").screen, "athlete-results");
  assert.equal(menuKeyForScreen("team-dashboard", EXEC_TEAM_MENU), "dashboard");
});

test("age filter buttons only on pages whose data is filtered by age group (Coach/Player Data have their own in-page buttons)", () => {
  for (const s of ["checkin", "match-form", "injury"]) assert.ok(AGE_FILTER_SCREENS.includes(s), s);
  for (const s of ["players", "staff-coaches", "staff-meeting", "match-history", "attendance-grid", "athlete-results", "plan-data", "report-data", "injury-results"]) assert.equal(AGE_FILTER_SCREENS.includes(s), false, s);
  for (const s of ["staff-home", "team-dashboard", "report-data", "report", "plan", "training-plan", "match-data", "evaluation", "injury-menu", "staff-tools", "team-events", "player-detail", "match-sheet", "approvals", "coaches"]) {
    assert.equal(AGE_FILTER_SCREENS.includes(s), false, s);
  }
});
