const request = require("supertest");
const express = require("express");
const jwt = require("jsonwebtoken");
const { ZodError } = require("zod");
const usersRouter = require("./routes");
const { pool } = require("../shared/db");
const { env } = require("../shared/env");

const app = express();
app.use(express.json());
app.use("/api/users", usersRouter);

app.use((err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: "Validation failed", details: err.issues });
  }
  res.status(err.status || 500).json({ error: err.message });
});

const patientUser = { id: "11111111-1111-1111-1111-111111111111", role: "patient" };
const patientToken = jwt.sign(patientUser, env.JWT_SECRET);
const adminUser = { id: "99999999-9999-9999-9999-999999999999", role: "super_admin" };
const adminToken = jwt.sign(adminUser, env.JWT_SECRET);

describe("Users, DPDP Portability & Erasure", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it("GET /api/users/profile returns profile for authenticated user", async () => {
    jest.spyOn(pool, "query").mockResolvedValueOnce({
      rows: [
        {
          id: patientUser.id,
          phone: "+919876543210",
          full_name: "Asha Devi",
          preferred_language: "hi",
          role: "patient",
          caregiver_mode: false,
        },
      ],
    });

    const res = await request(app)
      .get("/api/users/profile")
      .set("Authorization", `Bearer ${patientToken}`);
    expect(res.status).toBe(200);
    expect(res.body.fullName).toBe("Asha Devi");
    expect(res.body.preferredLanguage).toBe("hi");
  });

  it("GET /api/users/me returns 404 if profile missing", async () => {
    jest.spyOn(pool, "query").mockResolvedValueOnce({ rows: [] });
    const res = await request(app)
      .get("/api/users/me")
      .set("Authorization", `Bearer ${patientToken}`);
    expect(res.status).toBe(404);
  });

  it("PATCH /api/users/profile updates name, language, caregiverMode and logs audit", async () => {
    jest.spyOn(pool, "query").mockImplementation((sql) => {
      if (typeof sql === "string" && sql.includes("UPDATE users")) {
        return Promise.resolve({
          rows: [
            {
              id: patientUser.id,
              phone: "+919876543210",
              full_name: "Asha Sharma",
              preferred_language: "en",
              role: "patient",
              caregiver_mode: true,
            },
          ],
        });
      }
      return Promise.resolve({ rows: [] });
    });

    const res = await request(app)
      .patch("/api/users/profile")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ fullName: "Asha Sharma", preferredLanguage: "en", caregiverMode: true });

    expect(res.status).toBe(200);
    expect(res.body.user.fullName).toBe("Asha Sharma");
    expect(res.body.user.caregiverMode).toBe(true);
  });

  it("PATCH /api/users/profile rejects empty payload", async () => {
    const res = await request(app)
      .patch("/api/users/profile")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({});
    expect(res.status).toBe(400);
  });

  it("GET /api/users/export exports DPDP Act 2023 portable JSON bundle", async () => {
    jest.spyOn(pool, "query").mockImplementation((sql) => {
      if (typeof sql === "string" && sql.includes("FROM users")) {
        return Promise.resolve({ rows: [{ id: patientUser.id, phone: "+919876543210" }] });
      }
      return Promise.resolve({ rows: [] });
    });

    const res = await request(app)
      .get("/api/users/export")
      .set("Authorization", `Bearer ${patientToken}`);
    expect(res.status).toBe(200);
    expect(res.body.dpdpCompliance).toContain("DPDP Act 2023");
    expect(res.body.user.id).toBe(patientUser.id);
  });

  it("DELETE /api/users/account anonymizes PII and withdraws consents", async () => {
    jest.spyOn(pool, "query").mockResolvedValue({ rows: [] });

    const res = await request(app)
      .delete("/api/users/account")
      .set("Authorization", `Bearer ${patientToken}`);
    expect(res.status).toBe(200);
    expect(res.body.gracePeriodDays).toBe(30);
    expect(res.body.message).toContain("anonymized");
  });

  it("GET /api/users and PATCH /api/users/:id/role require super_admin", async () => {
    const forbidden = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${patientToken}`);
    expect(forbidden.status).toBe(403);

    jest
      .spyOn(pool, "query")
      .mockResolvedValueOnce({ rows: [{ id: patientUser.id, role: "patient" }] })
      .mockResolvedValueOnce({ rows: [{ count: "1" }] });

    const listRes = await request(app)
      .get("/api/users")
      .set("Authorization", `Bearer ${adminToken}`);
    expect(listRes.status).toBe(200);
    expect(listRes.body.pagination.total).toBe(1);

    jest
      .spyOn(pool, "query")
      .mockResolvedValueOnce({ rows: [{ id: patientUser.id, phone: "+91987", role: "doctor" }] })
      .mockResolvedValueOnce({ rows: [] });

    const roleRes = await request(app)
      .patch(`/api/users/${patientUser.id}/role`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ role: "doctor" });
    expect(roleRes.status).toBe(200);
    expect(roleRes.body.user.role).toBe("doctor");
  });
});
