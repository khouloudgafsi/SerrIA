import { useState } from "react";
import { api, useApi } from "../api";
import { DropGauge, Rise } from "../components/ui";
import { VERDICT, dayIcon, dayName, todayISO } from "../lib";

export default function Weather() {
  const farms = useApi<any[]>("/farms/"), farm = farms.data?.[0];
  const w = useApi<any>(farm ? `/farms/${farm.id}/weather/` : null), ir = useApi<any>(farm ? `/farms/${farm.id}/irrigation/` : null);
  const [mm, setMm] = useState(""), [saved, setSaved] = useState(false);
  if (farms.loading || w.loading) return <div className="center"><div className="spinner" /></div>;
  if (!farm) return <div className="glass pad">Créez d'abord une exploitation (Accueil).</div>;
  if (!w.data) return <div className="glass pad">Météo indisponible pour le moment. Réessayez plus tard.</div>;
  const c = w.data.current ?? {}, I = ir.data, v = VERDICT[I?.decision ?? "inconnu"], today = todayISO();
  const rows = I?.rows ?? [], mx = Math.max(6, ...rows.map((r: any) => Math.max(r.etc, r.rain)));
  const log = async () => { await api("/observations/", { method: "POST", body: JSON.stringify({ plot: I.plot, date: today, note: "Arrosage", irrigation_mm: Number(mm || I.amount_mm || 0) }) });
    setSaved(true); setMm(""); ir.reload(); };
  return (<>
    <Rise className="hero-w"><div className="hw-ico">{c.precipitation > 0.2 ? "🌧️" : c.relative_humidity_2m >= 85 ? "☁️" : "☀️"}</div>
      <div><b className="hw-t">{Math.round(c.temperature_2m ?? 0)}°C</b><small>Humidité {c.relative_humidity_2m}% · vent {Math.round(c.wind_speed_10m ?? 0)} km/h · pluie {c.precipitation} mm</small></div></Rise>
    <Rise i={1} className={"glass irr " + v.cls + "-soft"}><div className="irr-g">{I && I.decision !== "inconnu" ? <DropGauge mm={I.deficit_mm} alert={I.decision === "arroser"} /> : <div className="v-ico big-i">{v.icon}</div>}</div>
      <div className="irr-t"><small>Faut-il arroser ?</small><h2>{v.icon} {I?.title ?? "…"}</h2>
        {I?.reasons?.map((r: string, i: number) => <p key={i} className="mini">{r}</p>)}{I?.timing && <p className="mini tip">💡 {I.timing}</p>}</div></Rise>
    {rows.length > 0 && <Rise i={2} className="glass pad"><b>Bilan d'eau · eau perdue vs pluie</b>
      <div className="bars">{rows.map((r: any) => <div key={r.date} className={"col" + (r.today ? " today" : r.past ? " past" : "")}>
        <div className="pair"><i className="b-etc" style={{ height: `${(r.etc / mx) * 70}px` }} /><i className="b-rain" style={{ height: `${(r.rain / mx) * 70}px` }} /></div>
        <small>{dayName(r.date, today)}</small><em>{r.etc}/{r.rain}</em></div>)}</div>
      <p className="note"><i className="dot o" /> plantes (mm perdus) <i className="dot b" /> pluie (mm)</p></Rise>}
    {I?.plot && I.decision !== "inconnu" && <Rise i={3} className="glass pad"><b>J'ai arrosé 💦</b>
      <div className="row"><input type="number" inputMode="decimal" placeholder={`mm (${I.amount_mm || 10})`} value={mm} onChange={e => setMm(e.target.value)} /><button className="btn sm" onClick={log}>Noter</button></div>
      {saved && <p className="mini">✔ Noté : le conseil en tient compte. 1 mm = 1 litre par m².</p>}</Rise>}
    <Rise i={4}><b className="sec">Les 6 jours</b><div className="forecast">{w.data.daily.map((d: any) => <div key={d.date} className={"day glass" + (d.date === today ? " today" : "")}>
      <small>{dayName(d.date, today)}</small><span className="di">{dayIcon(d)}</span><b>{Math.round(d.tmax)}°</b><small>{Math.round(d.tmin)}°</small>
      <em>🌧 {d.rain} mm</em>{d.pop != null && <em>{d.pop}%</em>}</div>)}</div></Rise>
    {I?.assumptions && <p className="note">{I.assumptions.join(" ")} {I.disclaimer}</p>}
    <p className="note">{w.data.source}</p></>);
}
