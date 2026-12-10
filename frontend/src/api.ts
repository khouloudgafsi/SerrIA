import { useCallback, useEffect, useState } from "react";
export const API = import.meta.env.VITE_API_URL ?? "/api";
export const token = { get: () => localStorage.getItem("access"), set: (v: string) => localStorage.setItem("access", v), clear: () => localStorage.removeItem("access") };
export async function api<T = any>(path: string, init: RequestInit = {}): Promise<T> {
  const h: Record<string, string> = {}; const tk = token.get();
  if (tk) h.Authorization = `Bearer ${tk}`;
  if (init.body && !(init.body instanceof FormData)) h["Content-Type"] = "application/json";
  const r = await fetch(`${API}${path}`, { ...init, headers: { ...h, ...(init.headers as object) } });
  if (r.status === 401 && tk) { token.clear(); location.href = "/login"; }
  if (!r.ok) { const e: any = new Error(JSON.stringify(await r.json().catch(() => ({})))); e.status = r.status; throw e; }
  return r.json();
}
export async function login(username: string, password: string) {
  const r = await api<{ access: string }>("/auth/token/", { method: "POST", body: JSON.stringify({ username, password }) });
  token.set(r.access);
}
export function useApi<T = any>(path: string | null) {
  const [data, setData] = useState<T | null>(null), [error, setError] = useState(""), [loading, setLoading] = useState(!!path);
  const reload = useCallback(() => {
    if (!path) return; setLoading(true);
    api<T>(path).then(d => { setData(d); setError(""); }).catch(e => setError(String(e.message))).finally(() => setLoading(false));
  }, [path]);
  useEffect(() => { reload(); }, [reload]);
  return { data, error, loading, reload };
}
