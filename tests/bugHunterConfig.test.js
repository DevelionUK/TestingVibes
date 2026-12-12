import assert from "node:assert/strict";
import test from "node:test";
import {
  BUG_HUNTER_CONFIG,
  formatBugHunterMessage,
  rollBadToolEffect,
  rollRegression,
  rollToolOutcome,
  takeNextSpecialObject,
} from "../src/games/bugHunterConfig.js";

test("tool outcomes use an even good/bad split and bad rolls choose a penalty", () => {
  assert.equal(rollToolOutcome(() => 0.49), "good");
  assert.equal(rollToolOutcome(() => 0.5), "bad");
  assert.equal(rollBadToolEffect(() => 0.49), "freeze");
  assert.equal(rollBadToolEffect(() => 0.5), "time");
});

test("regressions occur on a 10% roll and report both the score and added bugs", () => {
  assert.equal(rollRegression(() => 0.099), true);
  assert.equal(rollRegression(() => 0.1), false);
  assert.equal(
    formatBugHunterMessage("defectRegression", { points: 100, count: 2 }),
    "DEFECT FOUND! +100 PTS\nREGRESSION! 2 NEW BUGS APPEARED.",
  );
});

test("object popup messages interpolate their configured values", () => {
  assert.equal(
    formatBugHunterMessage("person", { count: 2 }),
    "TEAMMATE BOOST! CATCH RANGE UP; 2 MORE BUGS APPEARED.",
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
