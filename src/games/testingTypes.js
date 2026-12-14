export const TESTING_TYPE_QUESTION_COUNT = 10;
export const TESTING_TYPE_OPTION_COUNT = 8;

export const TESTING_TYPES = [
  { id: "a-b-testing", name: "A/B Testing", illustration: "split" },
  { id: "ac-testing", name: "AC Testing", illustration: "criteria" },
  { id: "accessibility-testing", name: "Accessibility Testing", illustration: "accessibility" },
  { id: "automated-e2e-testing", name: "Automated E2E Testing", illustration: "pipeline" },
  { id: "automated-unit-testing", name: "Automated Unit Testing", illustration: "unit" },
  { id: "black-box-testing", name: "Black Box Testing", illustration: "blackBox" },
  { id: "compatibility-testing", name: "Compatibility Testing", illustration: "devices" },
  { id: "exploratory-testing", name: "Exploratory Testing", illustration: "explore" },
  { id: "load-testing", name: "Load Testing", illustration: "load" },
  { id: "localization-testing", name: "Localization Testing", illustration: "localize" },
  { id: "penetration-testing", name: "Penetration Testing", illustration: "security" },
  { id: "performance-testing", name: "Performance Testing", illustration: "performance" },
  { id: "regression-testing", name: "Regression Testing", illustration: "regression" },
  { id: "sanity-testing", name: "Sanity Testing", illustration: "sanity" },
  { id: "soak-testing", name: "Soak Testing", illustration: "soak" },
  { id: "smoke-testing", name: "Smoke Testing", illustration: "smoke" },
  { id: "stress-testing", name: "Stress Testing", illustration: "stress" },
  { id: "system-integration-testing", name: "System Integration Testing", illustration: "integration" },
  { id: "user-acceptance-testing", name: "User Acceptance Testing", illustration: "acceptance" },
  { id: "white-box-testing", name: "White Box Testing", illustration: "whiteBox" },
];

export function shuffle(items, random = Math.random) {
  const shuffled = [...items];

  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]];
  }

  return shuffled;
}

export function createTestingTypeQuestions(random = Math.random) {
  const selectedTypes = shuffle(TESTING_TYPES, random)
    .slice(0, TESTING_TYPE_QUESTION_COUNT)
    .sort((first, second) => TESTING_TYPES.indexOf(first) - TESTING_TYPES.indexOf(second));

  return selectedTypes.map((answer) => {
    const distractors = shuffle(
      TESTING_TYPES.filter((type) => type.id !== answer.id),
      random,
    ).slice(0, TESTING_TYPE_OPTION_COUNT - 1);

    return {
      answer,
      options: shuffle([answer, ...distractors], random),
    };
  });
}
