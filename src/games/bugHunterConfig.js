export const BUG_HUNTER_CONFIG = {
  durationSeconds: 60,
  finalFrenzy: {
    triggerSeconds: 10,
    addedDefects: 3,
    scoreMultiplier: 2,
  },
  initialSpecialObjects: 8,
  specialObjectIntervalSeconds: 8,
  counts: {
    defects: 10,
    insights: 8,
    serverErrors: 2,
    customerCases: 2,
    brokenPipelines: 3,
    interruptPriorities: 2,
    tools: 3,
    people: 2,
  },
  initialVisibleDefects: 4,
  defectRevealIntervalSeconds: 7,
  points: {
    defect: 100,
    insight: 200,
  },
  player: {
    speed: 220,
    radius: 11,
    catchRadius: 22,
  },
  effects: {
    freezeSeconds: 3,
    timePenaltySeconds: 8,
    toolGoodChance: 0.5,
    toolRevealChance: 0.2,
    toolCatchCount: 2,
    regressionChance: 0.1,
    regressionAddedDefects: 2,
    personAddedDefects: 1,
    personRevealDefects: 3,
  },
  hazards: [
    { id: "serverError", countKey: "serverErrors", label: "TEST ENVIRONMENT DOWN", tag: "500" },
    { id: "customerCase", countKey: "customerCases", label: "CUSTOMER CASE", tag: "CASE" },
    { id: "interruptPriorities", countKey: "interruptPriorities", label: "NEW PRIORITY", tag: "INTERRUPT" },
    { id: "brokenPipeline", countKey: "brokenPipelines", label: "BROKEN PIPELINE", tag: "PIPELINE" },
  ],
  messages: {
    defect: "DEFECT FIXED! +{points} PTS",
    defectRegression: "DEFECT FIXED! +{points} PTS\nREGRESSION! {count} NEW BUGS APPEARED.",
    toolReveal: "TOOL REVEALED A HIDDEN BUG EARLY!",
    insight: "USEFUL INSIGHT! +{points} BONUS PTS",
    hazard: "{label}! FROZEN FOR {seconds} SECONDS.",
    toolGood: "GOOD TOOL USAGE! AUTO-CAUGHT {count} BUGS.",
    toolFreeze: "TOOL BACKFIRED! FROZEN FOR {seconds} SECONDS.",
    toolTime: "TOOL BACKFIRED! LOST {seconds} SECONDS.",
    person: "TEAMMATE ADDED {added} BUG; REVEALED {revealed} HIDDEN BUGS.",
    finalFrenzy: "FINAL FRENZY! {count} NEW BUGS! BUG POINTS x{multiplier}.",
    win: "ALL DEFECTS ZAPPED! LET'S SHIP IT!.",
    lose: "TIME'S UP! SHIPPING WITH {count} KNOWN DEFECTS.",
  },
};

const SPECIAL_OBJECT_TYPES = [
  { type: "insight", countKey: "insights" },
  { type: "tool", countKey: "tools" },
  { type: "person", countKey: "people" },
  ...BUG_HUNTER_CONFIG.hazards.map((hazard) => ({
    type: "hazard",
    countKey: hazard.countKey,
    hazard,
  })),
];

export function takeNextSpecialObject(spawnedCounts, random = Math.random) {
  const available = [];
  SPECIAL_OBJECT_TYPES.forEach((specialObject) => {
    const remaining = BUG_HUNTER_CONFIG.counts[specialObject.countKey]
      - (spawnedCounts[specialObject.countKey] || 0);
    for (let index = 0; index < remaining; index += 1) {
      available.push(specialObject);
    }
  });

  if (available.length === 0) return null;

  const selection = available[Math.floor(random() * available.length)];
  spawnedCounts[selection.countKey] = (spawnedCounts[selection.countKey] || 0) + 1;
  return selection;
}

export function getDefectRevealCount(hiddenRemaining, requestedCount) {
  return Math.max(0, Math.min(hiddenRemaining, requestedCount));
}

export function getDueDefectRevealCount(elapsedMilliseconds, nextRevealAt, hiddenRemaining) {
  if (hiddenRemaining <= 0 || elapsedMilliseconds < nextRevealAt) return 0;

  const intervalMilliseconds = BUG_HUNTER_CONFIG.defectRevealIntervalSeconds * 1000;
  const intervalsElapsed = Math.floor((elapsedMilliseconds - nextRevealAt) / intervalMilliseconds) + 1;
  return getDefectRevealCount(hiddenRemaining, intervalsElapsed);
}

export function shouldStartFinalFrenzy(timeLeft, frenzyStarted) {
  return !frenzyStarted && timeLeft > 0 && timeLeft <= BUG_HUNTER_CONFIG.finalFrenzy.triggerSeconds;
}

export function getDefectPoints(basePoints, finalFrenzyActive) {
  return finalFrenzyActive
    ? basePoints * BUG_HUNTER_CONFIG.finalFrenzy.scoreMultiplier
    : basePoints;
}

export function formatBugHunterMessage(key, values = {}) {
  const template = BUG_HUNTER_CONFIG.messages[key];
  if (!template) throw new Error(`Unknown Bug Hunter message: ${key}`);
  return template.replace(/\{(\w+)\}/g, (match, name) => {
    if (!(name in values)) throw new Error(`Missing Bug Hunter message value: ${name}`);
    return String(values[name]);
  });
}

export function rollToolOutcome(random = Math.random) {
  return random() < BUG_HUNTER_CONFIG.effects.toolGoodChance ? "good" : "bad";
}

export function rollToolReveal(random = Math.random) {
  return random() < BUG_HUNTER_CONFIG.effects.toolRevealChance;
}

export function rollBadToolEffect(random = Math.random) {
  return random() < 0.5 ? "freeze" : "time";
}

export function rollRegression(random = Math.random) {
  return random() < BUG_HUNTER_CONFIG.effects.regressionChance;
}
