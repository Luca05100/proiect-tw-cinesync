import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { deleteFilm, fetchFilm, fetchGenuri, updateFilm } from "../api.js";
import FilmForm from "../components/FilmForm.jsx";
import Poza from "../components/Poza.jsx";
import { ETICHETE_TIP } from "../constants.js";
import styles from "./FilmDetaliuPage.module.css";

export default function FilmDetaliuPage() {
  const { id } = useParams(); // text din URL, de exemplu "3"
  const navigate = useNavigate();
  const [film, setFilm] = useState(null);
  const [genuri, setGenuri] = useState([]);
  const [editare, setEditare] = useState(false);
  const [actiune, setActiune] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Se reîncarcă dacă se schimbă id-ul din adresă
  useEffect(() => {
    let ignore = false;

    Promise.all([fetchFilm(id), fetchGenuri()])
      .then(([dateFilm, dateGenuri]) => {
        if (!ignore) {
          setFilm(dateFilm);
          setGenuri(dateGenuri);
          setError(null); // o eroare de la un id anterior nu mai este valabilă
        }
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [id]);

  async function handleSave(modificari) {
    const actualizat = await updateFilm(film.id, modificari);
    setFilm(actualizat);
    setEditare(false);
  }

  async function handleDelete() {
    if (!window.confirm(`Ștergi „${film.titlu}”?`)) return;
    try {
      await deleteFilm(film.id);
      navigate("/"); // pagina filmului nu mai exista
    } catch (err) {
      setActiune(err.message);
    }
  }

  if (loading) {
    return (
      <p className="info" data-testid="loading">
        Se încarcă...
      </p>
    );
  }

  if (error) {
    return (
      <section className="panel">
        <p className="error" data-testid="error">
          Filmul nu a putut fi încărcat: {error}
        </p>
        <p>
          <Link to="/">Înapoi la listă</Link>
        </p>
      </section>
    );
  }

  const tip = Object.hasOwn(ETICHETE_TIP, film.tip) ? film.tip : "film";

  return (
    <section className={styles.detail} data-testid="detail">
      <Link to="/" className={styles.back}>
        ← Înapoi la listă
      </Link>

      {editare ? (
        <>
          <h2>Editează filmul</h2>
          <FilmForm
            genuri={genuri}
            initial={film}
            onSubmit={handleSave}
            submitLabel="Salvează"
            resetDupaSalvare={false}
            arataStatus
          />
          <button
            type="button"
            className={styles.cancel}
            onClick={() => setEditare(false)}
          >
            Renunță
          </button>
        </>
      ) : (
        <>
          <h2 className={film.vazut ? styles.done : undefined} data-testid="detail-title">
            {film.titlu}
          </h2>

          <Poza film={film} className={styles.poza} />

          {film.descriere && <p className={styles.descriere}>{film.descriere}</p>}

          <dl className={styles.fields}>
            <dt>Format</dt>
            <dd>
              <span className={`badge badge-${tip}`}>{ETICHETE_TIP[tip]}</span>
            </dd>
            <dt>Gen</dt>
            <dd>{film.gen_nume ?? "Fără gen"}</dd>
            <dt>An</dt>
            <dd>{film.an ?? "—"}</dd>
            <dt>Status</dt>
            <dd>{film.vazut ? "Vizionat" : "De văzut"}</dd>
            <dt>ID</dt>
            <dd>{film.id}</dd>
          </dl>

          {actiune && (
            <p className="error" data-testid="error">
              {actiune}
            </p>
          )}

          <div className={styles.actions}>
            <button
              type="button"
              className="btn"
              onClick={() => setEditare(true)}
              data-testid="detail-edit"
            >
              Editează
            </button>
            <button
              type="button"
              className="btn-danger"
              onClick={handleDelete}
              data-testid="detail-delete"
            >
              Șterge
            </button>
          </div>
        </>
      )}
    </section>
  );
}
