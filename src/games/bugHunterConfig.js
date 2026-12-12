export const BUG_HUNTER_CONFIG = {
  durationSeconds: 60,
  initialSpecialObjects: 8,
  specialObjectIntervalSeconds: 10,
  counts: {
    defects: 5,
    insights: 8,
    serverErrors: 2,
    customerCases: 2,
    brokenPipelines: 2,
    interruptPriorities: 2,
    tools: 3,
    people: 2,
  },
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
    toolCatchCount: 2,
    regressionChance: 0.1,
    regressionAddedDefects: 2,
    personAddedDefects: 2,
    catchRadiusBonus: 42,
    catchBonusSeconds: 10,
  },
  hazards: [
    { id: "serverError", countKey: "serverErrors", label: "TEST ENVIRONMENT DOWN", tag: "500" },
    { id: "customerCase", countKey: "customerCases", label: "CUSTOMER CASE", tag: "CASE" },
    { id: "interruptPriorities", countKey: "interruptPriorities", label: "NEW PRIORITY", tag: "INTERRUPT" },
    { id: "brokenPipeline", countKey: "brokenPipelines", label: "BROKEN PIPELINE", tag: "PIPELINE" },
  ],
  messages: {
    defect: "DEFECT FOUND! +{points} PTS",
    defectRegression: "DEFECT FOUND! +{points} PTS\nREGRESSION! {count} NEW BUGS APPEARED.",
    insight: "USEFUL INSIGHT! +{points} BONUS PTS",
    hazard: "{label}! FROZEN FOR {seconds} SECONDS.",
    toolGood: "GOOD TOOL USAGE! AUTO-CAUGHT {count} BUGS.",
    toolFreeze: "TOOL BACKFIRED! FROZEN FOR {seconds} SECONDS.",
    toolTime: "TOOL BACKFIRED! LOST {seconds} SECONDS.",
    person: "TEAMMATE BOOST! CATCH RANGE UP; {count} MORE BUGS KNOWN.",
    win: "ALL DEFECTS FOUND! ROOM CLEARED.",
    lose: "TIME'S UP! {count} DEFECTS LEFT.",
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

export function rollBadToolEffect(random = Math.random) {
  return random() < 0.5 ? "freeze" : "time";
}

export function rollRegression(random = Math.random) {
  return random() < BUG_HUNTER_CONFIG.effects.regressionChance;
}
