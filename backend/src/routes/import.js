import { Router } from "express";
import { query } from "../db/connection.js";
import { createError } from "../middleware/errorHandler.js";

const router = Router();

const DEFAULT_UNIT_ID = 1; // "Veces" — first predefined unit

// POST /api/import — import data from localStorage format
router.post("/", async (req, res, next) => {
  try {
    const { habits, contributions } = req.body;

    if (!habits || !Array.isArray(habits)) {
      throw createError(400, "El campo 'habits' debe ser un array");
    }
    if (!contributions || typeof contributions !== "object") {
      throw createError(400, "El campo 'contributions' debe ser un objeto");
    }

    let importedHabits = 0;
    let importedContributions = 0;

    try {
      await query("BEGIN");

      // Import habits
      for (const habit of habits) {
        if (!habit.id || !habit.name) continue;

        const { rowCount } = await query(`
          INSERT INTO habits (id, name, emoji, description, unit_id, minimum, created_at, updated_at)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT DO NOTHING
        `, [
          habit.id,
          habit.name,
          habit.emoji || "🎯",
          habit.description || "",
          DEFAULT_UNIT_ID,
          1,
          habit.createdAt || new Date().toISOString(),
          new Date().toISOString(),
        ]);

        if (rowCount > 0) {
          importedHabits++;
        }
      }

      // Import contributions
      for (const [habitId, dates] of Object.entries(contributions)) {
        if (!dates || typeof dates !== "object") continue;

        for (const [date, count] of Object.entries(dates)) {
          if (!date || count === undefined) continue;

          const { rowCount } = await query(`
            INSERT INTO contributions (habit_id, date, count, source)
            VALUES (?, ?, ?, 'manual')
            ON CONFLICT DO NOTHING
          `, [habitId, date, count]);

          if (rowCount > 0) {
            importedContributions++;
          }
        }
      }

      await query("COMMIT");
    } catch (txErr) {
      await query("ROLLBACK");
      throw txErr;
    }

    res.json({
      imported: {
        habits: importedHabits,
        contributions: importedContributions,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
