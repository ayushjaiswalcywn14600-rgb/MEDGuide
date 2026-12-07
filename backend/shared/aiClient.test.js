const http = require("http");
const { env } = require("./env");
const { getAiTriageSuggestion } = require("./aiClient");

describe("AI Client Safety, Fallback & Circuit Breaker", () => {
  const origBaseUrl = env.AI_SERVICE_BASE_URL;

  afterEach(() => {
    env.AI_SERVICE_BASE_URL = origBaseUrl;
  });

  it("short-circuits immediately without network call when ruleResult is RED", async () => {
    const ruleResult = { level: "RED", reasons: ["Chest pain"] };
    const result = await getAiTriageSuggestion({ condition: "fever" }, ruleResult);
    expect(result).toEqual(ruleResult);
  });

  it("falls back safely to ruleResult when AI service is unreachable", async () => {
    env.AI_SERVICE_BASE_URL = "http://127.0.0.1:59999";
    const ruleResult = { level: "GREEN", reasons: ["Mild"] };
    const result = await getAiTriageSuggestion(
      { condition: "fever", ageGroup: "adult_18_59y", durationDays: 1, severity: 3 },
      ruleResult
    );
    expect(result.level).toBe("GREEN");
    expect(result.fallbackUsed).toBe(true);
  });

  it("handles successful AI service response from local HTTP mock", async () => {
    const server = http.createServer((_req, res) => {
      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ level: "YELLOW", aiSuggestedLevel: "YELLOW" }));
    });

    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = server.address().port;
    env.AI_SERVICE_BASE_URL = `http://127.0.0.1:${port}`;

    try {
      const res = await getAiTriageSuggestion(
        { condition: "fever", ageGroup: "adult_18_59y", durationDays: 1, severity: 3 },
        { level: "GREEN", reasons: ["Mild"] }
      );
      expect(res.aiSuggestedLevel).toBe("YELLOW");
    } finally {
      await new Promise((resolve) => server.close(resolve));
    }
  });
});
