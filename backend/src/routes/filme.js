import { Router } from "express";
import { pool } from "../db.js";
import { parseId, valideazaFilm } from "../validation.js";

const router = Router();

// Regula de proprietate: fiecare interogare filtreaza dupa req.user.id,
// adica dupa id-ul din token, niciodata dupa un user_id trimis de client.

// LEFT JOIN pastreaza si filmele fara gen
const SELECT_FILM = `
  SELECT f.id, f.titlu, f.tip, f.an, f.vazut, f.poza, f.descriere, f.nota,
         f.durata, f.sezoane, f.gen_id, g.nume AS gen_nume,
         DATE_FORMAT(f.created_at, '%Y-%m-%d') AS adaugat
  FROM filme f
  LEFT JOIN genuri g ON g.id = f.gen_id
`;

// BOOLEAN vine ca 0/1, iar DECIMAL ca text
function mapFilm(row) {
  return {
    ...row,
    vazut: Boolean(row.vazut),
    nota: row.nota === null ? null : Number(row.nota),
  };
}

async function getFilm(id, userId) {
  const [rows] = await pool.query(
    `${SELECT_FILM} WHERE f.id = ? AND f.user_id = ?`,
    [id, userId]
  );
  return rows.length ? mapFilm(rows[0]) : null;
}

// Valideaza :id si incarca filmul, sau raspunde cu 400 / 404
async function incarcaFilm(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return null;
  }
  const film = await getFilm(id, req.user.id);
  if (!film) {
    res.status(404).json({ error: "Filmul nu exista" });
    return null;
  }
  return film;
}

// GET /filme
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `${SELECT_FILM} WHERE f.user_id = ? ORDER BY f.created_at DESC, f.id DESC`,
    [req.user.id]
  );
  res.json(rows.map(mapFilm));
});

// GET /filme/:id
router.get("/:id", async (req, res) => {
  const film = await incarcaFilm(req, res);
  if (film) res.json(film);
});

// POST /filme
router.post("/", async (req, res) => {
  const { erori, date } = valideazaFilm(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  const [result] = await pool.query(
    `INSERT INTO filme
       (user_id, gen_id, titlu, tip, an, vazut, poza, descriere, nota, durata, sezoane)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      date.gen_id ?? null,
      date.titlu,
      date.tip,
      date.an,
      date.vazut,
      date.poza ?? null,
      date.descriere ?? null,
      date.nota ?? null,
      date.durata ?? null,
      date.sezoane ?? null,
    ]
  );
  res.status(201).json(await getFilm(result.insertId, req.user.id));
});

// PATCH /filme/:id (modificare partiala)
router.patch("/:id", async (req, res) => {
  const film = await incarcaFilm(req, res);
  if (!film) return;

  const { erori, date } = valideazaFilm(req.body ?? {}, { partial: true });
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  // Numele coloanelor vin din cheile validate, nu direct de la client
  const coloane = Object.keys(date);
  if (coloane.length === 0) {
    return res.status(400).json({ error: "Nimic de actualizat" });
  }
  const set = coloane.map((col) => `${col} = ?`).join(", ");
  await pool.query(`UPDATE filme SET ${set} WHERE id = ? AND user_id = ?`, [
    ...coloane.map((col) => date[col]),
    film.id,
    req.user.id,
  ]);
  res.json(await getFilm(film.id, req.user.id));
});

// DELETE /filme/:id
router.delete("/:id", async (req, res) => {
  const film = await incarcaFilm(req, res);
  if (!film) return;
  await pool.query("DELETE FROM filme WHERE id = ? AND user_id = ?", [
    film.id,
    req.user.id,
  ]);
  res.status(204).end();
});

export default router;
