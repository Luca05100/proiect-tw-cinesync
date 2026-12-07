# Stage 10: AI log

## Tools
- Gemini
- https://share.gemini.google/RHGHB6p0eXgn

## Key requests
### 1. MariaDB Containerization with Docker Compose & Database Schema
- **Asked**: Help creating `docker-compose.yml`, `.env.example`, and `database/schema.sql` to move data from server memory into a persistent MariaDB database running in Docker, adapted for the CineSync (WatchList) theme.
- **Got**: Docker Compose configuration running MariaDB 11.4 with healthcheck and persistent volumes, `.env.example` setup, and `schema.sql` initializing three tables (`users`, `genuri`, and `filme`) with proper foreign keys (`ON DELETE CASCADE`, `ON DELETE SET NULL`), boolean flags, and enum types (`film`, `serial`, `documentar`).
- **Changed or rejected**: Enforced `SET NAMES utf8mb4;` at the beginning of the SQL schema to properly handle Romanian diacritics, and set up a demo user (`id = 1`) for Stage 10.

### 2. Backend Database Connection & Parameterized CRUD Endpoints
- **Asked**: Assistance establishing a connection pool in `db.js`, testing connection on server start, and rewriting the REST API routes to execute parameterized SQL queries with `LEFT JOIN`.
- **Got**: Implementation of `mysql2/promise` connection pool in `backend/src/db.js`, server-side connection check in `server.js` using `SELECT 1`, parameterized SQL statements (`?`) across all endpoints to prevent SQL injection, and custom mapping for MariaDB integer booleans (`Boolean(row.vazut)`).
- **Changed or rejected**: Handled foreign key constraint failures (`ER_NO_REFERENCED_ROW_2`) inside the Express 4-parameter error handler to return HTTP 400 with a clear message ("Genul nu există") instead of a generic 500 error.

### 3. Frontend Reusable Form, Category/Genre Integration & Detail Page Editing
- **Asked**: Instructions for updating the React frontend components to handle full CRUD (including editing and deleting from the detail page) and fetching genres/categories in parallel.
- **Got**: Updated `api.js` with `fetchGenuri`, refactored `FilmForm.jsx` as a reusable component (supporting both creation and inline detail editing), added genre badges to `FilmCard.jsx`, updated `FilmuriPage.jsx` to load data via `Promise.all`, and updated `FilmDetaliuPage.jsx` with toggleable edit/display modes and `navigate("/")` after deletion.
- **Changed or rejected**: Updated `tw.json` with the `"categories": "genuri"` mapping to ensure automated evaluation tools recognize the custom table routes.

## What I learned / what did not work
I learned how to migrate a Node.js backend from in-memory storage to a relational database using MariaDB in a Docker container. I understood the importance of connection pooling over opening single database connections per request, and why parameterized queries (`?`) are critical for avoiding SQL injection vulnerabilities. Additionally, I learned how to combine relational tables using SQL `LEFT JOIN` queries, how MariaDB represents booleans as integers (`0` or `1`), how to make a single React form component reusable for both creation and updates, and how to handle database relational errors gracefully in Express.