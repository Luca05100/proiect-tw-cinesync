// Toate cererile HTTP stau aici; componentele nu apelează fetch direct.
export const API_URL =
  import.meta.env.VITE_API_URL ?? "http://localhost:3001";

const TOKEN_KEY = "cinesync_token";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

// AuthProvider inregistreaza aici functia de iesire din cont, pentru 401
let onUnauthorized = () => {};

export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// Funcție comună: trimite JSON și aruncă eroare dacă răspunsul nu este 2xx
async function request(path, options = {}) {
  const token = getToken();
  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });

  if (!res.ok) {
    // API-ul propriu raspunde cu { error: "..." }
    const body = await res.json().catch(() => ({}));
    // Token expirat sau invalid pe o ruta protejata: iesire din cont
    if (res.status === 401 && token && !path.startsWith("/auth/")) {
      onUnauthorized();
    }
    throw new Error(body.error || `Eroare server: ${res.status}`);
  }

  // 204 No Content nu are corp
  return res.status === 204 ? null : res.json();
}

export async function fetchFilme() {
  const data = await request("/filme");

  if (!Array.isArray(data)) {
    throw new Error("Răspunsul serverului nu conține o listă de filme");
  }

  return data;
}

export function createFilm(film) {
  return request("/filme", { method: "POST", body: JSON.stringify(film) });
}

export function updateFilm(id, changes) {
  return request(`/filme/${id}`, {
    method: "PATCH",
    body: JSON.stringify(changes),
  });
}

export function deleteFilm(id) {
  return request(`/filme/${id}`, { method: "DELETE" });
}

export function fetchFilm(id) {
  return request(`/filme/${id}`);
}

export function fetchGenuri() {
  return request("/genuri");
}

export function login(email, parola) {
  return request("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, parola }),
  });
}

export function register(nume, email, parola) {
  return request("/auth/register", {
    method: "POST",
    body: JSON.stringify({ nume, email, parola }),
  });
}

export function fetchMe() {
  return request("/auth/me");
}
