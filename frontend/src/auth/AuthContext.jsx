import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as api from "../api.js";

const AuthContext = createContext(null);

// Tine utilizatorul curent si il face disponibil in toata aplicatia
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [verificare, setVerificare] = useState(Boolean(api.getToken()));

  const logout = useCallback(() => {
    api.setToken(null);
    setUser(null);
  }, []);

  // La pornire: daca exista token salvat, se verifica daca mai este valid
  useEffect(() => {
    api.setUnauthorizedHandler(logout);
    if (!api.getToken()) return;

    api
      .fetchMe()
      .then(setUser)
      .catch(logout)
      .finally(() => setVerificare(false));
  }, [logout]);

  async function login(email, parola) {
    const { token, user } = await api.login(email, parola);
    api.setToken(token);
    setUser(user);
  }

  async function register(nume, email, parola) {
    const { token, user } = await api.register(nume, email, parola);
    api.setToken(token);
    setUser(user);
  }

  return (
    <AuthContext.Provider value={{ user, verificare, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook-ul sta langa context; regula de lint priveste doar Fast Refresh
// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth trebuie folosit în interiorul <AuthProvider>");
  return ctx;
}
