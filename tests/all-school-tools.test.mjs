import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ALL_SCHOOL_TOOLS, allSchoolToolLink, centralTabsHtml, reportLink, schoolReportRowsHtml } from "../js/admin-tools.js";
import { canAccessAdminFeature } from "../js/staff-perms.js";
import { icon } from "../js/icons.js";
import { parseRouteHash } from "../js/screen-route.js";

const attendanceJs = fs.readFileSync(new URL("../js/attendance.js", import.meta.url), "utf8");
const deepLinks = attendanceJs.slice(attendanceJs.indexOf("const adminDeepLinks = {"), attendanceJs.indexOf("const route = parseRouteHash(window.location.hash);", attendanceJs.indexOf("const adminDeepLinks = {")));

test("all-school tools: every card opens an existing admin page the main admin may use", () => {
  assert.ok(ALL_SCHOOL_TOOLS.some((t) => t.feature === "meetings"));
  for (const t of ALL_SCHOOL_TOOLS) {
    assert.ok(canAccessAdminFeature(t.feature, null), t.feature);
    assert.match(deepLinks, new RegExp(`(^|\\s)"?${t.feature}"?:`, "m"), `no deep link for ${t.feature}`);
    assert.equal(parseRouteHash(new URL(allSchoolToolLink(t.feature), "https://x.test/").hash).admin, t.feature);
    assert.match(icon(t.icon), /<(path|circle|rect)/, t.icon);
  }
});

test("central admin tab bar: one tab per tool, marks the open page, shows the pending count", () => {
  const html = centralTabsHtml({ tools: ALL_SCHOOL_TOOLS, active: "masc-rounds", pending: 2 });
  assert.equal((html.match(/data-central=/g) || []).length, ALL_SCHOOL_TOOLS.length);
  assert.match(html, /class="coach-tab active" data-central="masc-rounds"/);
  assert.equal((html.match(/badge-warning">2</g) || []).length, 1);
  assert.ok(!centralTabsHtml({ tools: ALL_SCHOOL_TOOLS, active: null }).includes("badge"));
  for (const t of ALL_SCHOOL_TOOLS) assert.ok(t.tab, t.feature);
});

test("print reports from the central page: one row per school, opening that school's month in a new tab", () => {
  assert.ok(ALL_SCHOOL_TOOLS.some((t) => t.feature === "print"));
  const teams = ["KHAMPHEE FOOTBALL", "THAWEE SC"];
  const html = schoolReportRowsHtml({ teams, month: "2026-12", ageGroup: "__ALL__", counts: { "THAWEE SC": 14 } });
  assert.equal((html.match(/target="_blank"/g) || []).length, 2);
  assert.ok(html.includes('href="./print.html#team=THAWEE%20SC&ageGroup=__ALL__&month=2026-12"'));
  assert.equal(reportLink("THAWEE SC", "U12", "2026-11"), "./print.html#team=THAWEE%20SC&ageGroup=U12&month=2026-11");
  assert.equal((html.match(/โค้ช \d+ คน/g) || []).length, 1, "no count line until a school's count is known");
});
