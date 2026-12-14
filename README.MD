# CineSync
A Video-on-Demand web application that allows users to manage a list of movies and TV shows (Watchlist) on personalized profiles.

## Data model
| Field | Type | Notes |
| ----------- | ------------ | ------------------------------------ |
| Media Title | text | required, max 100 chars |
| Done | boolean | toggled from the list, default false |
| Format | fixed values | Movie, TV Show, Documentary |
| Genre | relation | Action, Comedy, Sci-Fi, Drama |
| User Profile | relation | the owner of the item (from week 11) |

Sample data used across all stages:
1. Interstellar, done, Movie (film)
2. Stranger Things, active, TV Show (serial)
3. Planeta Pământ, active, Documentary (documentar)

## Stage 2: data logic
Plain JavaScript, no DOM. `mockup/filme.js` holds the array and the functions that read and change it. Results are printed in the browser console (F12).

## Stage 3: Vite and React project
The app now lives in `frontend/`, built with Vite. The data from stage 2 moved into the main component; the list is still printed raw.

## Stage 4: components
The list is rendered from the data, through two components:
- `FilmList` receives the whole array and renders one card per item.
- `FilmCard` receives a single item through props and displays it.

## Stage 5: local state and events
The application now manages data interactively using `useState` in `App.jsx`. Users can add new media, toggle the watched status via a controlled checkbox, delete items, and switch between Light and Dark themes directly from the UI.

## Stage 6: data from a mock API
The movies are loaded from a `json-server` mock API (`frontend/db.json`, started with `npm run api`) with loading and error states.

## Stage 7: form and validation
Movies can be added from the page. The form (`FilmForm`) is controlled and validated (required title of max 100 characters, year between 1900 and the current year), and every change (add, toggle, delete) goes to the API before it shows up in the list. `tw.json` and the `data-testid` attributes are used by the automatic check.

## Stage 8: routing and detail page
Three pages behind React Router: the list (`/`), a detail page at `/filme/:id` that fetches exactly one item from the API, and an about page (`/despre`), plus a 404 page for unknown addresses. A shared `Layout` (header with `NavLink`, `Outlet`, footer) wraps every page. Component styles moved to CSS Modules (`*.module.css` next to each component); `index.css` keeps only the colour variables and the shared classes.

## Stage 9: own backend
json-server is gone. The API is an Express server in `backend/`, with REST routes (`/filme`), server side validation and CORS. Data is kept in memory and resets on restart (moved to MariaDB in Stage 10).

## Stage 10: MariaDB and full CRUD
The data no longer lives in the server memory. MariaDB 11.4 runs in a Docker container (`docker-compose.yml`) and keeps its files in the `db_data` volume, so nothing is lost on restart. The backend talks to it through a `mysql2` connection pool and uses only parameterized queries (`?`), so client values never become SQL text.

### Database schema
Three tables in `database/schema.sql`, run automatically by the container on the first start:
| Table | Purpose | Notes |
| ----------- | ------------ | ------------------------------------ |
| `users` | owners of the items | filled in Stage 11; for now one demo user (id 1) |
| `genuri` | genres (SF, Drama, Horror, Natura, Actiune, Comedie) | `nume` is unique |
| `filme` | the movies, shows and documentaries | `user_id` -> `users` (`ON DELETE CASCADE`), `gen_id` -> `genuri` (`ON DELETE SET NULL`), `tip ENUM('film','serial','documentar')`, `vazut BOOLEAN` |

Notes:
- `vazut` is stored as 0/1 and converted back to `true`/`false` by `mapFilm`.
- `nota` is `DECIMAL`, which the driver returns as text, so `mapFilm` also converts it to a number.
- The `ENUM` values must match `TIPURI` in `backend/src/validation.js` and in `frontend/src/constants.js`.
- The old free text `genuri` field became the `gen_id` foreign key; the API returns `gen_id` and, through the JOIN, `gen_nume`.

