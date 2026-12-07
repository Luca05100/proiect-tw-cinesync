# Stage 10: AI log

## Tools
- Claude Code (Claude Sonnet 5.5)
- Conversation link: (to be added)

## Key requests
### 1. Plan from the PDF guide
- **Asked**: Read the Stage 10 guide, adapt it to the CineSync theme and list the steps before touching any code.
- **Got**: A plan with the Docker, backend, frontend and documentation steps, plus questions about naming (second table, optional fields).
- **Changed or rejected**: Kept the guide structure but renamed it to the theme (`tasks` -> `filme`, `categorii` -> `genuri`, `prioritate` -> `tip`, `gata` -> `vazut`). Asked for no commits: they are made by me.

### 2. Database and Docker
- **Asked**: `docker-compose.yml`, `.env.example` and `database/schema.sql` for MariaDB.
- **Got**: MariaDB 11.4 with a volume, healthcheck and a dedicated user, plus three tables (`users`, `genuri`, `filme`) with foreign keys, `ENUM` and `BOOLEAN`. Seed data: the three sample movies and a demo user.
- **Changed or rejected**: The free text `genuri` field became the `gen_id` foreign key. Added a root `.gitignore` with `.env`, because only `backend/` had one.

### 3. Backend on SQL
- **Asked**: Connection pool, parameterized queries, LEFT JOIN, genres route.
- **Got**: `db.js`, `server.js` with a `SELECT 1` check, `routes/filme.js` rewritten, `routes/genuri.js`, `ER_NO_REFERENCED_ROW_2` handled as 400, `gen_id` in `validation.js`.
- **Changed or rejected**: Empty optional texts are saved as `NULL`; `nota` (DECIMAL) is converted to a number, because the driver returns it as text. `adaugat` is built with `DATE_FORMAT` so the frontend keeps working unchanged.

### 4. Frontend: reusable form, edit and delete
- **Asked**: Reuse the form for adding and editing, add edit and delete on the detail page, show the genre.
- **Got**: `FilmForm` with `initial`, `onSubmit`, `submitLabel`, `resetDupaSalvare`, `arataStatus`; edit mode in `FilmDetaliuPage`; genre badge on the card; `fetchGenuri`; `tw.json` updated.
- **Changed or rejected**: The poster check in the form accepts local paths (`/posters/...`) too, otherwise editing the seed movies would be blocked.

### 5. README and AI log
- **Asked**: A full Stage 10 section in the README, this log and the checklist table, with few and important comments in the code.
- **Got**: README section (schema, backend, frontend, how to run, manual checks) and the checklist; permalinks contain `COMMIT_HASH`, to be replaced after the commit.

## Verification
Ran with Docker: `down -v` and `up -d` restore the three seed movies; a movie added through the API survives a server restart and a `docker compose down` / `up -d`; `gen_id` 99 returns 400; a title with `DROP TABLE` is saved as text and the table remains; `/filme/1 OR 1=1` returns 400. ESLint and `vite build` pass.

## What I learned / what did not work
A rejected insert (unknown genre) still consumes an auto increment id, so the next movie does not get the next number. The init script runs only on an empty volume, so every change in `schema.sql` needs `docker compose down -v`. Two `.env` files exist (root for Docker, `backend/` for the server) and their values must match. Parameterized queries keep client values out of the SQL text, but column names in `UPDATE` cannot be parameters, so they come only from keys checked by the validation.
