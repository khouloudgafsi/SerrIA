import { Link } from "react-router-dom";
import { token, useApi } from "../api";
import Scene from "../components/Scene";
import { Rise, Ring } from "../components/ui";
import { NAMES, VERDICT, healthScore } from "../lib";

export default function Home() {
  const { data: d, loading, error } = useApi<any>("/dashboard/");
  if (loading && !d) return <div className="center"><div className="spinner" /></div>;
  if (error && !d) return <div className="glass pad">Connexion au serveur impossible. Vérifiez que le backend est lancé.</div>;
  if (!d?.farm) return (<div className="onboard"><Scene />
    <Rise i={1} className="glass pad"><h2>Bienvenue</h2><p>Créez votre première exploitation : SerrIA suivra la météo, les risques et l'arrosage de vos tomates.</p>
      <Link to="/plots" className="btn">Créer ma première parcelle</Link></Rise></div>);
  const w = d.weather_now ?? {}, ir = d.irrigation, score = healthScore(d), v = VERDICT[ir?.decision ?? "inconnu"];
  const hr = new Date().getHours(), hello = hr < 12 ? "Bonjour" : hr < 18 ? "Bon après-midi" : "Bonsoir";
  const color = score >= 70 ? "#2f8f4e" : score >= 45 ? "#ffb020" : "#c62828";
  const top = d.risks?.risks?.[0], last = d.last_diagnoses?.[0], max = Math.max(1, ...d.history.map((h: any) => h.n));
  return (<>
    <div className="scene-wrap">
      <Scene rain={w.precipitation} rh={w.relative_humidity_2m} wind={w.wind_speed_10m} thirsty={ir?.decision === "arroser"} health={score} />
      <div className="scene-top"><Link to="/plots" className="chip">{d.farm.name} ▾</Link>
        <button className="chip" onClick={() => { token.clear(); location.href = "/login"; }}>Quitter</button></div>
      <div className="scene-temp">{hello}<b>{w.temperature_2m != null ? Math.round(w.temperature_2m) + "°" : "—"}</b></div></div>
    <Rise i={1} className={"verdict " + v.cls}><Link to="/weather" className="verdict-in"><span className="v-ico">{v.icon}</span>
      <div><small>Verdict d'arrosage du jour</small><strong>{ir?.title ?? "Arrosage : données indisponibles"}</strong></div><span className="go">›</span></Link></Rise>
    <div className="tiles">
      <Rise i={2} className="glass tile"><Ring value={score / 100} color={color} size={86}><b>{score}</b></Ring><small>Santé de la culture<br />indice indicatif</small></Rise>
      <Rise i={3} className="glass tile"><div className="big">{d.risks?.risks?.length ?? 0}</div><small>{top ? <>risque{d.risks.risks.length > 1 ? "s" : ""} météo<br /><b>{top.label}</b> {top.level === 2 ? "élevé" : "modéré"}</> : "risque météo : tout est calme 🌿"}</small></Rise>
      <Rise i={4} className="glass tile"><div className="big">{last ? Math.round(last.confidence * 100) + "%" : "—"}</div><small>{last ? <>Dernier scan<br /><b>{NAMES[last.predicted_class] ?? last.predicted_class}</b></> : "Aucun scan pour l'instant"}</small></Rise>
      <Rise i={5} className="glass tile"><div className="big small-n">💧 {w.relative_humidity_2m ?? "—"}%</div><small>Humidité · vent {Math.round(w.wind_speed_10m ?? 0)} km/h<br />pluie {w.precipitation ?? 0} mm</small></Rise></div>
    {d.alerts.length > 0 && <Rise i={6} className="glass pad"><div className="row"><b>Alertes à lire</b><Link to="/alerts" className="more">Tout voir</Link></div>
      {d.alerts.slice(0, 2).map((a: any) => <p key={a.id} className={"mini l" + a.level}>{a.message}</p>)}</Rise>}
    {d.recommendations.length > 0 && <Rise i={7} className="glass pad"><b>À faire en priorité</b>{d.recommendations.map((r: any, i: number) => <p key={i} className="mini"><b>{r.title}.</b> {r.text}</p>)}</Rise>}
    <Rise i={8} className="glass pad"><b>Historique des diagnostics</b>{d.history.length === 0 && <p className="mini">Photographiez une feuille pour commencer.</p>}
      {d.history.map((h: any) => <div key={h.predicted_class} className="hbar"><span>{NAMES[h.predicted_class] ?? h.predicted_class}</span><i style={{ width: `${(h.n / max) * 100}%` }} /><em>{h.n}</em></div>)}</Rise>
    <p className="note c">Météo extérieure (modèle) · estimations indicatives · ne remplace pas un conseiller agricole</p></>);
}
