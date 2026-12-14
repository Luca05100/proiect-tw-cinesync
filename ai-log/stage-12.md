# Stage 12: AI log

## Tools
- Gemini
- https://share.gemini.google/aeBc0jHmSiKz

## Key requests
### 1. Backend Startup Database Retry & Multi-Stage Dockerfiles
- **Asked**: Help preparing the backend for container startup resilience and writing Dockerfiles (and `.dockerignore` files) for both the backend and the frontend, adapted to the CineSync project.
- **Got**: Updated `backend/src/server.js` with a database connection retry loop (`asteaptaDb`) before `app.listen`, created `backend/Dockerfile` (`node:22-alpine`, `npm ci --omit=dev`, non-root `node` user) and `backend/.dockerignore`, and created a two-stage `frontend/Dockerfile` (`node:22-alpine` build stage followed by `nginx:1.27-alpine` serving `/app/dist`) plus `frontend/.dockerignore`.
- **Changed or rejected**: Passed `VITE_API_URL` as a build argument (`ARG` / `ENV`) during the frontend build stage because Vite replaces `import.meta.env.VITE_*` values at build time rather than runtime.

### 2. Nginx SPA Routing & Three-Service Docker Compose Configuration
- **Asked**: Assistance configuring Nginx for client-side routing and wiring `db`, `backend`, and `frontend` together in `docker-compose.yml` with environment variables and health checks.
- **Got**: Created `frontend/nginx.conf` with `try_files $uri $uri/ /index.html;` so deep links and page reloads on detail routes do not return Nginx `404`, along with long-lived caching rules for `/assets/`. Updated `docker-compose.yml` with `mariadb:11.4` (`db_data` volume, `schema.sql` init mount, and healthcheck), `backend` (`DB_HOST: db`, `CORS_ORIGIN` pointing to the frontend port, and `depends_on` with `condition: service_healthy`), and `frontend` (`VITE_API_URL` pointing to `http://localhost:${BACKEND_PORT:-3001}`).
- **Changed or rejected**: Kept `VITE_API_URL` aimed at `http://localhost:3001` (the address reachable by the user's browser) instead of `http://backend:3001` (which only resolves inside the Compose network), and left port `3306` unpublished on the host by default.

### 3. Environment Template, Clean-Clone Verification & Repository Checklist
- **Asked**: How to configure `.env.example` with required variable checks and validate a clean-clone startup workflow for Stage 12.
- **Got**: Updated `.env.example` with database credentials, `JWT_SECRET` (minimum 32 characters), `JWT_EXPIRES_IN`, `FRONTEND_PORT`, and `BACKEND_PORT`, while using `${VAR:?message}` required checks in `docker-compose.yml` and keeping `.env` ignored in `.gitignore`. Verified clean-clone startup (`cp .env.example .env` and `docker compose up --build`), data persistence across `docker compose down` and `up` (and reset via `down -v`), and `package-lock.json` presence in both `backend/` and `frontend/`.
- **Changed or rejected**: Used placeholder test values in `.env.example` so clean-clone automated checks can boot immediately while reminding to replace secrets locally in `.env`.

## What I learned / what did not work
I learned how to containerize a full three-service application (MariaDB, Node/Express backend, and Nginx-served React frontend) so it runs from a single `docker compose up --build` command without local Node or database setup. I saw clearly why browser requests must target `http://localhost:3001` while container-to-container database traffic uses the service name `db`, why Vite environment variables must be supplied at build time, why `try_files` is required in Nginx for SPA routes on page reload, why `package-lock.json` must be committed for `npm ci`, and why running the backend container as the non-root `node` user improves container security.