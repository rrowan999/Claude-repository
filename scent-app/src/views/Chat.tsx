import { useEffect, useRef, useState } from "react";
import type { ChatMsg, Store } from "../store";
import type { Weather } from "../weather";
import { friendlyError, streamChat } from "../ai";

const STARTERS = [
  "What should I wear today?",
  "Suggest a layering combo from my shelf",
  "What's missing from my collection?",
  "Something like my favourite, but cheaper",
];

/** Tiny, safe markdown: **bold**, bullets, line breaks. */
function render(text: string) {
  return text.split("\n").map((line, i) => {
    const bullet = /^\s*[-*•]\s+/.test(line);
    const body = line.replace(/^\s*[-*•]\s+/, "");
    const parts = body.split(/(\*\*[^*]+\*\*)/g).map((p, j) =>
      p.startsWith("**") && p.endsWith("**") ? <strong key={j}>{p.slice(2, -2)}</strong> : p,
    );
    return bullet ? <li key={i}>{parts}</li> : <p key={i}>{parts}</p>;
  });
}

export default function Chat({ store, weather, goTo }: { store: Store; weather: Weather | null; goTo: (t: "settings") => void }) {
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState("");
  const [err, setErr] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [store.chat, draft]);
  useEffect(() => () => abortRef.current?.abort(), []);

  async function send(text: string) {
    const t = text.trim();
    if (!t || busy) return;
    const history: ChatMsg[] = [...store.chat, { role: "user", content: t }];
    store.setChat(history);
    setInput("");
    setErr("");
    setBusy(true);
    setDraft("");
    const ac = new AbortController();
    abortRef.current = ac;
    let acc = "";
    try {
      await streamChat({
        apiKey: store.settings.apiKey,
        history,
        fragrances: store.fragrances,
        wears: store.wears,
        weather,
        signal: ac.signal,
        onText: (d) => { acc += d; setDraft(acc); },
      });
      store.setChat([...history, { role: "assistant", content: acc }]);
    } catch (e) {
      if (!ac.signal.aborted) {
        setErr(friendlyError(e));
        store.setChat(history.slice(0, -1)); // let them retry
        setInput(t);
      }
    } finally {
      setBusy(false);
      setDraft("");
    }
  }

  if (!store.settings.apiKey) {
    return (
      <div className="stack">
        <header className="page-head">
          <p className="eyebrow">Ember</p>
          <h1>Your fragrance expert</h1>
        </header>
        <section className="empty">
          <p>Ember needs an Anthropic API key to chat. It's stored only on this device.</p>
          <button className="btn" onClick={() => goTo("settings")}>Add API key</button>
        </section>
      </div>
    );
  }

  return (
    <div className="chat">
      <header className="page-head row">
        <div>
          <p className="eyebrow">Ember</p>
          <h1>Ask anything</h1>
        </div>
        {store.chat.length > 0 && (
          <button className="link" onClick={() => store.setChat([])} disabled={busy}>Clear</button>
        )}
      </header>

      <div className="messages">
        {store.chat.length === 0 && !busy && (
          <div className="starters">
            <p className="muted">Ember knows your shelf, your recent wears and today's weather.</p>
            {STARTERS.map((s) => (
              <button key={s} className="starter" onClick={() => send(s)}>{s}</button>
            ))}
          </div>
        )}
        {store.chat.map((m, i) => (
          <div key={i} className={`bubble ${m.role}`}>{m.role === "assistant" ? render(m.content) : m.content}</div>
        ))}
        {busy && <div className="bubble assistant">{draft ? render(draft) : <span className="typing"><i /><i /><i /></span>}</div>}
        {err && <p className="error">{err}</p>}
        <div ref={endRef} />
      </div>

      <form className="composer" onSubmit={(e) => { e.preventDefault(); send(input); }}>
        <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask Ember…" disabled={busy} />
        {busy ? (
          <button type="button" className="btn round" onClick={() => abortRef.current?.abort()} aria-label="Stop">■</button>
        ) : (
          <button className="btn round" disabled={!input.trim()} aria-label="Send">↑</button>
        )}
      </form>
    </div>
  );
}
