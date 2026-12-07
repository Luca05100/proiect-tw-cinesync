import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthContext.jsx";
import styles from "./AuthForm.module.css";

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState("");
  const [parola, setParola] = useState("");
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  // Pagina pe care utilizatorul a incercat sa o deschida inainte de redirectionare
  const destinatie = location.state?.from?.pathname || "/";

  if (user) return <Navigate to={destinatie} replace />;

  async function handleSubmit(e) {
    e.preventDefault();

    if (!email.trim() || !parola) {
      setEroare("Completează email-ul și parola.");
      return;
    }

    setTrimite(true);
    try {
      await login(email, parola);
      navigate(destinatie, { replace: true });
    } catch (err) {
      setEroare(err.message);
    } finally {
      setTrimite(false);
    }
  }

  return (
    <section className={`panel ${styles.wrap}`}>
      <h2>Autentificare</h2>
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <label>
          Email
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            data-testid="login-email"
          />
        </label>
        <label>
          Parolă
          <input
            type="password"
            value={parola}
            onChange={(e) => setParola(e.target.value)}
            autoComplete="current-password"
            data-testid="login-password"
          />
        </label>
        {eroare && (
          <p className="error" data-testid="login-error">
            {eroare}
          </p>
        )}
        <button
          type="submit"
          className="btn"
          disabled={trimite}
          data-testid="login-submit"
        >
          {trimite ? "Se verifică..." : "Intră în cont"}
        </button>
      </form>
      <p className={styles.alt}>
        Nu ai cont? <Link to="/register">Creează unul</Link>
      </p>
      <p className={styles.demo}>
        Conturi demo: luca@cinesync.local sau gabriel@cinesync.local, parola
        parola123
      </p>
    </section>
  );
}
