import { Router } from "express";
import { query, queryOne } from "../db/connection.js";
import { createError } from "../middleware/errorHandler.js";

const router = Router();

// GET /api/units — list all units (predefined first, then custom)
router.get("/", async (_req, res, next) => {
  try {
    const { rows } = await query(`
      SELECT * FROM units
      ORDER BY is_predefined DESC, name ASC
    `);

    res.json(rows);
  } catch (err) {
    next(err);
  }
});

// POST /api/units — create custom unit
router.post("/", async (req, res, next) => {
  try {
    const { name, abbreviation } = req.body;

    if (!name || !name.trim()) {
      throw createError(400, "El nombre de la unidad es obligatorio");
    }
    if (!abbreviation || !abbreviation.trim()) {
      throw createError(400, "La abreviación es obligatoria");
    }

    // Check uniqueness
    const existingName = await queryOne(
      "SELECT id FROM units WHERE name = ?",
      [name.trim()]
    );
    if (existingName) {
      throw createError(409, "Ya existe una unidad con ese nombre");
    }

    const existingAbbr = await queryOne(
      "SELECT id FROM units WHERE abbreviation = ?",
      [abbreviation.trim()]
    );
    if (existingAbbr) {
      throw createError(409, "Ya existe una unidad con esa abreviación");
    }

    const { rows } = await query(`
      INSERT INTO units (name, abbreviation, is_predefined)
      VALUES (?, ?, 0)
      RETURNING id
    `, [name.trim(), abbreviation.trim()]);

    const created = await queryOne("SELECT * FROM units WHERE id = ?", [rows[0].id]);

    res.status(201).json(created);
  } catch (err) {
    next(err);
  }
});

// DELETE /api/units/:id — delete custom unit (with protections)
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    const unit = await queryOne("SELECT * FROM units WHERE id = ?", [id]);
    if (!unit) {
      throw createError(404, "Unidad no encontrada");
    }

    // Cannot delete predefined units
    if (unit.is_predefined) {
      throw createError(403, "No se puede eliminar una unidad predefinida");
    }

    // Cannot delete if any habit uses it
    const habitUsing = await queryOne(
      "SELECT id FROM habits WHERE unit_id = ? LIMIT 1",
      [id]
    );
    if (habitUsing) {
      throw createError(
        409,
        "No se puede eliminar esta unidad porque está asociada a un hábito"
      );
    }

    await query("DELETE FROM units WHERE id = ?", [id]);

    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

export default router;
