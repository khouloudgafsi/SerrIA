import { ChangeEvent, ReactNode, useEffect, useRef, useState } from "react";
import { api, useApi } from "../api";
import { Ring, Rise } from "../components/ui";
import { NAMES } from "../lib";
import "../scan.css";

async function shrink(f: File, max = 1280): Promise<Blob> {
  const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return new Promise(r => c.toBlob(b => r(b || f), "image/jpeg", 0.9));
}

/* icônes SVG (remplacent les emojis) */
const Svg = ({ children, s = 22 }: { children: ReactNode; s?: number }) => (<svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>);
const CamIcon = () => <Svg><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></Svg>;
const ImgIcon = () => <Svg><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="1.6" /><path d="M21 16l-5-5-9 9" /></Svg>;
const SearchIcon = () => <Svg s={20}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></Svg>;
const HelpIcon = () => <Svg s={26}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 1-1 1.7M12 17h.01" /></Svg>;
const CloseIcon = () => <Svg s={18}><path d="M6 6l12 12M18 6L6 18" /></Svg>;

const LeafGuide = () => (<svg viewBox="0 0 120 120" className="sx-leaf"><path d="M18 102C14 56 48 20 102 18C104 70 70 106 18 102Z" /><path d="M18 102L84 36" /></svg>);

