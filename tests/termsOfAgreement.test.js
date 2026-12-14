import assert from "node:assert/strict";
import test from "node:test";
import { createGameRound, TERMINOLOGY } from "../src/games/termsOfAgreement.js";

test("a round deals twelve unique terms and asks six distinct questions from that hand", () => {
  const { hand, questions } = createGameRound(() => 0.37);
  const handIds = new Set(hand.map((term) => term.id));

  assert.equal(hand.length, 12);
  assert.equal(handIds.size, 12);
  assert.equal(questions.length, 6);
  assert.equal(new Set(questions.map((term) => term.id)).size, 6);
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
    "Testability",
    "A/B Testing",
    "Use Case",
    "Ad Hoc Testing",
    "Agile Testing",
    "Behaviour Driven Development",
    "Exploit",
    "Vulnerability",
    "Authorization",
    "Authentication",
    "Load Testing",
    "Localization Testing",
    "Operational Acceptance Testing",
    "System Integration Testing",
    "Unit Testing",
    "Usability",
    "Penetration Testing",
    "Automated Test",
    "Test Automation",
    "Maturity Model",
    "Risk",
  ]);
  assert.equal(TERMINOLOGY.length, 33);
  assert.equal(new Set(TERMINOLOGY.map((term) => term.id)).size, 33);
  assert.ok(TERMINOLOGY.every((term) => term.definition && term.source));

  const firstHand = createGameRound(() => 0).hand.map((term) => term.id).sort();
  const secondHand = createGameRound(() => 0.999999).hand.map((term) => term.id).sort();
  assert.notDeepEqual(firstHand, secondHand);
});
