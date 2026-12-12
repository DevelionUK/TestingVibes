import assert from "node:assert/strict";
import test from "node:test";
import { createGameRound, TERMINOLOGY } from "../src/games/termsOfAgreement.js";

test("a round deals six unique terms and asks four distinct questions from that hand", () => {
  const { hand, questions } = createGameRound(() => 0.37);
  const handIds = new Set(hand.map((term) => term.id));

  assert.equal(hand.length, 6);
  assert.equal(handIds.size, 6);
  assert.equal(questions.length, 4);
  assert.equal(new Set(questions.map((term) => term.id)).size, 4);
  assert.ok(questions.every((term) => handIds.has(term.id)));
});

test("the full requested term list is available and a new draw can differ", () => {
  assert.deepEqual(TERMINOLOGY.map((term) => term.name), [
    "Smoke Testing",
    "Root Cause Analysis",
    "Quality Engineering",
    "Defect",
    "A11y",
    "Performance Testing",
    "Exploratory Testing",
    "Soak Testing",
    "Regression Testing",
    "Verification Testing",
    "Tech Debt",
    "Observability",
  ]);
  assert.equal(TERMINOLOGY.length, 12);
  assert.equal(new Set(TERMINOLOGY.map((term) => term.id)).size, 12);

  const firstHand = createGameRound(() => 0).hand.map((term) => term.id).sort();
  const secondHand = createGameRound(() => 0.999999).hand.map((term) => term.id).sort();
  assert.notDeepEqual(firstHand, secondHand);
});
