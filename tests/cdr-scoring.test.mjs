import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { CDR_DOMAINS, CDR_SCORING_VERSION, getCdrAssessment, getCdrExportFields, localizeStoredCdr } from "../src/lib/cdr-scoring.js";

const dataFor = values => ({
  scoring_version: CDR_SCORING_VERSION,
  ratings: Object.fromEntries(values.map((value, index) => [CDR_DOMAINS[index].key, value])),
});

test("Washington University observed profiles (26 May 2021)", () => {
  // https://biostat.wustl.edu/~adrc/cdrpgm/scripts/bymem.html
  const rows = readFileSync(new URL("fixtures/cdr-washu-2021.csv", import.meta.url), "utf8").trim().split("\n").slice(1);
  let invalidCare = 0;
  assert.equal(rows.length, 634);
  for (const row of rows) {
    const [m, o, j, c, h, p, expected] = row.split(",").map(Number);
    const result = getCdrAssessment(dataFor([m, o, j, c, h, p]));
    if (p === 0.5) {
      invalidCare++;
      assert.ok(result.errors.personal_care);
      assert.equal(result.global, null);
      assert.equal(result.sum, null);
    } else {
      assert.equal(result.global, expected, row);
    }
  }
  assert.equal(invalidCare, 7);
});

test("all 12,500 admissible profiles have valid global scores and exact sums", () => {
  let count = 0;
  function check(values) {
    if (values.length < CDR_DOMAINS.length) {
      for (const option of CDR_DOMAINS[values.length].values) check([...values, option]);
      return;
    }
    const data = dataFor(values);
    const result = getCdrAssessment(data);
    const localized = localizeStoredCdr({ cdr: data });
    assert.deepEqual(getCdrAssessment(localized.cdr), result);
    assert.equal(result.complete, true);
    assert.ok([0, 0.5, 1, 2, 3].includes(result.global));
    assert.equal(result.sum, values.reduce((sum, value) => sum + value, 0));
    count++;
  }
  check([]);
  assert.equal(count, 12500);
});

test("Sum of Boxes counts each of the six domains once, including explicit zeros and half points", () => {
  for (const [values, expected] of [
    [[0, 0, 0, 0, 0, 0], 0],
    [["0,5", "0,5", "0,5", "0,5", "0,5", 0], 2.5],
    [[0.5, "0,5", 1, 2, 3, 1], 8],
    [[3, 3, 3, 3, "0,5", 3], 15.5],
    [[3, 3, 3, 3, 3, 3], 18],
    [["0,5", 0, 0, 0, 0, null], null],
    [[0, 0, 0, 0, 0, "0,5"], null],
  ]) {
    assert.equal(getCdrAssessment(dataFor(values)).sum, expected);
  }
});

test("Morris special cases for split profiles, ties and lower bounds", () => {
  for (const [values, expected] of [
    [[0, 0, 0, 3, 0, 0], 0], [[0, 0, 0.5, 0, 0, 1], 0.5],
    [[0.5, 3, 3, 0, 0, 0], 0.5], [[0.5, 3, 3, 2, 0, 0], 1],
    [[2, 1, 1, 1, 3, 3], 2], [[2, 3, 3, 3, 0, 0], 2],
    [[3, 3, 2, 2, 1, 1], 2], [[1, 0, 0, 0, 0, 0], 0.5],
    [[2, 2, 3, 3, 0, 1], 2],
  ]) assert.equal(getCdrAssessment(dataFor(values)).global, expected, values.toString());
});

test("exports distinguish absent, zero, partial, invalid, unknown-version and aborted ratings", () => {
  assert.equal(getCdrExportFields({ collection_version: 2 }).cdr_global_missing_reason, "unknown");
  assert.equal(getCdrExportFields({ cdr: null }).cdr_global_missing_reason, "not-performed");
  const partial = getCdrExportFields({ cdr: dataFor([0]) });
  assert.equal(partial.cdr_memory, 0);
  assert.equal(partial.cdr_global, null);
  assert.equal(partial.cdr_sum_of_boxes, null);
  assert.equal(partial.cdr_assessment_status, "recorded");
  for (const value of [0.5, 4, "", false, "1"]) {
    const invalid = getCdrExportFields({ cdr: dataFor([1, 0, 0, 0, 0, value]) });
    assert.equal(invalid.cdr_personal_care_missing_reason, "error");
    assert.equal(invalid.cdr_global_missing_reason, "error");
  }
  const full = dataFor([0, 0, 0, 0, 0, 0]);
  assert.equal(getCdrExportFields({ cdr: full }).cdr_global, 0);
  assert.equal(getCdrExportFields({ cdr: full }).cdr_assessment_status, "completed");
  const other = getCdrExportFields({ cdr: { ...full, scoring_version: "future" } });
  assert.equal(other.cdr_sum_of_boxes, null);
  assert.equal(other.cdr_global_missing_reason, "error");
  assert.equal(getCdrExportFields({ cdr: dataFor([0]), cdr_aborted: { reason: "Sonstiges" } }).cdr_assessment_status, "aborted");
});
