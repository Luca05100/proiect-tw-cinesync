import mysql from "mysql2/promise";

// Pool-ul refoloseste conexiuni in loc sa deschida una la fiecare cerere
export const pool = mysql.createPool({
  host: process.env.DB_HOST || "localhost",
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || "cinesync",
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME || "cinesync",
  charset: "utf8mb4",
  waitForConnections: true,
  connectionLimit: 10,
});
