import { useRef, useState } from "react";
import type { Store } from "../store";

export default function SettingsView({ store }: { store: Store }) {
  const [s, setS] = useState(store.settings);
  const [saved, setSaved] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  function save(e: React.FormEvent) {
    e.preventDefault();
    store.setSettings({ ...s, apiKey: s.apiKey.trim(), city: s.city.trim(), name: s.name.trim() });
    setSaved(true);
    setTimeout(() => setSaved(false), 1500);
  }

  function download() {
    const blob = new Blob([store.exportData()], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `sillage-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function upload(file: File) {
    try {
      store.importData(await file.text());
      setMsg("Backup restored.");
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Import failed");
    }
  }

  return (
    <div className="stack">
      <header className="page-head">
        <p className="eyebrow">Settings</p>
        <h1>Make it yours</h1>
      </header>

      <form className="card stack-sm" onSubmit={save}>
        <label className="field">
          <span>Your name</span>
          <input value={s.name} onChange={(e) => setS({ ...s, name: e.target.value })} placeholder="Optional" />
        </label>
        <label className="field">
          <span>City for weather</span>
          <input value={s.city} onChange={(e) => setS({ ...s, city: e.target.value })} placeholder="Leave blank to use your location" />
        </label>
        <label className="field">
          <span>Anthropic API key (for Ember)</span>
          <input type="password" autoComplete="off" value={s.apiKey} onChange={(e) => setS({ ...s, apiKey: e.target.value })} placeholder="sk-ant-…" />
          <small className="muted">Stored only in this browser and sent only to Anthropic. Get one at console.anthropic.com.</small>
        </label>
        <button className="btn">{saved ? "Saved ✓" : "Save"}</button>
      </form>

      <section className="card stack-sm">
        <h3 className="section-title">Your data</h3>
        <p className="muted small">Everything lives on this device. Back it up to move between phone and laptop.</p>
        <div className="hero-actions">
          <button className="btn outline" onClick={download}>Export backup</button>
          <button className="btn outline" onClick={() => fileRef.current?.click()}>Import backup</button>
          <input ref={fileRef} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </div>
        {msg && <p className="small">{msg}</p>}
      </section>
    </div>
  );
}
