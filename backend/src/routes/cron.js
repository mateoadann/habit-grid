import { Router } from "express";
import { query } from "../db/connection.js";
import { syncActivities } from "../services/strava.js";
import { syncContributions } from "../services/github.js";

const router = Router();

router.get("/sync", async (req, res) => {
  const authHeader = req.headers["authorization"];
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: "No autorizado" });
  }

  console.log("[CRON] Iniciando sync automático...");
  const results = {};

  try {
    const { rows: integrations } = await query(
      "SELECT id, habit_id, status, user_id FROM integrations WHERE status = 'connected'"
    );

    for (const integration of integrations) {
      if (!integration.habit_id) {
        results[integration.id] = { skipped: true, reason: "Sin hábito vinculado" };
        continue;
      }

      try {
        if (integration.id === "strava") {
          results.strava = await syncActivities(integration.habit_id, integration.user_id);
        } else if (integration.id === "github") {
          results.github = await syncContributions(integration.habit_id);
        }
      } catch (err) {
        results[integration.id] = { error: err.message };
      }
    }

    console.log("[CRON] Sync automático finalizado:", results);
    res.json({ success: true, results });
  } catch (err) {
    console.error("[CRON] Error fatal:", err.message);
    res.status(500).json({ error: err.message });
  }
});

export default router;
