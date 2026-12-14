import "dotenv/config";
import app from "./app.js";
import { pool } from "./db.js";

const PORT = Number(process.env.PORT) || 3001;

// Fara secret, token-urile ar putea fi falsificate
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET lipseste sau e prea scurt (minimum 32 de caractere).");
  process.exit(1);
}

// In Docker baza poate avea nevoie de cateva secunde, deci se reincearca
async function asteaptaDb(incercari = 10, pauzaMs = 3000) {
  for (let i = 1; i <= incercari; i++) {
    try {
      await pool.query("SELECT 1");
      console.log("Conectat la MariaDB");
      return;
    } catch (err) {
      console.log(`Baza de date indisponibila (${i}/${incercari}): ${err.message}`);
      await new Promise((r) => setTimeout(r, pauzaMs));
    }
  }
  console.error("Nu ma pot conecta la baza de date.");
  process.exit(1);
}

await asteaptaDb();

app.listen(PORT, () => {
  console.log(`API pornit pe http://localhost:${PORT}`);
});