### Backend
- `src/db.js`: the connection pool, configured from `backend/.env`.
- `src/server.js`: loads `.env` with `dotenv`, runs `SELECT 1` and exits with a clear message if the database is down.
- `src/routes/filme.js`: rewritten on SQL. `SELECT_FILM` is a `LEFT JOIN genuri`, reused by the list, the detail and after every insert/update, so the response always contains `gen_nume`. Every query is filtered by `user_id`. For `PATCH`, the column names come from the keys accepted by `valideazaFilm`, never from the request, and the values stay parameters.
- `src/routes/genuri.js`: `GET /genuri`, the list used by the form select.
- `src/app.js`: the foreign key error `ER_NO_REFERENCED_ROW_2` (for example `gen_id` 99) becomes a `400`, not a `500`.
- `src/validation.js`: `gen_id` must be a positive integer or `null`; empty optional texts are stored as `NULL`.

### Frontend
- `FilmForm` is reused for adding and editing (`initial`, `onSubmit`, `submitLabel`, `resetDupaSalvare`, `arataStatus`) and has a genre select (`""` becomes `null`, anything else `Number(...)`).
- `FilmDetaliuPage` has two modes: display and edit. Save sends a `PATCH`; delete asks for confirmation and goes back to the list. New `data-testid` attributes: `detail-edit`, `detail-delete`, `form-gen_id`, `form-vazut`.
- `FilmePage` loads movies and genres in parallel (`Promise.all`); a new movie goes first in the list, like the server orders it (newest first).
- `FilmCard` shows the genre next to the type badge.
- `tw.json` got `gen_id` in `sample` and `"categories": "genuri"`.

### Run the database
    cp .env.example .env                 # then change the passwords
    cp backend/.env.example backend/.env # same user, password, name and port
    docker compose up -d                 # start the database
    docker compose ps                    # wait for "healthy"
    docker compose down                  # stop, data is kept
    docker compose down -v               # stop and reset to the data in schema.sql

There are two `.env` files: the one in the root is read by Docker when it creates the database, `backend/.env` is read by the server. `DB_USER`, `DB_PASSWORD`, `DB_NAME` and `DB_PORT` must be identical in both. The app connects with a dedicated user, never with `root`. If `schema.sql` changes, run `docker compose down -v` first, because the script only runs on an empty volume.

### Manual checks
    curl -X POST localhost:3001/filme -H "Content-Type: application/json" -d '{"titlu":"Lab","an":2020,"gen_id":99}'
    -> 400 {"error":"Genul nu exista"}
    curl -X POST localhost:3001/filme -H "Content-Type: application/json" -d "{\"titlu\":\"x'); DROP TABLE filme; --\",\"an\":2020}"
    -> 201, the title is saved as plain text and the table still exists
    curl localhost:3001/filme/1%20OR%201=1
    -> 400 Id invalid

Persistence: add a movie, stop and start the Node server, refresh; then `docker compose down` and `docker compose up -d`: the movie is still there. After `docker compose down -v` only the three seed movies are back.

## Stage 11: authentication with JWT
Users can register, log in and log out. Passwords are stored only as bcrypt hashes, protected routes check a JWT, and every movie belongs to the user who created it: two users see completely separate lists. Security lives on the server, the interface only reflects it.

Demo accounts (password for both: `parola123`):
- `luca@cinesync.local` (3 movies)
- `gabriel@cinesync.local` (2 movies)

### How it works
    POST /auth/login {email, parola}  ->  { token, user }
    GET  /filme   Authorization: Bearer <token>
    server: verifies the signature -> req.user = { id } -> WHERE user_id = ?

### Backend
- `src/routes/auth.js`: `POST /auth/register` (name, email, password of at least 8 characters; `409` for a duplicate email), `POST /auth/login` and `GET /auth/me`. Passwords use `bcryptjs` (cost 10); the hash never leaves the server (`userPublic`). Login answers `401` with the same message for a wrong password and for an unknown email, so existing accounts cannot be discovered.
- `src/middleware/auth.js`: `requireAuth` reads `Authorization: Bearer <token>`, verifies it with `JWT_SECRET` and sets `req.user`. Missing, invalid or expired token gives `401`.
- `src/app.js`: `/auth` is public, everything under `/filme` goes through `requireAuth`. `/genuri` stays public (shared list for the form select).
- `src/routes/filme.js`: the ownership rule. The id of the owner is always `req.user.id` (list, read by id, insert, update, delete), never a `user_id` from the body, the URL or the query. A movie of another user gives `404`, not `403`, so even its existence is not confirmed.
- `src/server.js`: the server refuses to start without `JWT_SECRET` of at least 32 characters.
- `database/schema.sql`: two demo users with bcrypt hashes and different movies for each.