export default function Scan() {
  const [file, setFile] = useState<File | null>(null), [url, setUrl] = useState(""), [res, setRes] = useState<any>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [show, setShow] = useState(false), [plot, setPlot] = useState(""), [camOn, setCamOn] = useState(true), [live, setLive] = useState(false), [camErr, setCamErr] = useState("");
  const canLive = window.isSecureContext && !!navigator.mediaDevices?.getUserMedia;
  const [fallback, setFallback] = useState(!canLive), vid = useRef<HTMLVideoElement>(null), stream = useRef<MediaStream | null>(null);
  const plots = useApi<any[]>("/plots/");
  const pick = (e: ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) { setFile(f); setRes(null); setErr(""); } e.target.value = ""; };
  const stop = () => { stream.current?.getTracks().forEach(t => t.stop()); stream.current = null; setLive(false); };
  useEffect(() => () => { stream.current?.getTracks().forEach(t => t.stop()); }, []);
  useEffect(() => { if (live && vid.current && stream.current) { vid.current.srcObject = stream.current; vid.current.play().catch(() => {}); } }, [live]);
  const start = async () => { try { stream.current = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 } }, audio: false }); setLive(true); setCamErr(""); }
    catch { setFallback(true); setCamErr("Caméra refusée : autorisez-la dans le navigateur, puis touchez à nouveau « Prendre une photo »."); } };
  const snap = () => { const v = vid.current; if (!v || !v.videoWidth) return; const c = document.createElement("canvas"), k = Math.min(1, 1280 / Math.max(v.videoWidth, v.videoHeight));
    c.width = Math.round(v.videoWidth * k); c.height = Math.round(v.videoHeight * k); c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    c.toBlob(b => { if (b) { setFile(new File([b], "feuille.jpg", { type: "image/jpeg" })); setRes(null); setErr(""); try { navigator.vibrate?.(30); } catch {} } stop(); }, "image/jpeg", 0.9); };
  useEffect(() => { if (!file) return; const u = URL.createObjectURL(file); setUrl(u); return () => URL.revokeObjectURL(u); }, [file]);
  useEffect(() => { if (res) { setCamOn(true); const id = setTimeout(() => setShow(true), 120); return () => clearTimeout(id); } setShow(false); }, [res]);
  const run = async () => { if (!file) return; setBusy(true); setErr(""); setRes(null);
    try { const fd = new FormData(); let blob: Blob = file; try { blob = await shrink(file); } catch {}
      fd.append("image", blob, "feuille.jpg"); if (plot) fd.append("plot", plot);
      const r = await api("/diagnoses/predict/", { method: "POST", body: fd }); setRes(r);
      try { navigator.vibrate?.(r.etat === "malade" ? [90, 50, 90] : 40); } catch {} }
    catch { setErr("Analyse impossible : vérifiez la connexion et le serveur."); } setBusy(false); };
  const state = res?.etat, col = state === "malade" ? "#c62828" : state === "saine" ? "#2f8f4e" : "#ffb020";
  const head = state === "malade" ? "Maladie probable" : state === "saine" ? "Feuille en bonne santé" : "Résultat incertain";
  const cameraOpt = (<><span className="sx-ic"><CamIcon /></span><b>Prendre une photo</b><small>Appareil photo</small></>);
  return (<>
    <h1 className="h1">Scanner une feuille</h1>
    <p className="sub">Photographiez une feuille de tomate ou choisissez une image de votre galerie.</p>
    <Rise className={"sx-view" + (busy ? " busy" : "")}>
      {live ? <video ref={vid} playsInline muted autoPlay />
        : url ? <img src={url} alt="Feuille à analyser" />
        : <div className="sx-empty"><LeafGuide /><b>Placez une feuille dans le cadre</b><small>Une seule feuille, bien éclairée, nette</small></div>}
      {live && <div className="sx-guide"><LeafGuide /></div>}
      <i className="sx-c sx-tl" /><i className="sx-c sx-tr" /><i className="sx-c sx-bl" /><i className="sx-c sx-br" />{busy && <div className="sx-laser" />}
      {live && <><button className="sx-close" onClick={stop} aria-label="Fermer la caméra"><CloseIcon /></button><button className="sx-shutter" onClick={snap} aria-label="Prendre la photo"><i /></button></>}</Rise>
    {camErr && <p className="mini warn">{camErr}</p>}
    {!live && <>
      <div className="sx-step"><b>1</b><span>Ajoutez une photo</span></div>
      <Rise i={1} className="sx-opts">
        {fallback
          ? <label className="sx-opt sx-primary">{cameraOpt}<input className="sx-sr" type="file" accept="image/*" capture="environment" disabled={busy} onChange={pick} /></label>
          : <button className="sx-opt sx-primary" onClick={start} disabled={busy}>{cameraOpt}</button>}
        <label className="sx-opt"><span className="sx-ic"><ImgIcon /></span><b>Choisir une image</b><small>Depuis la galerie</small><input className="sx-sr" type="file" accept="image/*" disabled={busy} onChange={pick} /></label></Rise>
      <div className="sx-tips"><span>Lumière naturelle</span><span>Une seule feuille</span><span>Image nette</span><span>Sans ombre</span></div>
      <div className="sx-step"><b>2</b><span>Lancez l'analyse</span></div>
      {plots.data && plots.data.length > 0 && <select value={plot} onChange={e => setPlot(e.target.value)}><option value="">Parcelle (facultatif)</option>{plots.data.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select>}
      <button className="btn sx-go" disabled={!file || busy} onClick={run}>{busy ? "Analyse en cours…" : <><SearchIcon />Analyser la feuille</>}</button></>}
    {err && <p className="err">{err}</p>}
    {res?.etat === "hors_sujet" && <section className="sx-card sx-neutral in" style={{ ["--c" as any]: "#78909c" }}>
      <div className="sx-top"><span className="sx-ic"><HelpIcon /></span><div><span className="sx-badge">Image non reconnue</span><h2>Ce n'est pas une feuille de tomate</h2></div></div>
      <p className="mini">{res.message}</p><p className="note">Aucun diagnostic n'est donné pour éviter une réponse fausse. Reprenez la photo : feuille seule, de près, bien éclairée.</p></section>}
    {res && res.etat !== "hors_sujet" && <section className={"sx-card" + (show ? " in" : "")} style={{ ["--c" as any]: col }}>
      <div className="sx-top"><Ring value={res.confiance} color={col} size={84}><b>{Math.round(res.confiance * 100)}%</b></Ring>
        <div><span className="sx-badge">{head}</span><h2>{res.fiche?.nom ?? NAMES[res.classe]}</h2><em>Confiance du modèle</em></div></div>
      <div className="sx-bars">{res.top3.map((x: any, i: number) => <div className="sx-bar" key={x.classe}><span>{NAMES[x.classe] ?? x.classe}</span><span className="sx-track"><i style={{ width: show ? `${Math.max(3, x.confiance * 100)}%` : 0, transitionDelay: `${i * .15}s` }} /></span><em>{Math.round(x.confiance * 100)}%</em></div>)}</div>
      {res.gradcam && <div className="sx-cam"><b>Zones analysées par l'IA</b>
        <div className="sx-cam-box" onClick={() => setCamOn(!camOn)}><img src={url} alt="Ma photo" /><img className={"sx-cam-ov" + (camOn ? " on" : "")} src={res.gradcam} alt="Zones qui ont influencé le modèle" /></div>
        <div className="sx-seg"><button className={!camOn ? "on" : ""} onClick={() => setCamOn(false)}>Ma photo</button><button className={camOn ? "on" : ""} onClick={() => setCamOn(true)}>Zones de l'IA</button></div>
        <div className="sx-legend" /><div className="sx-legend-l"><span>peu d'influence</span><span>forte influence</span></div>
        <p className="note">Les zones chaudes (rouge, jaune) sont celles qui ont le plus pesé dans la décision du modèle. Elles montrent où l'IA a regardé : ce n'est pas une preuve de maladie.</p></div>}
      {!res.gradcam && <p className="note">Carte des zones indisponible : {res.gradcam_info || "raison inconnue"}.</p>}
      {state === "incertain" && <p className="mini warn">Le modèle hésite. Reprenez une photo plus nette, feuille seule, sans ombre, ou demandez un avis.</p>}
      {res.fiche?.symptomes?.length > 0 && <details open><summary>Symptômes</summary><ul>{res.fiche.symptomes.map((s: string) => <li key={s}>{s}</li>)}</ul></details>}
      {res.fiche?.prevention?.length > 0 && <details open><summary>Que faire ?</summary><ul>{res.fiche.prevention.map((s: string) => <li key={s}>{s}</li>)}</ul></details>}
      <p className="mini"><b>{res.fiche?.conseil}</b></p><p className="note">{res.avertissement}</p></section>}</>);
}
