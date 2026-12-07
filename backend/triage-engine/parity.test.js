const fs = require("fs");
const path = require("path");
const { evaluateTriage, reconcileWithAiSuggestion, TRIAGE } = require("./rules");

const fixturesPath = path.resolve(__dirname, "../../shared-fixtures/triage-cases.json");
const cases = JSON.parse(fs.readFileSync(fixturesPath, "utf8"));

describe("Triage Rule Parity & Non-Downgrade Safety (Node.js)", () => {
  test("shared fixture contains at least 30 test cases", () => {
    expect(cases.length).toBeGreaterThanOrEqual(30);
  });

  test.each(cases)("$id: $description -> $expectedLevel", ({ input, expectedLevel }) => {
    const result = evaluateTriage(input);
    expect(result.level).toBe(expectedLevel);
    expect(result.disclaimer).toContain("not a final medical diagnosis");
  });

  test("reconcileWithAiSuggestion only escalates and never downgrades", () => {
    const redRule = { level: TRIAGE.RED, reasons: ["Red flag"], disclaimer: "d" };
    expect(reconcileWithAiSuggestion(redRule, TRIAGE.GREEN).level).toBe(TRIAGE.RED);
    expect(reconcileWithAiSuggestion(redRule, TRIAGE.YELLOW).level).toBe(TRIAGE.RED);

    const yellowRule = { level: TRIAGE.YELLOW, reasons: ["Yellow"], disclaimer: "d" };
    expect(reconcileWithAiSuggestion(yellowRule, TRIAGE.GREEN).level).toBe(TRIAGE.YELLOW);
    expect(reconcileWithAiSuggestion(yellowRule, TRIAGE.RED).level).toBe(TRIAGE.RED);

    const greenRule = { level: TRIAGE.GREEN, reasons: ["Green"], disclaimer: "d" };
    expect(reconcileWithAiSuggestion(greenRule, TRIAGE.YELLOW).level).toBe(TRIAGE.YELLOW);
    expect(reconcileWithAiSuggestion(greenRule, TRIAGE.RED).level).toBe(TRIAGE.RED);
  });

  test("covers skin_issue and allergy YELLOW thresholds cleanly", () => {
    expect(
      evaluateTriage({
        condition: "skin_issue",
        ageGroup: "adult_18_59y",
        durationDays: 5,
        severity: 4,
        flags: [],
      }).level
    ).toBe(TRIAGE.YELLOW);

    expect(
      evaluateTriage({
        condition: "allergy",
        ageGroup: "adult_18_59y",
        durationDays: 1,
        severity: 5,
        flags: [],
      }).level
    ).toBe(TRIAGE.YELLOW);
  });
});
