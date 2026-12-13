import test from "node:test";
import assert from "node:assert/strict";
import { thinWeekNote } from "@/lib/iotw-hall";

test("thin weeks get a note in Aaron's voice, full weeks do not", () => {
  assert.equal(thinWeekNote(3), "");
  assert.equal(thinWeekNote(5), "");
  assert.deepEqual(thinWeekNote(2), ["We only had two entries this week, so these two take the top spots.", "Keep submitting, so every week has more contenders to choose from!"]);
  assert.match(String(thinWeekNote(1)), /only had one entry/);
  assert.ok(!/—/.test(String(thinWeekNote(2))));
});
