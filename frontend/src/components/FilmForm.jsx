import { useState } from "react";
import { TIPURI } from "../constants.js";
import styles from "./FilmForm.module.css";

const TITLU_MAX = 100;
const AN_MIN = 1900;

const GOL = {
  titlu: "",
  tip: "film",
  an: "",
  poza: "",
  descriere: "",
  gen_id: null,
  vazut: false,
};

// Folosit si la adaugare (pagina cu lista), si la editare (pagina de detaliu)
export default function FilmForm({
  genuri = [],
  initial = GOL,
  onSubmit,
  submitLabel = "Adaugă filmul",
  resetDupaSalvare = true,
  arataStatus = false,
}) {
  const [titlu, setTitlu] = useState(initial.titlu);
  const [tip, setTip] = useState(initial.tip);
  const [an, setAn] = useState(String(initial.an));
  const [poza, setPoza] = useState(initial.poza ?? "");
  const [descriere, setDescriere] = useState(initial.descriere ?? "");
  const [genId, setGenId] = useState(initial.gen_id);
  const [vazut, setVazut] = useState(initial.vazut);
  const [eroare, setEroare] = useState("");
  const [trimite, setTrimite] = useState(false);

  function valideaza() {
    const t = titlu.trim();
    const anCurent = new Date().getFullYear();
    const anText = an.trim();

    if (t === "") return "Titlul este obligatoriu.";
    if (t.length > TITLU_MAX) {
      return `Titlul are maximum ${TITLU_MAX} de caractere.`;
    }
    if (!TIPURI.some((x) => x.value === tip)) return "Tipul ales nu este valid.";
    if (anText === "") return "Anul este obligatoriu.";

    const anNumar = Number(anText);
    if (!Number.isInteger(anNumar) || anNumar < AN_MIN || anNumar > anCurent) {
      return `Anul trebuie să fie între ${AN_MIN} și ${anCurent}.`;
    }

    // Poza este optionala: adresa http(s) sau cale locala (/posters/...)
    const pozaText = poza.trim();
    if (pozaText !== "" && !/^(https?:\/\/|\/)\S+$/i.test(pozaText)) {
      return "Poza trebuie să fie o adresă care începe cu http://, https:// sau /.";
    }

    return "";
  }

  async function handleSubmit(e) {
    e.preventDefault(); // oprește reîncărcarea paginii

    if (trimite) return;

    const mesaj = valideaza();
    if (mesaj) {
      setEroare(mesaj);
      return;
    }

    setEroare("");
    setTrimite(true);

    try {
      await onSubmit({
        titlu: titlu.trim(),
        tip,
        an: Number(an.trim()),
        vazut,
        gen_id: genId,
        poza: poza.trim(),
        descriere: descriere.trim(),
      });

      // Golim câmpurile doar după ce serverul a confirmat salvarea
      if (resetDupaSalvare) {
        setTitlu(GOL.titlu);
        setTip(GOL.tip);
        setAn(GOL.an);
        setPoza(GOL.poza);
        setDescriere(GOL.descriere);
        setGenId(GOL.gen_id);
        setVazut(GOL.vazut);
      }
    } catch (err) {
      setEroare(err instanceof Error ? err.message : "Salvarea a eșuat.");
    } finally {
      setTrimite(false);
    }
  }

  return (
    <form
      className={styles.form}
      onSubmit={handleSubmit}
      noValidate
      data-testid="form"
    >
      <label>
        Titlu
        <input
          type="text"
          value={titlu}
          onChange={(e) => setTitlu(e.target.value)}
          placeholder="Ex: Interstellar"
          maxLength={TITLU_MAX}
          aria-invalid={Boolean(eroare)}
          data-testid="form-title"
        />
      </label>

      <label>
        Tip
        <select
          value={tip}
          onChange={(e) => setTip(e.target.value)}
          data-testid="form-tip"
        >
          {TIPURI.map((t) => (
            <option key={t.value} value={t.value}>
              {t.label}
            </option>
          ))}
        </select>
      </label>

      <label>
        An
        <input
          type="text"
          inputMode="numeric"
          value={an}
          onChange={(e) => setAn(e.target.value)}
          placeholder="Ex: 2014"
          maxLength={4}
          data-testid="form-an"
        />
      </label>

      <label>
        Gen
        {/* valorile din select sunt text: "" devine null, restul numar */}
        <select
          value={genId ?? ""}
          onChange={(e) =>
            setGenId(e.target.value === "" ? null : Number(e.target.value))
          }
          data-testid="form-gen_id"
        >
          <option value="">Fără gen</option>
          {genuri.map((g) => (
            <option key={g.id} value={g.id}>
              {g.nume}
            </option>
          ))}
        </select>
      </label>

      <label className={styles.lat}>
        Poză (adresă URL, opțional)
        <input
          type="text"
          value={poza}
          onChange={(e) => setPoza(e.target.value)}
          placeholder="https://..."
          data-testid="form-poza"
        />
      </label>

      <label className={styles.lat}>
        Descriere (opțional)
        <textarea
          value={descriere}
          onChange={(e) => setDescriere(e.target.value)}
          rows={2}
          data-testid="form-descriere"
        />
      </label>

      {arataStatus && (
        <label className={styles.checkbox}>
          <input
            type="checkbox"
            checked={vazut}
            onChange={(e) => setVazut(e.target.checked)}
            data-testid="form-vazut"
          />
          Vizionat
        </label>
      )}

      <button
        type="submit"
        className="btn"
        disabled={trimite}
        data-testid="form-submit"
      >
        {trimite ? "Se salvează..." : submitLabel}
      </button>

      {eroare && (
        <p className={`error ${styles.formError}`} data-testid="form-error">
          {eroare}
        </p>
      )}
    </form>
  );
}
