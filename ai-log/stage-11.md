# Stage 11: AI log

## Tools
- Gemini
- https://share.gemini.google/XOaqItP9qrFD

## Key requests
### 1. Password Hashing, JWT Configuration, and Demo Seed Data
- **Asked**: Help implementing Stage 11 JWT authentication for the CineSync (WatchList) project, including `bcryptjs` and `jsonwebtoken` setup, `JWT_SECRET` startup validation, and demo users with hashed passwords and separate movie records.
- **Got**: Updated `backend/.env.example` with `JWT_SECRET` and `JWT_EXPIRES_IN`, startup validation in `backend/src/server.js` rejecting missing or short secrets (< 32 characters), and `database/schema.sql` with two demo users (`ana@cinesync.local` and `bogdan@cinesync.local`, password `parola123` hashed with bcrypt cost 10) and distinct entries in `filme`.
- **Changed or rejected**: Adapted the schema and demo accounts/records to the CineSync theme (`users`, `genuri`, `filme`, `/filme`) rather than the TaskFlow example (`tasks`, `categorii`).

### 2. Auth Routes, `requireAuth` Middleware, and Ownership Enforcement
- **Asked**: Assistance creating `/auth/register`, `/auth/login`, and `/auth/me`, protecting routes with a JWT middleware, and enforcing ownership so `user_id` always comes from the token.
- **Got**: Implementation of `backend/src/routes/auth.js` (returning `{ token, user }` without `parola_hash`, returning identical generic 401 errors for wrong password or unknown email, and 409 on duplicate email), `backend/src/middleware/auth.js` (`requireAuth` setting `req.user` from the verified token), route protection in `backend/src/app.js`, and replacement of `DEMO_USER_ID` with `req.user.id` across `backend/src/routes/filme.js` returning 404 for items belonging to another user.
- **Changed or rejected**: Kept `user_id` strictly sourced from `req.user.id` across list, single-item, create, update, and delete queries while ignoring any client-supplied `user_id`.

### 3. React Auth Context, Protected Routes, Login/Register UI, and Header
- **Asked**: How to wire JWT token handling, authentication context, route guards, login/registration forms, and user header controls in React.
- **Got**: Updated `frontend/src/api.js` (`getToken`, `setToken`, `Authorization: Bearer` header, `login`, `register`, `fetchMe`, and `401` unauthorized handler), created `AuthContext.jsx` and `ProtectedRoute.jsx` (preserving `state={{ from: location }}`), wrapped the app in `main.jsx`, configured public/private routes in `App.jsx`, added `LoginPage.jsx`, `RegisterPage.jsx`, and `AuthForm.module.css`, and updated `Layout.jsx` and `Layout.module.css` with user display name and logout button.
- **Changed or rejected**: Kept token storage in `localStorage` for simplicity in the course project while noting the XSS trade-off compared to `httpOnly` cookies, and added the `eslint-disable-next-line react-refresh/only-export-components` comment in `AuthContext.jsx` for `useAuth`.

## What I learned / what did not work
I learned how `bcrypt` hashes passwords with a per-user salt and compares them without decryption, how JWT payloads are base64url-encoded and signed with `JWT_SECRET` on the server, and why authorization and ownership checks (`AND user_id = ?` using `req.user.id`) must live on the backend rather than in the UI. I also learned why returning `404` instead of `403` on another user's resource avoids leaking resource existence, why login error messages should not reveal whether the email exists, how `ProtectedRoute` and `/auth/me` handle redirects and session persistence across page refreshes, and why `docker compose down -v` is needed to re-run `schema.sql` on an existing volume.