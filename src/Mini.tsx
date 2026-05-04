import { useState, useEffect } from "react";
import { invoke } from "@tauri-apps/api/core";

import { listen } from "@tauri-apps/api/event";
import "./Mini.css";

type SnippetType = "code" | "cred" | "text" | "num";

interface Snippet {
  id: number;
  name: string;
  preview: string;
  value: string;
  type: SnippetType;
}



const TYPE_COLORS: Record<SnippetType, string> = {
  code: "#E6F1FB", cred: "#EEEDFE", text: "#EAF3DE", num: "#FAEEDA",
};

export default function Mini() {
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [toast, setToast] = useState("");

  

  useEffect(() => {
  const unlisten = listen<any>("reload-snippets", (event) => {
    console.log("Evento ricevuto:", JSON.stringify(event.payload));
    const payload = event.payload;
    if (Array.isArray(payload) && payload.length > 0) {
      setSnippets(payload.slice(-5).reverse());
    } else if (payload && Array.isArray(payload.value)) {
      setSnippets(payload.value.slice(-5).reverse());
    }
  });

  return () => {
    unlisten.then(f => f());
  };
}, []);

  function copySnippet(value: string) {
    navigator.clipboard.writeText(value);
    setToast("Copiato!");
    setTimeout(() => {
      setToast("");
      invoke("close_mini");
    }, 800);
  }

  return (
  <div className="mini-app">
    <div className="mini-header" data-tauri-drag-region>
      <span className="mini-title" data-tauri-drag-region>Recenti</span>
      <button className="mini-close" onClick={() => invoke("close_mini")}>
        <svg viewBox="0 0 16 16" fill="none"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>
      </button>
    </div>

    <div className="mini-list">
      {snippets.length === 0 ? (
        <div className="mini-empty">Nessuno snippet salvato</div>
      ) : (
        snippets.map(s => (
          <div key={s.id} className="mini-item" onClick={() => copySnippet(s.value)}>
            <div className="mini-icon" style={{ background: TYPE_COLORS[s.type] }}>
              {s.name.substring(0, 2).toUpperCase()}
            </div>
            <div className="mini-text">
              <div className="mini-name">{s.name}</div>
              <div className="mini-preview">{s.preview}</div>
            </div>
            <span className="mini-hint">copia</span>
          </div>
        ))
      )}
    </div>

    <div className="mini-footer">
      <button className="mini-expand" onClick={() => invoke("show_main")}>
        vedi tutti →
      </button>
    </div>

    {toast && <div className="mini-toast">{toast}</div>}
  </div>
);
}