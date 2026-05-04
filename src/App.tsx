import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";
import { load } from "@tauri-apps/plugin-store";
import "./App.css";

type SnippetType = "code" | "cred" | "text" | "num";

interface Snippet {
  id: number;
  name: string;
  preview: string;
  value: string;
  type: SnippetType;
}

const DEFAULT_SNIPPETS: Snippet[] = [
  { id: 1, name: "Push Vercel", preview: "git push --prod origin main", value: "git push --prod origin main", type: "code" },
  { id: 2, name: "Start dev server", preview: "npm run dev", value: "npm run dev", type: "code" },
  { id: 3, name: "Docker compose up", preview: "docker compose up -d", value: "docker compose up -d", type: "code" },
  { id: 4, name: "Query utenti attivi", preview: "SELECT * FROM users WHERE active = true", value: "SELECT * FROM users WHERE active = true", type: "code" },
  { id: 5, name: "API Key Anthropic", preview: "sk-ant-api•••••••", value: "sk-ant-api03-...", type: "cred" },
  { id: 6, name: "Token GitHub", preview: "ghp_•••••••••••••", value: "ghp_xxxxxxxxxxxx", type: "cred" },
  { id: 7, name: "Email firma", preview: "Cordiali saluti, Marco...", value: "Cordiali saluti,\nMarco Rossi", type: "text" },
  { id: 8, name: "Risposta OOO", preview: "Sono fuori ufficio fino al...", value: "Sono fuori ufficio fino al ...", type: "text" },
  { id: 9, name: "Numero ufficio", preview: "+39 333 123 4567", value: "+39 333 123 4567", type: "num" },
  { id: 10, name: "P.IVA Azienda", preview: "IT 04521630821", value: "IT 04521630821", type: "num" },
];

const TYPE_LABEL: Record<SnippetType, string> = {
  code: "Codice", cred: "Credenziale", text: "Testo", num: "Numero",
};

const CAT_COLORS: Record<string, string> = {
  all: "#888", code: "#378ADD", cred: "#7F77DD", text: "#639922", num: "#BA7517",
};

type View = "list" | "add";

