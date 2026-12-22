import { test } from "node:test";
import assert from "node:assert/strict";
import { AGE_FILTER_SCREENS, ageBrowseHtml } from "../js/age-filter.js";

test("ageBrowseHtml: all-groups chip first, counts and unit, selected chip pressed, labels escaped", () => {
  const html = ageBrowseHtml({ groups: [{ value: "U13", count: 3 }, { value: "<U14>", count: 0 }], total: 3, selected: "U13", unit: "คน" });
  assert.match(html, /เรียกดูตามรุ่นอายุ/);
  assert.match(html, /data-age="" aria-pressed="false">รวมทุกรุ่น <span class="age-browse-count">3 คน<\/span>/);
  assert.match(html, /data-age="U13" aria-pressed="true"/);
  assert.match(html, /data-age="&lt;U14&gt;"/);
  assert.doesNotMatch(html, /<U14>/);
});

test("ageBrowseHtml: counts are optional and no groups means nothing to show", () => {
  const html = ageBrowseHtml({ groups: [{ value: "U13", count: null }], selected: "" });
  assert.doesNotMatch(html, /age-browse-count/);
  assert.equal(ageBrowseHtml({ groups: [] }), "");
});

test("Coach Data and Player Data use the in-page buttons, not the bar under the menu", () => {
  assert.equal(AGE_FILTER_SCREENS.includes("staff-coaches"), false);
  assert.equal(AGE_FILTER_SCREENS.includes("players"), false);
});
