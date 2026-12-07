-- Schema CineSync, Etapa 10
SET NAMES utf8mb4;

CREATE DATABASE IF NOT EXISTS cinesync
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE cinesync;

DROP TABLE IF EXISTS filme;
DROP TABLE IF EXISTS genuri;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(100) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  parola_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE genuri (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  nume VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE filme (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED NOT NULL,
  gen_id INT UNSIGNED NULL,
  titlu VARCHAR(100) NOT NULL,
  tip ENUM('film', 'serial', 'documentar') NOT NULL DEFAULT 'film',
  an SMALLINT UNSIGNED NOT NULL,
  vazut BOOLEAN NOT NULL DEFAULT FALSE,
  poza VARCHAR(255) NULL,
  descriere TEXT NULL,
  nota DECIMAL(3,1) NULL,
  durata SMALLINT UNSIGNED NULL,
  sezoane SMALLINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_filme_user
    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
  CONSTRAINT fk_filme_gen
    FOREIGN KEY (gen_id) REFERENCES genuri (id) ON DELETE SET NULL,
  INDEX idx_filme_user (user_id)
);

INSERT INTO genuri (nume) VALUES
  ('SF'), ('Drama'), ('Horror'), ('Natura'), ('Actiune'), ('Comedie');

-- Utilizatori demo, parola pentru amandoi: parola123 (hash bcrypt, cost 10)
INSERT INTO users (id, nume, email, parola_hash) VALUES
  (1, 'Luca Demo', 'luca@cinesync.local',
   '$2b$10$FDYm/i2eSmkaX2wG9qNgX.vK554U3a2jhVeM0ry1iLwqvQIxTO7De'),
  (2, 'Gabriel Demo', 'gabriel@cinesync.local',
   '$2b$10$FDYm/i2eSmkaX2wG9qNgX.vK554U3a2jhVeM0ry1iLwqvQIxTO7De');

INSERT INTO filme
  (user_id, gen_id, titlu, tip, an, vazut, poza, descriere, nota, durata, sezoane, created_at)
VALUES
  (1, 1, 'Interstellar', 'film', 2014, TRUE, '/posters/interstellar.jpg',
   'Un grup de exploratori calatoreste printr-o gaura de vierme in cautarea unei noi case pentru omenire.',
   8.7, 169, NULL, '2026-11-10 12:00:00'),
  (1, 3, 'Stranger Things', 'serial', 2016, FALSE, '/posters/stranger-things.jpg',
   'Un grup de copii dintr-un orasel din Indiana da peste forte supranaturale dupa disparitia unui prieten.',
   8.6, 50, 4, '2026-11-19 12:00:00'),
  (1, 4, 'Planeta Pamant', 'documentar', 2006, FALSE, '/posters/planeta-pamant.jpg',
   'Un tur spectaculos al planetei, de la pesteri adanci la paduri si desert.',
   9.4, 50, 1, '2026-11-15 12:00:00'),
  (2, 5, 'John Wick', 'film', 2014, FALSE, NULL,
   'Un fost asasin iese din retragere pentru a se razbuna.',
   7.4, 101, NULL, '2026-11-12 12:00:00'),
  (2, 6, 'The Office', 'serial', 2005, TRUE, NULL,
   'Viata de zi cu zi a angajatilor unei firme de hartie.',
   9.0, 22, 9, '2026-11-18 12:00:00');
