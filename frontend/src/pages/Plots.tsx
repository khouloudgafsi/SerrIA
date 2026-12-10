import { useState } from "react";
import { api, useApi } from "../api";
import { Rise } from "../components/ui";

export default function Plots() {
  const farms = useApi<any[]>("/farms/"), plots = useApi<any[]>("/plots/");
  const [name, setName] = useState(""), [pos, setPos] = useState<[number, number] | null>(null), [msg, setMsg] = useState("");
  const [pf, setPf] = useState(""), [pn, setPn] = useState(""), [pd, setPd] = useState("");
  const gps = () => navigator.geolocation.getCurrentPosition(p => setPos([p.coords.latitude, p.coords.longitude]), () => setMsg("Position refusée : autorisez la localisation."));
  const addFarm = async () => { if (!name || !pos) return; await api("/farms/", { method: "POST", body: JSON.stringify({ name, latitude: pos[0], longitude: pos[1] }) }); setName(""); farms.reload(); };
  const addPlot = async () => { const f = pf || farms.data?.[0]?.id; if (!f || !pn) return;
    await api("/plots/", { method: "POST", body: JSON.stringify({ farm: Number(f), name: pn, kind: "serre", planting_date: pd || null }) }); setPn(""); setPd(""); plots.reload(); };
  return (<>
    <h1 className="h1">Mes exploitations</h1>
    {farms.data?.map((f, i) => <Rise key={f.id} i={i} className="glass pad"><b>🌿 {f.name}</b><small className="note"> {f.latitude.toFixed(3)}, {f.longitude.toFixed(3)}</small>
      {plots.data?.filter(p => p.farm === f.id).map(p => <p key={p.id} className="mini">{p.kind === "serre" ? "🏠" : "🌱"} {p.name}{p.planting_date ? ` · planté le ${p.planting_date}` : " · date de plantation non renseignée"}</p>)}</Rise>)}
    <Rise i={2} className="glass pad"><b>Nouvelle exploitation</b><input placeholder="Nom (ex. Ferme du Nord)" value={name} onChange={e => setName(e.target.value)} />
      <button className="btn ghost" onClick={gps}>📍 Utiliser ma position</button>{pos && <p className="mini">✔ {pos[0].toFixed(3)}, {pos[1].toFixed(3)}</p>}{msg && <p className="err">{msg}</p>}
      <button className="btn" disabled={!name || !pos} onClick={addFarm}>Ajouter l'exploitation</button></Rise>
    {farms.data && farms.data.length > 0 && <Rise i={3} className="glass pad"><b>Nouvelle serre</b>
      <select value={pf} onChange={e => setPf(e.target.value)}>{farms.data.map(f => <option key={f.id} value={f.id}>{f.name}</option>)}</select>
      <input placeholder="Nom de la serre" value={pn} onChange={e => setPn(e.target.value)} />
      <label className="note">Date de plantation (pour calculer les besoins en eau)</label><input type="date" value={pd} onChange={e => setPd(e.target.value)} />
      <button className="btn" disabled={!pn} onClick={addPlot}>Ajouter la serre</button></Rise>}</>);
}