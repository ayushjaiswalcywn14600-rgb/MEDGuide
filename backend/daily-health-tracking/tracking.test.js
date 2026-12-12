const request = require("supertest");
const express = require("express");
const jwt = require("jsonwebtoken");
const trackingRouter = require("./routes");
const { pool } = require("../shared/db");
const { env } = require("../shared/env");

const app = express();
app.use(express.json());
app.use("/api/tracking", trackingRouter);

const user = { id: "11111111-1111-1111-1111-111111111111", role: "patient" };
const token = jwt.sign(user, env.JWT_SECRET);

describe("Daily Health Tracking Routes", () => {
  afterEach(() => jest.restoreAllMocks());

  it("GET /api/tracking returns history", async () => {
    jest.spyOn(pool, "query").mockResolvedValueOnce({
      rows: [{ tracked_date: "2026-10-22", steps: 5000 }],
    });

    const res = await request(app)
      .get("/api/tracking?limit=10")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.trackingHistory).toHaveLength(1);
  });

  it("GET /api/tracking/today returns today's entry", async () => {
    jest.spyOn(pool, "query").mockResolvedValueOnce({
      rows: [{ tracked_date: "2026-12-05", water_ml: 2000 }],
    });

    const res = await request(app)
      .get("/api/tracking/today")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.entry.water_ml).toBe(2000);
  });

  it("GET /api/tracking/trends returns summary and timeline", async () => {
    jest
      .spyOn(pool, "query")
      .mockResolvedValueOnce({ rows: [{ total_entries: "5", avg_sleep_hours: "7.2" }] })
      .mockResolvedValueOnce({ rows: [{ tracked_date: "2026-12-01", steps: 7000 }] });

    const res = await request(app)
      .get("/api/tracking/trends?days=30")
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.summary.avg_sleep_hours).toBe("7.2");
    expect(res.body.timeline).toHaveLength(1);
  });

  it("GET /api/tracking/export supports both JSON and CSV", async () => {
    jest.spyOn(pool, "query").mockResolvedValue({
      rows: [
        {
          tracked_date: "2026-12-05",
          sleep_hours: 7,
          water_ml: 2000,
          steps: 8000,
          bp_systolic: 120,
          bp_diastolic: 80,
          blood_sugar: 95,
          temperature_c: 36.8,
          mood: "good",
          weight_kg: 70,
          pain_score: 0,
        },
      ],
    });

    const jsonRes = await request(app)
      .get("/api/tracking/export")
      .set("Authorization", `Bearer ${token}`);
    expect(jsonRes.status).toBe(200);
    expect(jsonRes.body.count).toBe(1);

    const csvRes = await request(app)
      .get("/api/tracking/export?format=csv")
      .set("Authorization", `Bearer ${token}`);
    expect(csvRes.status).toBe(200);
    expect(csvRes.text).toContain("Date,Sleep (hrs),Water (ml)");
    expect(csvRes.text).toContain("2026-12-05,7,2000");
  });
});
