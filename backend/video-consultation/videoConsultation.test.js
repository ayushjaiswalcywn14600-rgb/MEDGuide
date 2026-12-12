const request = require("supertest");
const express = require("express");
const jwt = require("jsonwebtoken");
const { ZodError } = require("zod");
const videoRouter = require("./routes");
const { pool } = require("../shared/db");
const { env } = require("../shared/env");

const app = express();
app.use(express.json());
app.use("/api/video-consultation", videoRouter);
app.use((err, _req, res, _next) => {
  if (err instanceof ZodError) {
    return res.status(400).json({ error: "Validation failed", details: err.issues });
  }
  res.status(err.status || 500).json({ error: err.message });
});

const patientId = "11111111-1111-1111-1111-111111111111";
const doctorUserId = "22222222-2222-2222-2222-222222222222";
const outsiderId = "33333333-3333-3333-3333-333333333333";
const apptId = "a1111111-1111-1111-1111-111111111111";

const patientToken = jwt.sign({ id: patientId, role: "patient" }, env.JWT_SECRET);
const doctorToken = jwt.sign({ id: doctorUserId, role: "doctor" }, env.JWT_SECRET);
const outsiderToken = jwt.sign({ id: outsiderId, role: "patient" }, env.JWT_SECRET);

describe("Video Consultation Routes", () => {
  const origProvider = env.VIDEO_PROVIDER;
  const origNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    env.VIDEO_PROVIDER = origProvider;
    process.env.NODE_ENV = origNodeEnv;
    delete process.env.AGORA_APP_ID;
    delete process.env.AGORA_APP_CERTIFICATE;
    delete process.env.TWILIO_ACCOUNT_SID;
    delete process.env.TWILIO_AUTH_TOKEN;
    jest.restoreAllMocks();
  });

  it("enforces explicit teleconsultation consent (400 when consentGranted is false)", async () => {
    const res = await request(app)
      .post("/api/video-consultation/session")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ appointmentId: apptId, consentGranted: false });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe("Validation failed");
  });

  it("denies non-participant access with 403", async () => {
    jest.spyOn(pool, "query").mockResolvedValueOnce({
      rows: [
        {
          id: apptId,
          user_id: patientId,
          doctor_user_id: doctorUserId,
          status: "booked",
          scheduled_at: new Date().toISOString(),
        },
      ],
    });

    const res = await request(app)
      .post("/api/video-consultation/session")
      .set("Authorization", `Bearer ${outsiderToken}`)
      .send({ appointmentId: apptId, consentGranted: true });

    expect(res.status).toBe(403);
  });

  it("rejects cancelled appointments and enforces production join windows", async () => {
    jest.spyOn(pool, "query").mockResolvedValueOnce({
      rows: [
        {
          id: apptId,
          user_id: patientId,
          doctor_user_id: doctorUserId,
          status: "cancelled",
          scheduled_at: new Date().toISOString(),
        },
      ],
    });

    const cancelRes = await request(app)
      .post("/api/video-consultation/session")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ appointmentId: apptId, consentGranted: true });
    expect(cancelRes.status).toBe(400);

    process.env.NODE_ENV = "production";
    jest.spyOn(pool, "query").mockResolvedValueOnce({
      rows: [
        {
          id: apptId,
          user_id: patientId,
          doctor_user_id: doctorUserId,
          status: "booked",
          scheduled_at: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
        },
      ],
    });

    const earlyRes = await request(app)
      .post("/api/video-consultation/session")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ appointmentId: apptId, consentGranted: true });
    expect(earlyRes.status).toBe(400);
    expect(earlyRes.body.error).toContain("15 minutes before");
  });

  it("generates Agora and Twilio tokens when configured and supports GET /:id", async () => {
    const validAppt = {
      id: apptId,
      user_id: patientId,
      doctor_user_id: doctorUserId,
      status: "booked",
      scheduled_at: new Date().toISOString(),
      patient_name: "Asha",
      doctor_name: "Dr. Rao",
    };

    env.VIDEO_PROVIDER = "agora";
    process.env.AGORA_APP_ID = "agora-app";
    process.env.AGORA_APP_CERTIFICATE = "agora-cert";

    jest
      .spyOn(pool, "query")
      .mockResolvedValueOnce({ rows: [validAppt] })
      .mockResolvedValueOnce({ rows: [] });

    const agoraRes = await request(app)
      .post("/api/video-consultation/join")
      .set("Authorization", `Bearer ${doctorToken}`)
      .send({ appointmentId: apptId, consentGranted: true });
    expect(agoraRes.status).toBe(200);
    expect(agoraRes.body.provider).toBe("agora");
    expect(agoraRes.body.participantRole).toBe("doctor");

    env.VIDEO_PROVIDER = "twilio";
    process.env.TWILIO_ACCOUNT_SID = "AC123";
    process.env.TWILIO_AUTH_TOKEN = "tok123";

    jest
      .spyOn(pool, "query")
      .mockResolvedValueOnce({ rows: [validAppt] })
      .mockResolvedValueOnce({ rows: [] });

    const twilioRes = await request(app)
      .post("/api/video-consultation/session")
      .set("Authorization", `Bearer ${patientToken}`)
      .send({ appointmentId: apptId, consentGranted: true });
    expect(twilioRes.status).toBe(200);
    expect(twilioRes.body.provider).toBe("twilio");

    jest.spyOn(pool, "query").mockResolvedValueOnce({ rows: [validAppt] });
    const getRes = await request(app)
      .get(`/api/video-consultation/${apptId}`)
      .set("Authorization", `Bearer ${patientToken}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.session.id).toBe(apptId);
  });
});