### Frontend
- `api.js`: the token is kept in `localStorage`, sent automatically on every request, and a `401` on a protected route logs the user out.
- `auth/AuthContext.jsx`: current user, `login`, `register`, `logout`. On start, a saved token is checked with `/auth/me`, so a refresh keeps the session and an expired token ends it silently.
- `auth/ProtectedRoute.jsx`: sends visitors to `/login` and remembers the requested page, so after login the user lands exactly there.
- `pages/LoginPage.jsx`, `pages/RegisterPage.jsx`, `pages/AuthForm.module.css`: controlled forms, server errors are shown (for example the `409`).
- `components/Layout.jsx`: the name of the user and the logout button for logged in users; Login and Register links for visitors.
- New `data-testid` attributes: `login-email`, `login-password`, `login-submit`, `login-error`, `logout`.
- The list, the detail page and the statistics page are private; the about page, login and register are public.

### Configuration
`backend/.env` needs two new variables (see `backend/.env.example`):

    JWT_SECRET=<long random string>
    JWT_EXPIRES_IN=2h

Generate a secret with:

    node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"

The value from `.env.example` is public on GitHub and must never be used as a real secret. The schema changed, so reset the database once: `docker compose down -v`, then `docker compose up -d`.

### Manual checks
    TOKEN=$(curl -s -X POST localhost:3001/auth/login -H "Content-Type: application/json" \
      -d '{"email":"luca@cinesync.local","parola":"parola123"}' \
      | node -pe "JSON.parse(require('fs').readFileSync(0)).token")
    curl localhost:3001/filme                                      # 401
    curl -H "Authorization: Bearer $TOKEN" localhost:3001/filme    # only Luca's movies
    curl -H "Authorization: Bearer $TOKEN" localhost:3001/filme/4  # Gabriel's movie: 404
    curl -X DELETE -H "Authorization: Bearer $TOKEN" localhost:3001/filme/4   # 404 too

Passwords in the database start with `$2b$10$`:

    docker compose exec db mariadb -u cinesync -p cinesync -t -e "SELECT id, email, parola_hash FROM users"

Known compromise: the token is stored in `localStorage`, so any script running in the page can read it. Real applications prefer `httpOnly` cookies; for this project the simpler option was chosen.

## How to run
    cp .env.example .env && cp backend/.env.example backend/.env
    docker compose up -d                        # database, wait for healthy
    cd backend && npm install && npm run dev    # terminal 1, port 3001
    cd frontend && npm install && npm run dev   # terminal 2, port 5173

Then open `http://localhost:5173` and log in with `luca@cinesync.local` / `parola123`. Quick check: `http://localhost:3001/health`.

*(Note: The static mockup and Stage 2 console logic remain available in `mockup/index.html`.)*

## Stage 12: Docker Compose
The whole app runs with one command: nginx serves the built frontend, Node runs the API, MariaDB keeps the data.

    cp .env.example .env     # then change the passwords and JWT_SECRET
    docker compose up --build

App: http://localhost:8080 · API: http://localhost:3001

- `backend/Dockerfile`: `node:22-alpine`, `npm ci --omit=dev`, runs as the `node` user.
- `frontend/Dockerfile`: two steps, Node builds the files, nginx serves them. `VITE_API_URL` is a build argument, because Vite writes it into the JavaScript at build time. It is `http://localhost:3001` (the address seen by the browser), not `http://backend:3001`.
- `frontend/nginx.conf`: `try_files` sends unknown addresses to `index.html`, so refreshing `/filme/1` is not a 404.
- `docker-compose.yml`: three services (`db`, `backend`, `frontend`). The backend starts after the database is healthy, uses `DB_HOST: db` and `CORS_ORIGIN` on port 8080. Required secrets use `${VAR:?message}`. The database port is no longer published.
- `backend/src/server.js`: retries the database connection (10 times, 3 seconds apart) instead of exiting on the first error.
- `docker compose down` keeps the data, `docker compose down -v` resets it. For development, `npm run dev` still works with `backend/.env`.

