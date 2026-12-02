import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { ALL_SCHOOL_TOOLS, allSchoolToolLink } from "../js/admin-tools.js";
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