export default function App() {
  const [snippets, setSnippets] = useState<Snippet[]>(DEFAULT_SNIPPETS);
  const [search, setSearch] = useState("");
  const [cat, setCat] = useState<"all" | SnippetType>("all");
  const [toast, setToast] = useState("");
  const [view, setView] = useState<View>("list");

  const [formName, setFormName] = useState("");
  const [formValue, setFormValue] = useState("");
  const [formType, setFormType] = useState<SnippetType>("code");

  useEffect(() => {
    async function loadSnippets() {
      try {
        const store = await load("snippets.json");
        const saved = await store.get<Snippet[]>("snippets");
        if (saved && saved.length > 0) setSnippets(saved);
      } catch (e) {
        console.error("Errore caricamento:", e);
      }
    }
    loadSnippets();
  }, []);

  async function saveSnippets(updated: Snippet[]) {
    try {
      const store = await load("snippets.json");
      await store.set("snippets", updated);
      await store.save();
    } catch (e) {
      console.error("Errore salvataggio:", e);
    }
  }

  const filtered = snippets.filter(s => {
    const catOk = cat === "all" || s.type === cat;
    const q = search.toLowerCase();
    return catOk && (!q || s.name.toLowerCase().includes(q) || s.preview.toLowerCase().includes(q));
  });

  const counts: Record<string, number> = {
    all: snippets.length,
    code: snippets.filter(s => s.type === "code").length,
    cred: snippets.filter(s => s.type === "cred").length,
    text: snippets.filter(s => s.type === "text").length,
    num: snippets.filter(s => s.type === "num").length,
  };

  function copySnippet(value: string, name: string) {
    navigator.clipboard.writeText(value);
    setToast(`Copiato: ${name}`);
    setTimeout(() => setToast(""), 1800);
  }

  async function addSnippet() {
    if (!formName.trim() || !formValue.trim()) {
      setToast("Compila nome e contenuto!");
      setTimeout(() => setToast(""), 1800);
      return;
    }
    const newSnippet: Snippet = {
      id: Date.now(),
      name: formName.trim(),
      preview: formValue.trim().substring(0, 40),
      value: formValue.trim(),
      type: formType,
    };
    const updated = [...snippets, newSnippet];
    setSnippets(updated);
    await saveSnippets(updated);
    setFormName("");
    setFormValue("");
    setFormType("code");
    setView("list");
    setToast(`Snippet "${newSnippet.name}" aggiunto!`);
    setTimeout(() => setToast(""), 1800);
  }

  return (
    <div className="app">
      <div className="search-bar" data-tauri-drag-region>
        <span className="search-icon" data-tauri-drag-region>⌕</span>
        {view === "list" ? (
          <input
            className="search-input"
            placeholder="Cerca snippet..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            autoFocus
          />
        ) : (
          <span className="search-title">Nuovo snippet</span>
        )}
        <div className="search-actions" data-tauri-drag-region style={{ marginLeft: "auto" }}>
          {view === "add" && (
            <button className="icon-btn" onClick={() => setView("list")}>
              <svg viewBox="0 0 16 16" fill="none"><path d="M10 12L6 8l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/></svg>
            </button>
          )}
          <button className="icon-btn" title="Ricerca vocale">
            <svg viewBox="0 0 16 16" fill="none"><rect x="5.5" y="1" width="5" height="8" rx="2.5" stroke="currentColor" strokeWidth="1.4"/><path d="M3 7.5a5 5 0 0010 0M8 12.5v2M6 14.5h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/></svg>
          </button>
          <button className="icon-btn" title="Chiudi" onClick={() => invoke('close_window')}>
            <svg viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
          </button>
        </div>
      </div>

      {view === "list" ? (
        <>
          <div className="body">
            <div className="sidebar">
              {(["all", "code", "cred", "text", "num"] as const).map(c => (
                <div
                  key={c}
                  className={`cat-item ${cat === c ? "active" : ""}`}
                  onClick={() => setCat(c)}
                >
                  <div className="cat-dot" style={{ background: CAT_COLORS[c] }} />
                  <span>{c === "all" ? "Tutti" : TYPE_LABEL[c]}</span>
                  <span className="cat-count">{counts[c]}</span>
                </div>
              ))}
            </div>
            <div className="snippets-area">
              <div className="snippets-grid">
                {filtered.length === 0 ? (
                  <div className="empty-state">Nessuno snippet trovato</div>
                ) : (
                  filtered.map(s => (
                    <div key={s.id} className="snippet-card" onClick={() => copySnippet(s.value, s.name)}>
                      <div className="sc-top">
                        <span className={`sc-type ${s.type}`}>{TYPE_LABEL[s.type]}</span>
                        <span className="sc-copy">copia</span>
                      </div>
                      <div className="sc-name">{s.name}</div>
                      <div className="sc-preview">{s.preview}</div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
          <div className="footer">
            <button className="add-btn" onClick={() => setView("add")}>+ Nuovo snippet</button>
          </div>
        </>
      ) : (
        <div className="add-form">
          <div className="form-group">
            <label className="form-label">Nome</label>
            <input
              className="form-input"
              placeholder="Es. Push Vercel"
              value={formName}
              onChange={e => setFormName(e.target.value)}
              autoFocus
            />
          </div>
          <div className="form-group">
            <label className="form-label">Tipo</label>
            <div className="type-pills">
              {(["code", "cred", "text", "num"] as const).map(t => (
                <button
                  key={t}
                  className={`type-pill ${t} ${formType === t ? "active" : ""}`}
                  onClick={() => setFormType(t)}
                >
                  {TYPE_LABEL[t]}
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Contenuto</label>
            <textarea
              className="form-textarea"
              placeholder="Incolla qui il testo, comando o credenziale..."
              value={formValue}
              onChange={e => setFormValue(e.target.value)}
              rows={4}
            />
          </div>
          <div className="form-footer">
            <button className="cancel-btn" onClick={() => setView("list")}>Annulla</button>
            <button className="save-btn" onClick={addSnippet}>Salva snippet</button>
          </div>
        </div>
      )}

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}