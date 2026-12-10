export const NAMES: Record<string, string> = { Bacterial_spot: "Tache bactérienne", Early_blight: "Alternariose", Late_blight: "Mildiou",
  Leaf_Mold: "Cladosporiose", Septoria_leaf_spot: "Septoriose", Spider_mites_Two_spotted_spider_mite: "Acariens", Target_Spot: "Taches cibles",
  YellowLeaf_Curl_Virus: "Virus TYLCV", healthy: "Feuille saine", mosaic_virus: "Virus de la mosaïque" };
export const RADAR: [string, string][] = [["late_blight", "Mildiou"], ["early_blight", "Alternariose"], ["target_spot", "Taches cibles"],
  ["septoria", "Septoriose"], ["bacterial_spot", "Bactérienne"], ["leaf_mold", "Cladosporiose"], ["spider_mites", "Acariens"]];
export const VERDICT: Record<string, { icon: string; cls: string }> = {
  arroser: { icon: "💧", cls: "v-arroser" }, attendre: { icon: "🌧️", cls: "v-attendre" }, surveiller: { icon: "👀", cls: "v-surveiller" },
  non: { icon: "✅", cls: "v-non" }, inconnu: { icon: "❔", cls: "v-inconnu" } };
export const dayIcon = (d: any) => d.rain >= 1 ? "🌧️" : d.rh_mean >= 85 ? "☁️" : d.sw_mean >= 200 ? "☀️" : "🌤️";
export const dayName = (iso: string, today: string) => iso === today ? "Auj." : new Date(iso + "T12:00").toLocaleDateString("fr-FR", { weekday: "short" });
export const todayISO = () => new Date().toISOString().slice(0, 10);
export function healthScore(d: any) {
  let s = 100; for (const r of d?.risks?.risks ?? []) s -= r.level === 2 ? 25 : 10;
  const lim = Date.now() - 14 * 864e5;
  s -= Math.min(20, 10 * (d?.last_diagnoses ?? []).filter((x: any) => x.state === "malade" && +new Date(x.created_at) > lim).length);
  return Math.max(5, s);
}
const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
export const canListen = !!SR;
export function listen(cb: (t: string) => void) { if (!SR) return; const r = new SR(); r.lang = "fr-FR"; r.onresult = (e: any) => cb(e.results[0][0].transcript); r.start(); }
export function speak(text: string) { try { const u = new SpeechSynthesisUtterance(text); u.lang = "fr-FR"; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch {} }
