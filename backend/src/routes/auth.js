import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { pool } from "../db.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PAROLA_MIN = 8;
const BCRYPT_COST = 10;

function creeazaToken(user) {
  return jwt.sign(
    { sub: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || "2h" }
  );
}

// Hash-ul parolei nu pleaca niciodata catre client
function userPublic(user) {
  return { id: user.id, nume: user.nume, email: user.email };
}

// POST /auth/register
router.post("/register", async (req, res) => {
  const nume = String(req.body?.nume ?? "").trim();
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const parola = String(req.body?.parola ?? "");

  if (!nume) return res.status(400).json({ error: "Numele este obligatoriu" });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: "Email invalid" });
  if (parola.length < PAROLA_MIN) {
    return res
      .status(400)
      .json({ error: `Parola trebuie sa aiba minimum ${PAROLA_MIN} caractere` });
  }

  const parolaHash = await bcrypt.hash(parola, BCRYPT_COST);

  try {
    const [result] = await pool.query(
      "INSERT INTO users (nume, email, parola_hash) VALUES (?, ?, ?)",
      [nume, email, parolaHash]
    );
    const user = { id: result.insertId, nume, email };
    res.status(201).json({ token: creeazaToken(user), user: userPublic(user) });
  } catch (err) {
    if (err.code === "ER_DUP_ENTRY") {
      return res.status(409).json({ error: "Exista deja un cont cu acest email" });
    }
    throw err;
  }
});

// POST /auth/login
router.post("/login", async (req, res) => {
  const email = String(req.body?.email ?? "").trim().toLowerCase();
  const parola = String(req.body?.parola ?? "");

  const [rows] = await pool.query(
    "SELECT id, nume, email, parola_hash FROM users WHERE email = ?",
    [email]
  );
  const user = rows[0];

  // Acelasi mesaj pentru email inexistent si pentru parola gresita
  const ok = user ? await bcrypt.compare(parola, user.parola_hash) : false;
  if (!ok) {
    return res.status(401).json({ error: "Email sau parola gresita" });
  }

  res.json({ token: creeazaToken(user), user: userPublic(user) });
});

// GET /auth/me (verifica token-ul si intoarce utilizatorul curent)
router.get("/me", requireAuth, async (req, res) => {
  const [rows] = await pool.query(
    "SELECT id, nume, email FROM users WHERE id = ?",
    [req.user.id]
  );
  if (rows.length === 0) {
    return res.status(401).json({ error: "Utilizatorul nu mai exista" });
  }
  res.json(rows[0]);
});

export default router;
