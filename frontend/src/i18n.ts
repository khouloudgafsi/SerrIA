const fr = { home: "Accueil", weather: "Météo", scan: "Scanner", alerts: "Alertes", assistant: "Assistant" };
const ar: Partial<typeof fr> = {};            // TODO : traductions arabes (la direction rtl est gérée ci-dessous)
const lang = (localStorage.getItem("lang") as "fr" | "ar") ?? "fr";
document.documentElement.lang = lang; document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
export const t = (k: keyof typeof fr) => (lang === "ar" ? ar[k] : undefined) ?? fr[k];
