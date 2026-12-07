import { Router } from "express";
import { pool } from "../db.js";

const router = Router();

// GET /genuri (lista comuna, folosita de select-ul din formular)
router.get("/", async (req, res) => {
  const [rows] = await pool.query("SELECT id, nume FROM genuri ORDER BY nume");
  res.json(rows);
});

export default router;
