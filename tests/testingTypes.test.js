import assert from "node:assert/strict";
import test from "node:test";
import {
  createTestingTypeQuestions,
  TESTING_TYPE_OPTION_COUNT,
  TESTING_TYPE_QUESTION_COUNT,
  TESTING_TYPES,
} from "../src/games/testingTypes.js";

test("testing types are complete, unique, and in alphabetical order", () => {
  assert.deepEqual(TESTING_TYPES.map((type) => type.name), [
    "A/B Testing",
    "AC Testing",
    "Accessibility Testing",
    "Automated E2E Testing",
    "Automated Unit Testing",
    "Black Box Testing",
    "Compatibility Testing",
    "Exploratory Testing",
    "Load Testing",
    "Localization Testing",
    "Penetration Testing",
    "Performance Testing",
    "Regression Testing",
    "Sanity Testing",
    "Soak Testing",
    "Smoke Testing",
    "Stress Testing",
    "System Integration Testing",
    "User Acceptance Testing",
    "White Box Testing",
  ]);
  assert.equal(new Set(TESTING_TYPES.map((type) => type.id)).size, TESTING_TYPES.length);
});

test("each round has ten unique questions in alphabetical order", () => {
  const questions = createTestingTypeQuestions(() => 0.37);
  const typeIndexes = new Map(TESTING_TYPES.map((type, index) => [type.id, index]));

  assert.equal(questions.length, TESTING_TYPE_QUESTION_COUNT);
  assert.equal(new Set(questions.map(({ answer }) => answer.id)).size, TESTING_TYPE_QUESTION_COUNT);
  questions.forEach(({ answer, options }, index) => {
    if (index > 0) {
      assert.ok(typeIndexes.get(questions[index - 1].answer.id) < typeIndexes.get(answer.id));
    }
    assert.equal(options.length, TESTING_TYPE_OPTION_COUNT);
    assert.equal(new Set(options.map((option) => option.id)).size, TESTING_TYPE_OPTION_COUNT);
    assert.ok(options.some((option) => option.id === answer.id));
  });
});
