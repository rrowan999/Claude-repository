import { useMemo } from "react";
import { streak, todayISO, type Store } from "../store";

export default function Journal({ store }: { store: Store }) {
  const byId = useMemo(() => new Map(store.fragrances.map((f) => [f.id, f])), [store.fragrances]);

  const stats = useMemo(() => {
    const counts = new Map<string, number>();
    const fam = new Map<string, number>();
    for (const w of store.wears) {
      counts.set(w.fragranceId, (counts.get(w.fragranceId) ?? 0) + 1);
      for (const x of byId.get(w.fragranceId)?.families ?? []) fam.set(x, (fam.get(x) ?? 0) + 1);
    }
    const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const families = [...fam.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);
    const famTotal = families.reduce((s, [, n]) => s + n, 0);
    const worn = new Set(store.wears.map((w) => w.fragranceId));
    const neglected = store.fragrances.filter((f) => !f.wishlist && !worn.has(f.id));
    return { top, families, famTotal, neglected };
  }, [store.wears, store.fragrances, byId]);

  // last 35 days heat strip
  const days = useMemo(() => {
    const set = new Map<string, number>();
    for (const w of store.wears) set.set(w.date, (set.get(w.date) ?? 0) + 1);
    const out: { date: string; n: number }[] = [];
    const d = new Date();
    d.setDate(d.getDate() - 34);
    for (let i = 0; i < 35; i++) {
      const iso = todayISO(d);
      out.push({ date: iso, n: set.get(iso) ?? 0 });
      d.setDate(d.getDate() + 1);
    }
    return out;
  }, [store.wears]);

  const grouped = useMemo(() => {
    const m = new Map<string, typeof store.wears>();
    for (const w of [...store.wears].sort((a, b) => b.date.localeCompare(a.date))) {
      if (!m.has(w.date)) m.set(w.date, []);
      m.get(w.date)!.push(w);
    }
    return [...m.entries()].slice(0, 30);
  }, [store.wears]);

  const s = streak(store.wears);
  const maxTop = stats.top[0]?.[1] ?? 1;

  return (
    <div className="stack">
      <header className="page-head">
        <p className="eyebrow">Journal</p>
        <h1>{store.wears.length} wears logged</h1>
      </header>

      <section className="row-cards">
        <div className="mini-card accent">
          <span className="mini-label">Streak</span>
          <span className="mini-value">{s}</span>
          <span className="mini-sub">days</span>
        </div>
        <div className="mini-card">
          <span className="mini-label">Rotation</span>
          <span className="mini-value">{new Set(store.wears.map((w) => w.fragranceId)).size}</span>
          <span className="mini-sub">scents worn</span>
        </div>
        <div className="mini-card">
          <span className="mini-label">Untouched</span>
          <span className="mini-value">{stats.neglected.length}</span>
          <span className="mini-sub">bottles</span>
        </div>
      </section>

      <section className="card">
        <h3 className="section-title">Last 5 weeks</h3>
        <div className="heat">
          {days.map((d) => (
            <span key={d.date} title={`${d.date}: ${d.n}`} className={`cell l${Math.min(d.n, 3)} ${d.date === todayISO() ? "today" : ""}`} />
          ))}
        </div>
      </section>

      {stats.top.length > 0 && (
        <section className="card">
          <h3 className="section-title">Most worn</h3>
          {stats.top.map(([id, n]) => (
            <div className="bar-row" key={id}>
              <span className="bar-label">{byId.get(id)?.name ?? "Removed"}</span>
              <span className="bar"><span style={{ width: `${(n / maxTop) * 100}%` }} /></span>
              <span className="bar-n">{n}</span>
            </div>
          ))}
        </section>
      )}

      {stats.families.length > 0 && (
        <section className="card">
          <h3 className="section-title">Your scent profile</h3>
          <div className="chips">
            {stats.families.map(([f, n]) => (
              <span key={f} className="chip on static">{f} · {Math.round((n / stats.famTotal) * 100)}%</span>
            ))}
          </div>
        </section>
      )}

      <section>
        <h3 className="section-title">History</h3>
        {grouped.length === 0 ? (
          <p className="muted">Nothing logged yet. Tap “Wearing it” on the Today tab.</p>
        ) : (
          <div className="list">
            {grouped.map(([date, ws]) => (
              <div className="list-item" key={date}>
                <div>
                  <div className="muted small">
                    {new Date(date + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" })}
                  </div>
                  {ws.map((w) => (
                    <div key={w.id}>
                      <strong>{byId.get(w.fragranceId)?.name ?? "Removed"}</strong>
                      <span className="muted small">
                        {w.occasion ? ` · ${w.occasion}` : ""}{w.weather ? ` · ${w.weather}` : ""}
                      </span>
                    </div>
                  ))}
                </div>
                <button className="link" onClick={() => ws.forEach((w) => store.removeWear(w.id))}>Remove</button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
