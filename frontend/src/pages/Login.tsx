import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API, api, login } from "../api";
export default function Login() {
  const [u, setU] = useState(""), [p, setP] = useState(""), [reg, setReg] = useState(false), [err, setErr] = useState(""), [busy, setBusy] = useState(false), nav = useNavigate();
  const go = async () => { setBusy(true); setErr(""); try {
    if (reg) await api("/auth/register/", { method: "POST", body: JSON.stringify({ username: u, password: p }) });
    await login(u, p); nav("/"); } catch (e: any) { setErr(e instanceof TypeError ? `Serveur injoignable (${API}). Vérifiez le Wi-Fi, l'adresse IP et que le backend tourne.` : e.status === 401 ? "Identifiant ou mot de passe incorrect." : "Compte non créé : identifiant déjà pris ou mot de passe trop simple (8 caractères minimum)."); } setBusy(false); };
  return (<div className="page login">
    <svg viewBox="0 0 200 170" className="grow"><path className="stem" d="M100 165 C96 130 106 100 100 55" stroke="#2c7d3f" strokeWidth="6" fill="none" strokeLinecap="round" />
      {[[100, 130, -25], [100, 118, 205], [100, 96, -40], [100, 84, 220], [100, 66, -60]].map(([x, y, a], i) =>
        <g key={i} transform={`translate(${x} ${y}) rotate(${a})`}><path className="pop" style={{ animationDelay: `${.6 + i * .25}s` }} d="M0 0C14-17 38-14 48 0C38 14 14 17 0 0Z" fill="#3f9b4d" /></g>)}
      <circle className="pop" style={{ animationDelay: "2s" }} cx="82" cy="140" r="11" fill="#ff4b3e" /><circle className="pop" style={{ animationDelay: "2.2s" }} cx="120" cy="108" r="9" fill="#ff4b3e" /></svg>
    <h1 className="logo">Serr<span>IA</span></h1><p className="tag-line">Votre champ de tomates, vu par l'intelligence artificielle.</p>
    <div className="glass form">
      <input placeholder="Identifiant" value={u} onChange={e => setU(e.target.value)} autoCapitalize="none" />
      <input type="password" placeholder="Mot de passe" value={p} onChange={e => setP(e.target.value)} onKeyDown={e => e.key === "Enter" && go()} />
      <button className="btn" onClick={go} disabled={busy || !u || !p}>{busy ? "…" : reg ? "Créer mon compte" : "Entrer dans mon champ"}</button>
      <button className="link" onClick={() => setReg(!reg)}>{reg ? "J'ai déjà un compte" : "Nouveau ? Créer un compte"}</button>
      {err && <p className="err">{err}</p>}</div></div>);
}
