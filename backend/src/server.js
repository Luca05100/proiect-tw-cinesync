import "dotenv/config";
import app from "./app.js";
import { pool } from "./db.js";

const PORT = Number(process.env.PORT) || 3001;

// Fara secret, token-urile ar putea fi falsificate
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
  console.error("JWT_SECRET lipseste sau e prea scurt (minimum 32 de caractere).");
  process.exit(1);
}

// Serverul nu porneste fara baza de date
try {
  await pool.query("SELECT 1");
  console.log("Conectat la MariaDB");
} catch (err) {
  console.error("Nu ma pot conecta la baza de date:", err.message);
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`API pornit pe http://localhost:${PORT}`);
});
