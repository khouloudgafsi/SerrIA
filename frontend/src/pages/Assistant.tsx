import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { canListen, listen, speak } from "../lib";

const CHIPS = ["Dois-je arroser ?", "Quels sont mes risques ?", "Symptômes du mildiou", "Comment prévenir l'alternariose ?"];
export default function Assistant() {
  const [q, setQ] = useState(""), [log, setLog] = useState<{ me: boolean; text: string }[]>([{ me: false, text: "Bonjour ! Posez-moi une question sur vos tomates, l'arrosage ou la météo. Vous pouvez aussi parler 🎙️" }]);
  const [busy, setBusy] = useState(false), [voice, setVoice] = useState(false), end = useRef<HTMLDivElement>(null);
  useEffect(() => { end.current?.scrollIntoView({ behavior: "smooth" }); }, [log, busy]);
  const send = async (m = q) => { if (!m.trim() || busy) return; setQ(""); setLog(l => [...l, { me: true, text: m }]); setBusy(true);
    try { const r = await api("/assistant/", { method: "POST", body: JSON.stringify({ message: m }) }); setLog(l => [...l, { me: false, text: r.answer }]); if (voice) speak(r.answer); }
    catch { setLog(l => [...l, { me: false, text: "Connexion impossible pour le moment." }]); } setBusy(false); };
  return (<>
    <div className="row"><h1 className="h1">Assistant</h1><button className={"chip dark" + (voice ? " on" : "")} onClick={() => setVoice(!voice)}>{voice ? "🔊 Voix activée" : "🔈 Lire à voix haute"}</button></div>
    <div className="chat">{log.map((x, i) => <div key={i} className={"bub " + (x.me ? "me" : "bot")}>{x.text}</div>)}{busy && <div className="bub bot typing"><i /><i /><i /></div>}<div ref={end} /></div>
    <div className="chips">{CHIPS.map(c => <button key={c} onClick={() => send(c)}>{c}</button>)}</div>
    <div className="composer"><input placeholder="Votre question…" value={q} onChange={e => setQ(e.target.value)} onKeyDown={e => e.key === "Enter" && send()} />
      {canListen && <button className="mic" onClick={() => listen(t => send(t))} aria-label="Parler">🎙️</button>}<button className="send" onClick={() => send()}>➤</button></div>
    <p className="note c">Réponses issues d'une base de connaissances et de vos données · informations générales</p></>);
}
