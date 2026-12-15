import assert from "node:assert/strict";
import test from "node:test";
import {
  BUG_HUNTER_CONFIG,
  formatBugHunterMessage,
  getDefectPoints,
  getDefectRevealCount,
  getDueDefectRevealCount,
  rollBadToolEffect,
  rollRegression,
  rollToolReveal,
  rollToolOutcome,
  shouldStartFinalFrenzy,
  takeNextSpecialObject,
} from "../src/games/bugHunterConfig.js";

test("final frenzy starts once at the configured countdown and doubles bug points", () => {
  const { triggerSeconds } = BUG_HUNTER_CONFIG.finalFrenzy;

  assert.equal(shouldStartFinalFrenzy(triggerSeconds + 0.1, false), false);
  assert.equal(shouldStartFinalFrenzy(triggerSeconds, false), true);
  assert.equal(shouldStartFinalFrenzy(triggerSeconds - 1, true), false);
  assert.equal(shouldStartFinalFrenzy(0, false), false);
  assert.equal(getDefectPoints(BUG_HUNTER_CONFIG.points.defect, false), 100);
  assert.equal(getDefectPoints(BUG_HUNTER_CONFIG.points.defect, true), 200);
});

test("tool outcomes use an even good/bad split and bad rolls choose a penalty", () => {
  assert.equal(rollToolOutcome(() => 0.49), "good");
  assert.equal(rollToolOutcome(() => 0.5), "bad");
  assert.equal(rollToolReveal(() => 0.199), true);
  assert.equal(rollToolReveal(() => 0.2), false);
  assert.equal(rollBadToolEffect(() => 0.49), "freeze");
  assert.equal(rollBadToolEffect(() => 0.5), "time");
});

test("regressions occur on a 10% roll and report both the score and added bugs", () => {
  assert.equal(rollRegression(() => 0.099), true);
  assert.equal(rollRegression(() => 0.1), false);
  assert.equal(
    formatBugHunterMessage("defectRegression", { points: 100, count: 2 }),
    "DEFECT FIXED! +100 PTS\nREGRESSION! 2 NEW BUGS APPEARED.",
  );
});

test("hidden defects reveal on each configured interval and never exceed the hidden count", () => {
  const interval = BUG_HUNTER_CONFIG.defectRevealIntervalSeconds * 1000;

  assert.equal(getDueDefectRevealCount(interval - 1, interval, 6), 0);
  assert.equal(getDueDefectRevealCount(interval, interval, 6), 1);
  assert.equal(getDueDefectRevealCount(interval * 3, interval, 6), 3);
  assert.equal(getDueDefectRevealCount(interval * 6, interval, 2), 2);
  assert.equal(getDefectRevealCount(2, 3), 2);
});

test("object popup messages interpolate their configured values", () => {
  assert.equal(
    formatBugHunterMessage("person", { added: 1, revealed: 3 }),
    "TEAMMATE ADDED 1 BUG; REVEALED 3 HIDDEN BUGS.",
  );
  assert.throws(() => formatBugHunterMessage("missing"), /Unknown Bug Hunter message/);
});

test("special object spawns respect their configured counts", () => {
  const spawnedCounts = {};
  let totalSpawned = 0;
  let specialObject = takeNextSpecialObject(spawnedCounts, () => 0.5);

  while (specialObject) {
    totalSpawned += 1;
    assert.ok(spawnedCounts[specialObject.countKey] <= BUG_HUNTER_CONFIG.counts[specialObject.countKey]);
    specialObject = takeNextSpecialObject(spawnedCounts, () => 0.5);
  }

  const configuredTotal = BUG_HUNTER_CONFIG.counts.insights
    + BUG_HUNTER_CONFIG.counts.tools
    + BUG_HUNTER_CONFIG.counts.people
    + BUG_HUNTER_CONFIG.hazards.reduce(
      (total, hazard) => total + BUG_HUNTER_CONFIG.counts[hazard.countKey],
      0,
    );
  assert.equal(totalSpawned, configuredTotal);
  assert.equal(takeNextSpecialObject(spawnedCounts), null);
});
