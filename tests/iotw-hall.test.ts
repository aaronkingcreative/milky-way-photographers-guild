import test from "node:test";
import assert from "node:assert/strict";
import { thinWeekNote } from "@/lib/iotw-hall";

test("thin weeks get a note in Aaron's voice, full weeks do not", () => {
  assert.equal(thinWeekNote(3), "");
  assert.equal(thinWeekNote(5), "");
  assert.match(thinWeekNote(2), /^We only had two entries this week, so these two take the top spots\. Keep submitting so we have more contenders every week!$/);
  assert.match(thinWeekNote(1), /only had one entry/);
  assert.ok(!/—/.test(thinWeekNote(2)));
});
