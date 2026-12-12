const express = require("express");
const crypto = require("crypto");
const { z } = require("zod");
const { pool } = require("../shared/db");
const { requireAuth, requireRole } = require("../shared/authMiddleware");
const { writeAuditLog } = require("../shared/auditLog");
const { env } = require("../shared/env");
const { getSmsProvider } = require("../providers/sms");

const router = express.Router();

// 30 seconds cancellation window
const CANCELLATION_WINDOW_MS = 30 * 1000;

// Curated reference dataset for major Indian emergency facilities (ABDM HFR mock)
const EMERGENCY_FACILITIES = [
  // Delhi NCR
  {
    id: "delhi-1",
    name: "AIIMS Emergency & Trauma Centre",
    city: "Delhi",
    type: "ER",
    lat: 28.5672,
    lng: 77.21,
    phone: "011-26588500",
    open24x7: true,
  },
  {
    id: "delhi-2",
    name: "Safdarjung Hospital Emergency",
    city: "Delhi",
    type: "ER",
    lat: 28.5714,
    lng: 77.2075,
    phone: "011-26165060",
    open24x7: true,
  },
  {
    id: "delhi-3",
    name: "Red Cross Blood Bank Delhi",
    city: "Delhi",
    type: "BloodBank",
    lat: 28.6213,
    lng: 77.214,
    phone: "011-23711551",
    open24x7: true,
  },
  // Bengaluru
  {
    id: "blr-1",
    name: "Victoria Hospital Trauma Care",
    city: "Bengaluru",
    type: "ER",
    lat: 12.9644,
    lng: 77.5755,
    phone: "080-26701150",
    open24x7: true,
  },
  {
    id: "blr-2",
    name: "Manipal Hospital Emergency Old Airport Rd",
    city: "Bengaluru",
    type: "ER",
    lat: 12.9588,
    lng: 77.6485,
    phone: "080-25024444",
    open24x7: true,
  },
  {
    id: "blr-3",
    name: "Rotary TTK Blood Bank Bengaluru",
    city: "Bengaluru",
    type: "BloodBank",
    lat: 12.984,
    lng: 77.5975,
    phone: "080-25287903",
    open24x7: true,
  },
  // Mumbai
  {
    id: "mum-1",
    name: "KEM Hospital Emergency & Casualty",
    city: "Mumbai",
    type: "ER",
    lat: 19.0028,
    lng: 72.8423,
    phone: "022-24107000",
    open24x7: true,
  },
  {
    id: "mum-2",
    name: "Lilavati Hospital Emergency Care",
    city: "Mumbai",
    type: "ER",
    lat: 19.0515,
    lng: 72.8291,
    phone: "022-26751000",
    open24x7: true,
  },
  {
    id: "mum-3",
    name: "Samarth Blood Bank Mumbai",
    city: "Mumbai",
    type: "BloodBank",
    lat: 19.018,
    lng: 72.844,
    phone: "022-24151234",
    open24x7: true,
  },
];

function calculateDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

