import { api, useApi } from "../api";
import { Radar, Rise } from "../components/ui";
import { RADAR } from "../lib";

export default function Alerts() {
  const farms = useApi<any[]>("/farms/"), farm = farms.data?.[0];
  const risks = useApi<any>(farm ? `/farms/${farm.id}/risks/` : null), list = useApi<any[]>("/alerts/");
  const lv: Record<string, number> = {}; (risks.data?.risks ?? []).forEach((r: any) => (lv[r.rule_id] = r.level));
  const items = RADAR.map(([id, label]) => ({ label, level: lv[id] ?? 0 }));
  const read = async (id: number) => { await api(`/alerts/${id}/read/`, { method: "POST" }); list.reload(); };
  const ago = (s: string) => { const h = Math.round((Date.now() - +new Date(s)) / 36e5); return h < 1 ? "à l'instant" : h < 24 ? `il y a ${h} h` : `il y a ${Math.round(h / 24)} j`; };
  return (<>
    <h1 className="h1">Alertes & radar</h1>
    <Rise className="glass pad"><b>Radar des risques météo</b>
      {farm ? <Radar items={items} /> : <p className="mini">Créez une exploitation pour activer le radar.</p>}
      <p className="note">Plus la pointe est loin du centre, plus le risque est fort. Le virus TYLCV et la mosaïque ne sont pas estimables par la météo. {risks.data?.disclaimer}</p></Rise>
    <b className="sec">Vos alertes</b>
    {list.data?.length === 0 && <Rise className="glass pad calm"><span className="calm-i">🌿</span><b>Tout est calme</b><p className="mini">Aucune alerte pour l'instant. SerrIA surveille la météo pour vous.</p></Rise>}
    {list.data?.map((a, i) => <Rise key={a.id} i={i} className={"glass alert l" + a.level + (a.is_read ? " done" : "")}>
      <div className="a-bar" /><div className="a-body"><small>{a.level === 2 ? "🔴 Élevé" : "🟠 Modéré"} · {ago(a.created_at)}</small><p>{a.message}</p></div>
      {!a.is_read && <button className="seen" onClick={() => read(a.id)} aria-label="Marquer comme lue">✓</button>}</Rise>)}</>);
}
