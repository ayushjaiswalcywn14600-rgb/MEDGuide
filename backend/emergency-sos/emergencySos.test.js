const request = require("supertest");
const express = require("express");
const jwt = require("jsonwebtoken");
const { ZodError } = require("zod");
const emergencyRouter = require("./routes");
const { pool } = require("../shared/db");
const { env } = require("../shared/env");

const app = express();
app.use(express.json());
app.use("/api/emergency-sos", emergencyRouter);

app.use((err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: "Validation failed", details: err.issues });
  }
  res.status(err.status || 500).json({ error: err.message });
});

const testUser = { id: "11111111-1111-1111-1111-111111111111", role: "patient" };
const token = jwt.sign(testUser, env.JWT_SECRET);
const adminUser = { id: "99999999-9999-9999-9999-999999999999", role: "super_admin" };
const adminToken = jwt.sign(adminUser, env.JWT_SECRET);

describe("Phase 6: Emergency SOS Protocol (Safety-Critical)", () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe("POST /api/emergency-sos/trigger", () => {
    it("triggers SOS from home button with 30s cancellation window and pending status", async () => {
      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("INSERT INTO sos_events")) {
          return Promise.resolve({
            rows: [
              {
                id: "sos-1",
                user_id: testUser.id,
                latitude: 28.5672,
                longitude: 77.21,
                triggered_from: "home_button",
                status: "pending_confirmation",
                address: "New Delhi NCR (28.5672, 77.2100)",
                share_token: "mock-token-123",
              },
            ],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/trigger")
        .set("Authorization", `Bearer ${token}`)
        .send({ latitude: 28.5672, longitude: 77.21, triggeredFrom: "home_button" });

      expect(res.status).toBe(201);
      expect(res.body.eventId).toBe("sos-1");
      expect(res.body.status).toBe("pending_confirmation");
      expect(res.body.requiresConfirmation).toBe(true);
      expect(res.body.cancellationWindowSeconds).toBe(30);
      expect(res.body.emergencyNumbers.national).toBe("112");
      expect(res.body.emergencyNumbers.ambulance).toBe("108");
    });

    it("triggers SOS from red_triage with immediate dispatch and no cancellation window", async () => {
      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("INSERT INTO sos_events")) {
          return Promise.resolve({
            rows: [
              {
                id: "sos-red",
                user_id: testUser.id,
                triggered_from: "red_triage",
                status: "dispatched",
                address: "Bengaluru, Karnataka (12.9644, 77.5755)",
                share_token: "token-red",
              },
            ],
          });
        }
        if (typeof sql === "string" && sql.includes("SELECT e.*, u.full_name")) {
          return Promise.resolve({
            rows: [
              {
                id: "sos-red",
                user_id: testUser.id,
                share_token: "token-red",
                address: "Bengaluru",
              },
            ],
          });
        }
        if (typeof sql === "string" && sql.includes("SELECT name, phone FROM emergency_contacts")) {
          return Promise.resolve({
            rows: [{ name: "Brother", phone: "+919876543210" }],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/trigger")
        .set("Authorization", `Bearer ${token}`)
        .send({ latitude: 12.9644, longitude: 77.5755, triggeredFrom: "red_triage" });

      expect(res.status).toBe(201);
      expect(res.body.status).toBe("dispatched");
      expect(res.body.requiresConfirmation).toBe(false);
    });
  });

  describe("POST /api/emergency-sos/:eventId/confirm", () => {
    it("confirms pending SOS and dispatches emergency services", async () => {
      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("SELECT * FROM sos_events WHERE id")) {
          return Promise.resolve({
            rows: [{ id: "sos-1", user_id: testUser.id, status: "pending_confirmation" }],
          });
        }
        if (typeof sql === "string" && sql.includes("SELECT e.*, u.full_name")) {
          return Promise.resolve({
            rows: [{ id: "sos-1", user_id: testUser.id, share_token: "token-1" }],
          });
        }
        if (typeof sql === "string" && sql.includes("SELECT name, phone FROM emergency_contacts")) {
          return Promise.resolve({ rows: [] });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/sos-1/confirm")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("dispatched");
    });
  });

  describe("POST /api/emergency-sos/:eventId/cancel", () => {
    it("successfully cancels SOS within safe 30-second window", async () => {
      const recentTimestamp = new Date(Date.now() - 5000).toISOString(); // 5 seconds ago

      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("SELECT * FROM sos_events WHERE id")) {
          return Promise.resolve({
            rows: [
              {
                id: "sos-1",
                user_id: testUser.id,
                status: "pending_confirmation",
                created_at: recentTimestamp,
              },
            ],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/sos-1/cancel")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("cancelled");
      expect(res.body.message).toContain("successfully cancelled");
    });

    it("rejects cancellation and auto-escalates when 30-second window has expired", async () => {
      const expiredTimestamp = new Date(Date.now() - 35000).toISOString(); // 35 seconds ago

      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("SELECT * FROM sos_events WHERE id")) {
          return Promise.resolve({
            rows: [
              {
                id: "sos-1",
                user_id: testUser.id,
                status: "pending_confirmation",
                created_at: expiredTimestamp,
              },
            ],
          });
        }
        if (typeof sql === "string" && sql.includes("SELECT e.*, u.full_name")) {
          return Promise.resolve({
            rows: [{ id: "sos-1", user_id: testUser.id, share_token: "token-1" }],
          });
        }
        if (typeof sql === "string" && sql.includes("SELECT name, phone FROM emergency_contacts")) {
          return Promise.resolve({ rows: [] });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/sos-1/cancel")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(409);
      expect(res.body.expired).toBe(true);
      expect(res.body.dispatched).toBe(true);
    });

    it("returns 409 conflict when trying to cancel an already dispatched event", async () => {
      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("SELECT * FROM sos_events WHERE id")) {
          return Promise.resolve({
            rows: [
              {
                id: "sos-1",
                user_id: testUser.id,
                status: "dispatched",
                created_at: new Date().toISOString(),
              },
            ],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/sos-1/cancel")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(409);
      expect(res.body.error).toContain("Already dispatched");
    });
  });

  describe("POST /api/emergency-sos/:eventId/auto-escalate", () => {
    it("escalates and dispatches pending event", async () => {
      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("SELECT * FROM sos_events WHERE id")) {
          return Promise.resolve({
            rows: [{ id: "sos-1", user_id: testUser.id, status: "pending_confirmation" }],
          });
        }
        if (typeof sql === "string" && sql.includes("SELECT e.*, u.full_name")) {
          return Promise.resolve({
            rows: [{ id: "sos-1", user_id: testUser.id, share_token: "token-1" }],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/sos-1/auto-escalate")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.status).toBe("dispatched");
    });
  });

  describe("GET /api/emergency-sos/nearby-help", () => {
    it("returns nearest ER and Blood Bank with India national helpline numbers", async () => {
      const res = await request(app).get("/api/emergency-sos/nearby-help?lat=28.5672&lng=77.2100");

      expect(res.status).toBe(200);
      expect(res.body.nearestER).toBeDefined();
      expect(res.body.nearestER.name).toContain("AIIMS");
      expect(res.body.nearestBloodBank).toBeDefined();
      expect(res.body.emergencyNumbers.national).toBe("112");
      expect(res.body.emergencyNumbers.ambulance).toBe("108");
      expect(res.body.emergencyNumbers.teleManasMentalHealth).toContain("14416");
    });

    it("returns 400 when coordinates are invalid", async () => {
      const res = await request(app).get("/api/emergency-sos/nearby-help?lat=invalid&lng=xyz");
      expect(res.status).toBe(400);
    });
  });

  describe("GET /api/emergency-sos/live/:token", () => {
    it("returns live location data for emergency contacts with valid token", async () => {
      const futureExpiry = new Date(Date.now() + 3600000).toISOString();

      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("FROM sos_events e")) {
          return Promise.resolve({
            rows: [
              {
                id: "sos-1",
                latitude: 28.5672,
                longitude: 77.21,
                address: "New Delhi NCR",
                status: "dispatched",
                dispatched_at: new Date().toISOString(),
                share_expires_at: futureExpiry,
                full_name: "Ayush",
                phone: "+919876543210",
              },
            ],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app).get("/api/emergency-sos/live/valid-token-123");
      expect(res.status).toBe(200);
      expect(res.body.patientName).toBe("Ayush");
      expect(res.body.emergencyNumbers.ambulance).toBe("108");
    });

    it("returns 410 when live location tracking token has expired", async () => {
      const pastExpiry = new Date(Date.now() - 3600000).toISOString();

      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("FROM sos_events e")) {
          return Promise.resolve({
            rows: [{ share_expires_at: pastExpiry }],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app).get("/api/emergency-sos/live/expired-token-123");
      expect(res.status).toBe(410);
      expect(res.body.error).toContain("expired");
    });
  });

  describe("Emergency Contacts Management", () => {
    it("adds an emergency contact", async () => {
      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("SELECT COUNT(*) FROM emergency_contacts")) {
          return Promise.resolve({ rows: [{ count: "1" }] });
        }
        if (typeof sql === "string" && sql.includes("INSERT INTO emergency_contacts")) {
          return Promise.resolve({
            rows: [
              {
                id: "contact-1",
                user_id: testUser.id,
                name: "Pooja Jaiswal",
                phone: "+919876543210",
                relationship: "Sister",
              },
            ],
          });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/contacts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Pooja Jaiswal",
          phone: "+919876543210",
          relationship: "Sister",
        });

      expect(res.status).toBe(201);
      expect(res.body.contact.name).toBe("Pooja Jaiswal");
    });

    it("enforces max 5 emergency contacts limit", async () => {
      jest.spyOn(pool, "query").mockImplementation((sql) => {
        if (typeof sql === "string" && sql.includes("SELECT COUNT(*) FROM emergency_contacts")) {
          return Promise.resolve({ rows: [{ count: "5" }] });
        }
        return Promise.resolve({ rows: [] });
      });

      const res = await request(app)
        .post("/api/emergency-sos/contacts")
        .set("Authorization", `Bearer ${token}`)
        .send({
          name: "Sixth Contact",
          phone: "+919876543211",
        });

      expect(res.status).toBe(400);
      expect(res.body.error).toContain("Maximum 5 emergency contacts allowed");
    });
  });

  describe("GET /api/emergency-sos/admin/events", () => {
    it("denies patient access to admin SOS monitor", async () => {
      const res = await request(app)
        .get("/api/emergency-sos/admin/events")
        .set("Authorization", `Bearer ${token}`);
      expect(res.status).toBe(403);
    });

    it("returns SOS events for super_admin", async () => {
      jest.spyOn(pool, "query").mockResolvedValueOnce({
        rows: [{ id: "sos-1", status: "dispatched", patient_name: "Ayush" }],
      });

      const res = await request(app)
        .get("/api/emergency-sos/admin/events")
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.events).toHaveLength(1);
      expect(res.body.events[0].status).toBe("dispatched");
    });

    it("lists and deletes emergency contacts", async () => {
      jest.spyOn(pool, "query").mockResolvedValueOnce({
        rows: [{ id: "c1", name: "Mom", phone: "+919876543210" }],
      });
      const listRes = await request(app)
        .get("/api/emergency-sos/contacts")
        .set("Authorization", `Bearer ${token}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.contacts).toHaveLength(1);

      jest.spyOn(pool, "query").mockResolvedValueOnce({ rows: [{ id: "c1" }] });
      const delRes = await request(app)
        .delete("/api/emergency-sos/contacts/c1")
        .set("Authorization", `Bearer ${token}`);
      expect(delRes.status).toBe(200);
    });
  });
});