function resolveRoughAddress(lat, lng) {
  if (!lat || !lng) return "Unknown Location, India";
  // Rough centroid bounding
  if (lat >= 28.3 && lat <= 28.9 && lng >= 76.8 && lng <= 77.5) {
    return `New Delhi NCR (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }
  if (lat >= 12.8 && lat <= 13.2 && lng >= 77.4 && lng <= 77.8) {
    return `Bengaluru, Karnataka (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }
  if (lat >= 18.8 && lat <= 19.4 && lng >= 72.7 && lng <= 73.1) {
    return `Mumbai, Maharashtra (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
  }
  return `Coordinates: ${lat.toFixed(4)}, ${lng.toFixed(4)}`;
}

/**
 * Dispatch emergency services:
 * 1. Mark status = 'dispatched'
 * 2. Send SMS to all registered emergency contacts
 */
async function dispatchEmergencyServices(eventId) {
  const eventRes = await pool.query(
    `SELECT e.*, u.full_name AS user_name, u.phone AS user_phone
     FROM sos_events e
     LEFT JOIN users u ON e.user_id = u.id
     WHERE e.id = $1`,
    [eventId]
  );

  if (eventRes.rows.length === 0) return null;
  const event = eventRes.rows[0];

  // Update event status
  await pool.query(
    `UPDATE sos_events
     SET status = 'dispatched', dispatched_at = NOW()
     WHERE id = $1`,
    [eventId]
  );

  // Fetch emergency contacts
  const contactsRes = await pool.query(
    `SELECT name, phone FROM emergency_contacts WHERE user_id = $1`,
    [event.user_id]
  );

  const shareLink = `${env.APP_BASE_URL}/emergency-sos/live/${event.share_token}`;
  const addressText = event.address || resolveRoughAddress(event.latitude, event.longitude);

  const smsText = `EMERGENCY ALERT: ${event.user_name || "Your contact"} (${event.user_phone || "User"}) triggered an SOS on MEDGUIDE. Location: ${addressText}. Live Tracker: ${shareLink}. Emergency ambulance 108, Police 112.`;

  const smsProvider = getSmsProvider();
  for (const contact of contactsRes.rows) {
    try {
      await smsProvider.sendSms(contact.phone, smsText);
    } catch (err) {
      console.error(`Failed to send SOS SMS to contact ${contact.phone}:`, err.message);
    }
  }

  await writeAuditLog({
    actorId: event.user_id,
    actorRole: "patient",
    action: "SOS_DISPATCHED",
    targetType: "sos_event",
    targetId: eventId,
    metadata: {
      contactsNotified: contactsRes.rows.length,
      address: addressText,
    },
  });

  return { dispatched: true, contactsCount: contactsRes.rows.length };
}

const triggerSchema = z.object({
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  triggeredFrom: z
    .enum(["home_button", "lock_screen_widget", "red_triage", "voice_command"])
    .default("home_button"),
});

/**
 * POST /api/emergency-sos/trigger
 * Triggers an emergency SOS event.
 */
router.post("/trigger", requireAuth, async (req, res, next) => {
  try {
    const { latitude, longitude, triggeredFrom } = triggerSchema.parse(req.body || {});
    const autoConfirmed = triggeredFrom === "red_triage";

    const shareToken = crypto.randomBytes(24).toString("hex");
    const shareExpiresAt = new Date(Date.now() + 2 * 3600 * 1000); // 2 hours
    const address = resolveRoughAddress(latitude, longitude);

    const initialStatus = autoConfirmed ? "dispatched" : "pending_confirmation";
    const dispatchedAt = autoConfirmed ? new Date().toISOString() : null;

    const insertRes = await pool.query(
      `INSERT INTO sos_events (
        user_id, latitude, longitude, triggered_from, status,
        dispatched_at, address, share_token, share_expires_at
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *`,
      [
        req.user.id,
        latitude || null,
        longitude || null,
        triggeredFrom,
        initialStatus,
        dispatchedAt,
        address,
        shareToken,
        shareExpiresAt,
      ]
    );

    const event = insertRes.rows[0];

    await writeAuditLog({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "SOS_TRIGGERED",
      targetType: "sos_event",
      targetId: event.id,
      metadata: { triggeredFrom, autoConfirmed, address },
    });

    if (autoConfirmed) {
      await dispatchEmergencyServices(event.id);
    }

    res.status(201).json({
      eventId: event.id,
      status: event.status,
      requiresConfirmation: !autoConfirmed,
      cancellationWindowSeconds: 30,
      shareUrl: `${env.APP_BASE_URL}/emergency-sos/live/${shareToken}`,
      address,
      emergencyNumbers: {
        national: "112",
        ambulance: "108",
        teleManas: "14416 / 1-800-891-4416",
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/emergency-sos/:eventId/confirm
 * Manual confirmation by user before 30-sec window expires.
 */
router.post("/:eventId/confirm", requireAuth, async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const eventRes = await pool.query(`SELECT * FROM sos_events WHERE id = $1 AND user_id = $2`, [
      eventId,
      req.user.id,
    ]);

    if (eventRes.rows.length === 0) {
      return res.status(404).json({ error: "SOS event not found" });
    }

    const event = eventRes.rows[0];
    if (event.status === "cancelled") {
      return res.status(400).json({ error: "Cannot confirm an already cancelled SOS event." });
    }

    await dispatchEmergencyServices(eventId);

    await writeAuditLog({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "SOS_CONFIRMED",
      targetType: "sos_event",
      targetId: eventId,
    });

    res.json({
      eventId,
      status: "dispatched",
      message: "Emergency services and contacts have been notified.",
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/emergency-sos/:eventId/cancel
 * Cancels pending SOS event. Enforces 30-second window and disallows cancellation if already dispatched.
 */
router.post("/:eventId/cancel", requireAuth, async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const eventRes = await pool.query(`SELECT * FROM sos_events WHERE id = $1 AND user_id = $2`, [
      eventId,
      req.user.id,
    ]);

    if (eventRes.rows.length === 0) {
      return res.status(404).json({ error: "SOS event not found" });
    }

    const event = eventRes.rows[0];

    // Disallow cancelling already dispatched SOS
    if (event.status === "dispatched") {
      return res.status(409).json({
        error: "Already dispatched; call emergency services directly (112 or 108) to stand down.",
        dispatched: true,
      });
    }

    if (event.status === "cancelled") {
      return res.json({ eventId, status: "cancelled", message: "SOS was already cancelled." });
    }

    // Check 30-second window
    const elapsedMs = Date.now() - new Date(event.created_at).getTime();
    if (elapsedMs > CANCELLATION_WINDOW_MS) {
      // Auto-escalation triggers on window expiration
      await dispatchEmergencyServices(eventId);
      return res.status(409).json({
        error:
          "30-second cancellation window has expired. SOS was automatically dispatched. Please call 112 or 108 to stand down.",
        expired: true,
        dispatched: true,
      });
    }

    // Successfully cancelled within 30-second window
    await pool.query(`UPDATE sos_events SET status = 'cancelled' WHERE id = $1`, [eventId]);

    await writeAuditLog({
      actorId: req.user.id,
      actorRole: req.user.role,
      action: "SOS_CANCELLED",
      targetType: "sos_event",
      targetId: eventId,
    });

    res.json({
      eventId,
      status: "cancelled",
      message: "SOS event successfully cancelled within safe window.",
    });
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/emergency-sos/:eventId/auto-escalate
 * Triggered by client countdown when 30s elapses without cancel or confirm.
 */
router.post("/:eventId/auto-escalate", requireAuth, async (req, res, next) => {
  try {
    const { eventId } = req.params;

    const eventRes = await pool.query(`SELECT * FROM sos_events WHERE id = $1 AND user_id = $2`, [
      eventId,
      req.user.id,
    ]);

    if (eventRes.rows.length === 0) {
      return res.status(404).json({ error: "SOS event not found" });
    }

    const event = eventRes.rows[0];
    if (event.status === "pending_confirmation") {
      await dispatchEmergencyServices(eventId);

      await writeAuditLog({
        actorId: req.user.id,
        actorRole: req.user.role,
        action: "SOS_AUTO_ESCALATED",
        targetType: "sos_event",
        targetId: eventId,
      });
    }

    res.json({
      eventId,
      status: "dispatched",
      message: "SOS automatically escalated and dispatched.",
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/emergency-sos/nearby-help?lat=..&lng=..
 * Returns nearest emergency facilities (ER & Blood Bank) with distance and India emergency hotlines.
 */
router.get("/nearby-help", async (req, res, next) => {
  try {
    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);

    if (isNaN(lat) || isNaN(lng)) {
      return res.status(400).json({ error: "lat and lng query parameters must be valid numbers" });
    }

    // Rank facilities by distance
    const facilitiesWithDist = EMERGENCY_FACILITIES.map((f) => ({
      ...f,
      distanceKm: calculateDistanceKm(lat, lng, f.lat, f.lng),
    }));

    const erFacilities = facilitiesWithDist
      .filter((f) => f.type === "ER")
      .sort((a, b) => a.distanceKm - b.distanceKm);

    const bloodBankFacilities = facilitiesWithDist
      .filter((f) => f.type === "BloodBank")
      .sort((a, b) => a.distanceKm - b.distanceKm);

    res.json({
      nearestER: erFacilities[0] || null,
      allNearbyERs: erFacilities.slice(0, 3),
      nearestBloodBank: bloodBankFacilities[0] || null,
      emergencyNumbers: {
        national: "112",
        ambulance: "108",
        pregnancyInfantAmbulance: "102",
        teleManasMentalHealth: "14416 / 1-800-891-4416",
        womenHelpline: "1091",
        police: "100",
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/emergency-sos/live/:token
 * Public live location tracking for emergency contacts with 2h expiration.
 */
router.get("/live/:token", async (req, res, next) => {
  try {
    const { token } = req.params;

    const eventRes = await pool.query(
      `SELECT e.id, e.latitude, e.longitude, e.address, e.status, e.dispatched_at, e.share_expires_at,
              u.full_name, u.phone
       FROM sos_events e
       LEFT JOIN users u ON e.user_id = u.id
       WHERE e.share_token = $1`,
      [token]
    );

    if (eventRes.rows.length === 0) {
      return res.status(404).json({ error: "Invalid or non-existent tracking token" });
    }

    const event = eventRes.rows[0];

    // Check expiration
    if (new Date(event.share_expires_at).getTime() < Date.now()) {
      return res.status(410).json({ error: "This live tracking link has expired (2-hour limit)." });
    }

    res.json({
      eventId: event.id,
      patientName: event.full_name,
      patientPhone: event.phone,
      latitude: event.latitude,
      longitude: event.longitude,
      address: event.address,
      status: event.status,
      dispatchedAt: event.dispatched_at,
      expiresAt: event.share_expires_at,
      emergencyNumbers: {
        national: "112",
        ambulance: "108",
      },
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Emergency Contacts CRUD:
 * GET /api/emergency-sos/contacts
 * POST /api/emergency-sos/contacts
 * DELETE /api/emergency-sos/contacts/:id
 */
router.get("/contacts", requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query(
      `SELECT * FROM emergency_contacts WHERE user_id = $1 ORDER BY created_at ASC`,
      [req.user.id]
    );
    res.json({ contacts: result.rows });
  } catch (err) {
    next(err);
  }
});

const contactSchema = z.object({
  name: z.string().min(2).max(100),
  phone: z.string().regex(/^\+?[1-9]\d{9,14}$/, "Must be valid phone number"),
  relationship: z.string().max(50).optional(),
});

router.post("/contacts", requireAuth, async (req, res, next) => {
  try {
    const data = contactSchema.parse(req.body);

    const countRes = await pool.query(
      `SELECT COUNT(*) FROM emergency_contacts WHERE user_id = $1`,
      [req.user.id]
    );
    if (parseInt(countRes.rows[0]?.count || "0", 10) >= 5) {
      return res.status(400).json({ error: "Maximum 5 emergency contacts allowed" });
    }

    const result = await pool.query(
      `INSERT INTO emergency_contacts (user_id, name, phone, relationship)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [req.user.id, data.name, data.phone, data.relationship || null]
    );

    res.status(201).json({
      message: "Emergency contact added successfully",
      contact: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

router.delete("/contacts/:id", requireAuth, async (req, res, next) => {
  try {
    const { id } = req.params;
    const result = await pool.query(
      `DELETE FROM emergency_contacts WHERE id = $1 AND user_id = $2 RETURNING id`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Contact not found" });
    }

    res.json({ message: "Emergency contact removed successfully" });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/emergency-sos/admin/events
 * Super-admin live SOS event monitor.
 */
router.get("/admin/events", requireAuth, requireRole("super_admin"), async (req, res, next) => {
  try {
    const status = req.query.status || "all";
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || "50", 10)));
    const result = await pool.query(
      `SELECT e.*, u.full_name AS patient_name, u.phone AS patient_phone
       FROM sos_events e
       LEFT JOIN users u ON e.user_id = u.id
       WHERE ($1 = 'all' OR e.status = $1)
       ORDER BY e.created_at DESC
       LIMIT $2`,
      [status, limit]
    );
    res.json({ events: result.rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.dispatchEmergencyServices = dispatchEmergencyServices;
