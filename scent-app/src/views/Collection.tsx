import { useMemo, useState } from "react";
import {
  FAMILIES, OCCASIONS, SEASONS, uid,
  type Family, type Fragrance, type Occasion, type Season, type Store,
} from "../store";

const blank = (): Fragrance => ({
  id: uid(),
  name: "",
  brand: "",
  families: [],
  notes: "",
  seasons: [],
  occasions: [],
  rating: 0,
  wishlist: false,
  addedAt: Date.now(),
});

function toggle<T>(list: T[], v: T) {
  return list.includes(v) ? list.filter((x) => x !== v) : [...list, v];
}

function Editor({ initial, onSave, onCancel, onDelete }: {
  initial: Fragrance;
  onSave: (f: Fragrance) => void;
  onCancel: () => void;
  onDelete?: () => void;
}) {
  const [f, setF] = useState(initial);
  const set = <K extends keyof Fragrance>(k: K, v: Fragrance[K]) => setF((x) => ({ ...x, [k]: v }));
  const valid = f.name.trim() && f.brand.trim();

  return (
    <div className="sheet-backdrop" onClick={onCancel}>
      <form
        className="sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave({ ...f, name: f.name.trim(), brand: f.brand.trim() });
        }}
      >
        <div className="sheet-head">
          <h2>{onDelete ? "Edit fragrance" : "New fragrance"}</h2>
          <button type="button" className="link" onClick={onCancel}>Close</button>
        </div>

        <label className="field">
          <span>Name</span>
          <input autoFocus value={f.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Terre d'Hermès" />
        </label>
        <label className="field">
          <span>Brand / house</span>
          <input value={f.brand} onChange={(e) => set("brand", e.target.value)} placeholder="e.g. Hermès" />
        </label>
        <label className="field">
          <span>Key notes</span>
          <input value={f.notes} onChange={(e) => set("notes", e.target.value)} placeholder="orange, vetiver, flint" />
        </label>

        <div className="field">
          <span>Scent family</span>
          <div className="chips">
            {FAMILIES.map((x) => (
              <button type="button" key={x} className={`chip ${f.families.includes(x) ? "on" : ""}`}
                onClick={() => set("families", toggle<Family>(f.families, x))}>{x}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>Best seasons</span>
          <div className="chips">
            {SEASONS.map((x) => (
              <button type="button" key={x} className={`chip ${f.seasons.includes(x) ? "on" : ""}`}
                onClick={() => set("seasons", toggle<Season>(f.seasons, x))}>{x}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>Occasions</span>
          <div className="chips">
            {OCCASIONS.map((x) => (
              <button type="button" key={x} className={`chip ${f.occasions.includes(x) ? "on" : ""}`}
                onClick={() => set("occasions", toggle<Occasion>(f.occasions, x))}>{x}</button>
            ))}
          </div>
        </div>
        <div className="field">
          <span>Your rating</span>
          <div className="stars">
            {[1, 2, 3, 4, 5].map((n) => (
              <button type="button" key={n} className={n <= f.rating ? "on" : ""}
                onClick={() => set("rating", f.rating === n ? 0 : n)} aria-label={`${n} stars`}>★</button>
            ))}
          </div>
        </div>
        <label className="toggle">
          <input type="checkbox" checked={f.wishlist} onChange={(e) => set("wishlist", e.target.checked)} />
          <span>On my wishlist (don't own it yet)</span>
        </label>

        <div className="sheet-actions">
          {onDelete && (
            <button type="button" className="btn danger-outline" onClick={() => confirm(`Delete ${f.name}?`) && onDelete()}>
              Delete
            </button>
          )}
          <button className="btn" disabled={!valid}>Save</button>
        </div>
      </form>
    </div>
  );
}

export default function Collection({ store }: { store: Store }) {
  const [editing, setEditing] = useState<Fragrance | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"owned" | "wishlist">("owned");

  const wearCounts = useMemo(() => {
    const m = new Map<string, number>();
    for (const w of store.wears) m.set(w.fragranceId, (m.get(w.fragranceId) ?? 0) + 1);
    return m;
  }, [store.wears]);

  const list = store.fragrances
    .filter((f) => (view === "wishlist") === f.wishlist)
    .filter((f) => {
      const s = q.toLowerCase();
      return !s || [f.name, f.brand, f.notes, ...f.families].some((x) => x.toLowerCase().includes(s));
    });

  const owned = store.fragrances.filter((f) => !f.wishlist).length;
  const wished = store.fragrances.length - owned;

  return (
    <div className="stack">
      <header className="page-head row">
        <div>
          <p className="eyebrow">Your shelf</p>
          <h1>{owned} {owned === 1 ? "bottle" : "bottles"}</h1>
        </div>
        <button className="btn round" onClick={() => { setEditing({ ...blank(), wishlist: view === "wishlist" }); setIsNew(true); }} aria-label="Add fragrance">+</button>
      </header>

      <div className="segmented">
        <button className={view === "owned" ? "on" : ""} onClick={() => setView("owned")}>Owned · {owned}</button>
        <button className={view === "wishlist" ? "on" : ""} onClick={() => setView("wishlist")}>Wishlist · {wished}</button>
      </div>

      <input className="search" placeholder="Search name, brand, note…" value={q} onChange={(e) => setQ(e.target.value)} />

      {list.length === 0 ? (
        <p className="muted center pad">{q ? "No matches." : view === "owned" ? "Tap + to add a bottle you own." : "Nothing on your wishlist yet."}</p>
      ) : (
        <div className="grid">
          {list.map((f) => (
            <button key={f.id} className="bottle" onClick={() => { setEditing(f); setIsNew(false); }}>
              <span className="bottle-mark" data-family={f.families[0] ?? "none"}>{f.name.slice(0, 1).toUpperCase()}</span>
              <strong>{f.name}</strong>
              <span className="muted small">{f.brand}</span>
              <span className="bottle-meta">
                {f.rating > 0 && <span className="rating">{"★".repeat(f.rating)}</span>}
                {!f.wishlist && <span className="muted small">{wearCounts.get(f.id) ?? 0} {(wearCounts.get(f.id) ?? 0) === 1 ? "wear" : "wears"}</span>}
              </span>
            </button>
          ))}
        </div>
      )}

      {editing && (
        <Editor
          key={editing.id}
          initial={editing}
          onCancel={() => setEditing(null)}
          onSave={(f) => { store.upsertFragrance(f); setEditing(null); }}
          onDelete={isNew ? undefined : () => { store.removeFragrance(editing.id); setEditing(null); }}
        />
      )}
    </div>
  );
}
