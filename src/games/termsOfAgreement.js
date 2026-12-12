export const TERMINOLOGY = [
  {
    id: "smoke-testing",
    name: "Smoke Testing",
    definition: "A quick check of core functions to decide if a build is stable enough for deeper testing.",
    source: "https://www.ministryoftesting.com/glossary/smoke-testing",
  },
  {
    id: "root-cause-analysis",
    name: "Root Cause Analysis",
    definition: "A structured investigation that traces an issue past its symptoms to the underlying cause.",
    source: "https://www.ministryoftesting.com/glossary",
  },
  {
    id: "quality-engineering",
    name: "Quality Engineering",
    definition: "A holistic approach to building quality into a product, its processes, and the whole team.",
    source: "https://www.ministryoftesting.com/glossary/quality-engineering",
  },
  {
    id: "defect",
    name: "Defect",
    definition: "A flaw in software that causes an incorrect, unexpected, or unintended result.",
    source: "https://www.ministryoftesting.com/glossary/defect",
  },
  {
    id: "a11y",
    name: "A11y",
    definition: "Short for accessibility: designing software so people with diverse abilities can use it.",
    source: "https://www.ministryoftesting.com/glossary/a11y",
  },
  {
    id: "performance-testing",
    name: "Performance Testing",
    definition: "Testing that reveals risks in speed, stability, resource use, and behavior under different workloads.",
    source: "https://www.ministryoftesting.com/glossary/performance-testing",
  },
  {
    id: "exploratory-testing",
    name: "Exploratory Testing",
    definition: "An approach where learning, designing, and executing tests happen together to investigate risk.",
    source: "https://www.ministryoftesting.com/glossary/exploratory-testing",
  },
  {
    id: "soak-testing",
    name: "Soak Testing",
    definition: "Running a system under steady load for an extended time to expose problems that emerge gradually.",
    source: "https://www.ministryoftesting.com/glossary/soak-testing",
  },
  {
    id: "regression-testing",
    name: "Regression Testing",
    definition: "Rechecking existing behavior after a change to uncover unintended breakage.",
    source: "https://www.ministryoftesting.com/glossary/regression-testing",
  },
  {
    id: "verification-testing",
    name: "Verification Testing",
    definition: "Checking a work product against specified requirements to confirm it meets them.",
    source: "https://www.ministryoftesting.com/glossary/verification-testing",
  },
  {
    id: "tech-debt",
    name: "Tech Debt",
    definition: "Accumulated shortcuts or unfinished work that compete with current work and capacity.",
    source: "https://www.ministryoftesting.com/glossary/tech-debt",
  },
  {
    id: "observability",
    name: "Observability",
    definition: "Using signals such as logs, metrics, and traces to infer internal state and diagnose behavior.",
    source: "https://www.ministryoftesting.com/glossary/observability",
  },
];

export function shuffle(items, random = Math.random) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

export function createGameRound(random = Math.random) {
  const hand = shuffle(TERMINOLOGY, random).slice(0, 6);
  const questions = shuffle(hand, random).slice(0, 4);
  return { hand, questions };
}