## Status
- [x] Stage 1: static mockup
- [x] Stage 2: data logic in JavaScript
- [x] Stage 3: Vite and React project
- [x] Stage 4: components rendered from data
- [x] Stage 5: local state and events
- [x] Stage 6: data from a mock API
- [x] Stage 7: form and validation
- [x] Stage 8: routing and detail page
- [x] Stage 9: own backend with Express
- [x] Stage 10: MariaDB and full CRUD
- [x] Stage 11: authentication with JWT
- [x] Stage 12: Docker Compose
- [ ] Stage 13: final presentation

## AI usage
Used Google Gemini for visual styling adaptation (Netflix-style dark theme), pure JavaScript array methods and immutability verification in Stage 2, Vite/React setup in Stage 3, and component validation for Stage 4. Full details are documented in `ai-log/`.

---

## Checklists

### Stage 2 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S2-R1 | JS file linked, logs on page load | [`index.html L69`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/mockup/index.html#L69) | open page, F12 |
| S2-R2 | 3+ items with id, name, state, tag | [`filme.js L3-L7`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/mockup/filme.js#L3-L7) | read |
| S2-R3 | list, count, search, add, toggle, delete | [`filme.js L9-L57`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/mockup/filme.js#L9-L57) | console output |
| S2-R4 | add rejects empty name and invalid tag | [`filme.js L29-L37`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/mockup/filme.js#L29-L37) | last 2 console lines |
| S2-R5 | original array unchanged after add | [`filme.js L65-L67`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/mockup/filme.js#L65-L67) | console line |
| S2-R6 | README Stage 2 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/README.MD#L18), [`stage-02.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/ai-log/stage-02.md) | read |
| S2-R7 | commit "Stage 2" pushed | [Stage 2 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/67aa0feeba020806054e1654f56ad150a35d0892) | commit history |

### Stage 3 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S3-R1 | `npm run dev` starts without errors | [`package.json L6-L12`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/package.json#L6-L12) | `npm install`, `npm run dev` |
| S3-R2 | app name and counter computed from data | [`FilmePage.jsx L141-L143`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L141-L143) | edit data, save |
| S3-R3 | data from README, not from the example | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/README.MD#L13) | compare with README |
| S3-R4 | stage 1 styles reused | [`index.css`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/index.css) | look at the page |
| S3-R5 | `node_modules` ignored, build passes | [`.gitignore L10-L12`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/.gitignore#L10-L12) | `npm run build` |
| S3-R6 | README Stage 3 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/README.MD#L21), [`stage-03.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/ai-log/stage-03.md) | read |
| S3-R7 | commit "Stage 3" pushed | [Stage 3 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/495661f0b945d5d556edf59ae0d60d3f24ad21be) | commit history |

### Stage 4 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S4-R1 | 2+ components in `src/components/` | [`frontend/src/components/`](https://github.com/Luca05100/proiect-tw-cinesync/tree/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components) | open folder |
| S4-R2 | card receives data through props | [`FilmCard.jsx L6-L12`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L6-L12) | read |
| S4-R3 | map + key={id}, no console warnings | [`FilmList.jsx L9-L19`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmList.jsx#L9-L19) | F12, Console |
| S4-R4 | message for empty list | [`FilmList.jsx L5-L7`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmList.jsx#L5-L7) | set array to `[]` |
| S4-R5 | state changes the card look | [`FilmCard.jsx L9`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L9) | toggle a done flag |
| S4-R6 | README Stage 4 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/README.MD#L24), [`stage-04.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/ai-log/stage-04.md) | read |
| S4-R7 | commit "Stage 4" pushed | [Stage 4 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/07b816ff539c7c370b36a63bde2e583f824e8cdb) | commit history |

### Stage 5 Checklist
| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S5-R1 | local state (`useState`) for list and theme | [`FilmePage.jsx L24-L29`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L24-L29) | read code |
| S5-R2 | add form placed above the list | [`FilmePage.jsx L238`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L238) | test adding item |
| S5-R3 | controlled checkbox toggles status | [`FilmCard.jsx L16-L20`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L16-L20) | click checkbox |
| S5-R4 | delete button removes item | [`FilmCard.jsx L50-L57`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L50-L57) | click delete button |
| S5-R5 | theme toggle switches light/dark mode | [`Layout.jsx L30-L43`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/Layout.jsx#L30-L43), [`Layout.jsx L107-L120`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/Layout.jsx#L107-L120) | click theme button |
| S5-R6 | README Stage 5 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/README.MD#L29), [`stage-05.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/ai-log/stage-05.md) | read |
| S5-R7 | commit "Stage 5: checklist" pushed | [Stage 5 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/fd60ebacd5b3ad39324e61e91afad35ac72b7a68) | commit history |

### Stage 6 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S6-R1 | `npm run api` starts, route shows JSON | [`package.json L11`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/package.json#L11), [`db.json`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/db.json) | open `localhost:3001/filme` |
| S6-R2 | data no longer in React code | [`FilmePage.jsx L24`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L24) | read |
| S6-R3 | loading message while waiting | [`FilmePage.jsx L121-L127`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L121-L127) | `--delay 4000` |
| S6-R4 | error message when API is down | [`FilmePage.jsx L42-L47`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L42-L47), [`FilmePage.jsx L130-L137`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L130-L137) | stop `npm run api`, refresh |
| S6-R5 | fetch only in api.js, URL from env | [`api.js L1-L18`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/api.js#L1-L18), [`.env.example L1`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/.env.example#L1) | search for `fetch` |
| S6-R6 | README Stage 6 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/README.MD#L32), [`stage-06.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/ai-log/stage-06.md) | read |
| S6-R7 | commit "Stage 6" pushed | [Stage 6 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/0250d27b7cd9ecf50b712fdd8817457298a5e617) | commit history |

### Stage 7 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S7-R1 | controlled form: value + onChange on every field | [`FilmForm.jsx L89-L149`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmForm.jsx#L89-L149) | read |
| S7-R2 | empty title shows an error, nothing is sent | [`FilmForm.jsx L18-L42`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmForm.jsx#L18-L42), [`FilmForm.jsx L49-L53`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmForm.jsx#L49-L53) | submit empty, watch Network |
| S7-R3 | added item shows in the list and survives refresh | [`FilmePage.jsx L63-L66`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L63-L66), [`api.js L30-L32`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/api.js#L30-L32) | add, refresh |
| S7-R4 | toggle and delete survive refresh | [`FilmePage.jsx L68-L90`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmePage.jsx#L68-L90) | toggle/delete, refresh |
| S7-R5 | button disabled while sending, form cleared only on success | [`FilmForm.jsx L56-L79`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmForm.jsx#L56-L79), [`FilmForm.jsx L151-L158`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmForm.jsx#L151-L158) | `--delay 3000`; stop API and submit |
| S7-R6 | tw.json and the data-testid attributes from table 7.3 | [`tw.json`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/tw.json), [`FilmCard.jsx L12`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L12), [`FilmCard.jsx L20`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L20), [`FilmCard.jsx L55`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L55) | `querySelectorAll` in the console |
| S7-R7 | README Stage 7 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/README.MD#L35), [`stage-07.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/ai-log/stage-07.md) | read |
| S7-R8 | commit "Stage 7" pushed | [Stage 7 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/cfb360c50bc6a6b7317819cadbe02589f305da58) | commit history |

### Stage 8 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S8-R1 | header navigation changes page without reload | [`App.jsx L12-L20`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/App.jsx#L12-L20), [`Layout.jsx L72-L82`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/Layout.jsx#L72-L82) | click header links |
| S8-R2 | click on an item opens its detail page | [`FilmCard.jsx L30-L36`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L30-L36) | click a film card |
| S8-R3 | refresh on the detail URL works; missing id shows an error | [`FilmDetaliuPage.jsx L8-L35`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmDetaliuPage.jsx#L8-L35), [`FilmDetaliuPage.jsx L45-L56`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmDetaliuPage.jsx#L45-L56) | refresh `/films/1`; open `/films/9999` |
| S8-R4 | unknown URL shows the app 404 page | [`App.jsx L18`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/App.jsx#L18), [`NotFoundPage.jsx`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/NotFoundPage.jsx) | open `/abc` |
| S8-R5 | each component has its .module.css; index.css only shared styles | [`frontend/src/components/*.module.css`](https://github.com/Luca05100/proiect-tw-cinesync/tree/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components), [`index.css`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/index.css) | read code |
| S8-R6 | data-testid attributes from tables 7.3 and 8.2; detail route `/<resource>/:id` | [`FilmCard.jsx L12`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/components/FilmCard.jsx#L12), [`FilmDetaliuPage.jsx L61`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/pages/FilmDetaliuPage.jsx#L61), [`App.jsx L15`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/frontend/src/App.jsx#L15) | search `data-testid` in code |
| S8-R7 | README Stage 8 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/README.MD#L38), [`stage-08.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/2cafc591d0f25dcd0f379290110a0a0c7f7cfc2a/ai-log/stage-08.md) | read |
| S8-R8 | commit "Stage 8" pushed | [Stage 8 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/9fd0984eb60d0d885d28f3cff79b8b8bc4a9b526) | commit history |

### Stage 9 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S9-R1 | Express server with REST routes for the resource | [`filme.js L43-L88`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/src/routes/filme.js#L43-L88), [`app.js L18`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/src/app.js#L18) | `GET /filme`, `GET /filme/1` |
| S9-R2 | `POST` validates on the server and answers 400 with a message | [`validation.js L9-L77`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/src/validation.js#L9-L77), [`filme.js L55-L68`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/src/routes/filme.js#L55-L68) | POST with an empty title |
| S9-R3 | `PATCH` and `DELETE` work; unknown or invalid id gives 404 / 400 | [`filme.js L29-L41`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/src/routes/filme.js#L29-L41), [`filme.js L70-L88`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/src/routes/filme.js#L70-L88) | `PATCH /filme/999`, `DELETE /filme/abc` |
| S9-R4 | CORS allows the frontend origin | [`app.js L7-L9`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/src/app.js#L7-L9) | open the app, list loads without CORS error |
| S9-R5 | unknown route returns JSON 404; errors handled in one place | [`app.js L20-L30`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/src/app.js#L20-L30) | `GET /nimic`, invalid JSON body |
| S9-R6 | frontend reads the server error message; json-server removed | [`api.js L12-L16`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/frontend/src/api.js#L12-L16), [`package.json`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/backend/package.json) | submit an invalid film from the UI |
| S9-R7 | README Stage 9 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/README.MD#L41), [`stage-09.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/f38324e12753191f2307047ab84ef59c21e7d56e/ai-log/stage-09.md) | read |
| S9-R8 | commit "Stage 9" pushed | [Stage 9 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/f38324e12753191f2307047ab84ef59c21e7d56e) | commit history |

### Stage 10 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S10-R1 | three tables with primary and foreign keys | [`schema.sql L14-L47`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/database/schema.sql#L14-L47) | read |
| S10-R2 | data survives server and container restart | [`docker-compose.yml L16-L17`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/docker-compose.yml#L16-L17) | add, restart, refresh |
| S10-R3 | list shows the genre name via JOIN | [`filme.js L11-L18 (SELECT_FILM)`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/backend/src/routes/filme.js#L11-L18) | open the list |
| S10-R4 | add, edit, toggle, delete from the UI | [`FilmDetaliuPage.jsx L43-L57`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/frontend/src/pages/FilmDetaliuPage.jsx#L43-L57), [`FilmDetaliuPage.jsx L139-L155`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/frontend/src/pages/FilmDetaliuPage.jsx#L139-L155) | try each |
| S10-R5 | no SQL built from client values | [`filme.js`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/backend/src/routes/filme.js) (all queries use `?`) | search for `${` in queries |
| S10-R6 | `.env` not on GitHub, app user is not root | [`.gitignore`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/.gitignore), [`backend/.env.example`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/backend/.env.example) | repo file list |
| S10-R7 | compose up starts the DB, down -v resets it | [`docker-compose.yml`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/docker-compose.yml) | run both |
| S10-R8 | README Stage 10 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/README.MD), [`stage-10.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH/ai-log/stage-10.md) | read |
| S10-R9 | commit "Stage 10" pushed | [Stage 10 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/COMMIT_HASH) | commit history |

### Stage 11 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S11-R1 | register creates an account; password stored only as a bcrypt hash | [`auth.js L27-L56`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/backend/src/routes/auth.js#L27-L56) | `SELECT parola_hash FROM users` |
| S11-R2 | wrong login returns 401 with a message that does not say what was wrong | [`auth.js L58-L76`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/backend/src/routes/auth.js#L58-L76) | wrong password, unknown email |
| S11-R3 | protected route returns 401 without token | [`app.js L24`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/backend/src/app.js#L24), [`auth.js (middleware)`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/backend/src/middleware/auth.js) | curl without header |
| S11-R4 | two users see different lists | [`filme.js (req.user.id)`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/backend/src/routes/filme.js) | log in as Luca, then Gabriel |
| S11-R5 | another user's item gives 404 on read, update and delete | [`filme.js L37-L49 (incarcaFilm)`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/backend/src/routes/filme.js#L37-L49) | curl with Luca's token on Gabriel's id |
| S11-R6 | user_id comes only from req.user.id | [`filme.js`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/backend/src/routes/filme.js) | search for `DEMO_USER_ID`, `req.body.user_id` |
| S11-R7 | refresh keeps the session, logout closes it | [`AuthContext.jsx L7-L45`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/frontend/src/auth/AuthContext.jsx#L7-L45) | refresh, then Iesire |
| S11-R8 | README Stage 11 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/README.MD), [`stage-11.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/COMMIT_HASH11/ai-log/stage-11.md) | read |
| S11-R9 | commit "Stage 11" pushed | [Stage 11 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/COMMIT_HASH11) | commit history |

### Stage 12 Checklist

| ID | Requirement | Where (permalink) | How to check |
| :--- | :--- | :--- | :--- |
| S12-R1 | on a clean clone, `compose up --build` starts all three services | [`docker-compose.yml`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/docker-compose.yml), [`backend/Dockerfile`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/backend/Dockerfile), [`frontend/Dockerfile`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/frontend/Dockerfile) | clone, `cp .env.example .env`, `docker compose up --build` |
| S12-R2 | app opens on 8080 and login works | [`docker-compose.yml L30 (CORS_ORIGIN)`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/docker-compose.yml#L30), [`docker-compose.yml L49 (VITE_API_URL)`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/docker-compose.yml#L49) | open localhost:8080, log in |
| S12-R3 | refresh on a detail page is not a 404 | [`nginx.conf L7-L9 (try_files)`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/frontend/nginx.conf#L7-L9) | refresh `/filme/1` |
| S12-R4 | data survives `compose down` + `up` | [`docker-compose.yml L15 (db_data)`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/docker-compose.yml#L15) | add a film, `down`, `up -d`, check |
| S12-R5 | `.env.example` in the repo, `.env` not | [`.env.example`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/.env.example), [`.gitignore L3`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/.gitignore#L3) | repo file list |
| S12-R6 | `package-lock.json` committed for both projects | [`backend/package-lock.json`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/backend/package-lock.json), [`frontend/package-lock.json`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/frontend/package-lock.json) | repo file list |
| S12-R7 | README Stage 12 section + AI log | [`README.MD`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/README.MD#L162), [`stage-12.md`](https://github.com/Luca05100/proiect-tw-cinesync/blob/c89e3dfed6798dfbffdab6759680c04a2be05c1f/ai-log/stage-12.md) | read |
| S12-R8 | commit "Stage 12" pushed | [Stage 12 commit](https://github.com/Luca05100/proiect-tw-cinesync/commit/48a87c629d89c6b60772403f7d8ad05028c6c5c9) | commit history |
