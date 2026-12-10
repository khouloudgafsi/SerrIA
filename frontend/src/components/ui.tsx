import { CSSProperties, ReactNode, useEffect, useState } from "react";

export function Ring({ value, size = 96, stroke = 10, color = "#2f8f4e", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r; const [v, setV] = useState(0);
  useEffect(() => { const id = setTimeout(() => setV(Math.max(0, Math.min(1, value))), 150); return () => clearTimeout(id); }, [value]);
  return (<div className="ring" style={{ width: size, height: size }}>
    <svg width={size} height={size}><circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#0f3d2e14" strokeWidth={stroke} />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c}
        strokeDashoffset={c * (1 - v)} transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.2,.8,.2,1)" }} /></svg>
    <div className="ring-in">{children}</div></div>);
}

/** Radar des risques : une branche par maladie, rayon = niveau (0 faible, 1 modéré, 2 élevé). */
export function Radar({ items }: { items: { label: string; level: number }[] }) {
  const n = items.length, C = 140, R = 82, rad = (l: number) => R * [0.16, 0.58, 1][l];
  const pt = (i: number, k: number) => { const a = (-90 + (i * 360) / n) * Math.PI / 180; return [C + k * Math.cos(a), C + k * Math.sin(a)]; };
  const poly = (k: (i: number) => number) => items.map((_, i) => pt(i, k(i)).join(",")).join(" ");
  return (<svg viewBox="0 0 280 280" className="radar">
    {[1 / 3, 2 / 3, 1].map(g => <polygon key={g} points={poly(() => R * g)} fill="none" stroke="#0f3d2e22" />)}
    {items.map((_, i) => <line key={i} x1={C} y1={C} x2={pt(i, R)[0]} y2={pt(i, R)[1]} stroke="#0f3d2e14" />)}
    <polygon className="radar-poly" points={poly(i => rad(items[i].level))} fill="#ff5a4d44" stroke="#ff5a4d" strokeWidth="2.5" strokeLinejoin="round" />
    {items.map((it, i) => { const [x, y] = pt(i, rad(it.level)), [lx, ly] = pt(i, R + 22);
      return (<g key={i}><circle cx={x} cy={y} r={it.level === 2 ? 5 : 3.5} fill={it.level === 2 ? "#c62828" : it.level === 1 ? "#ffb020" : "#2f8f4e"} className={it.level === 2 ? "pulse-dot" : ""} />
        <text x={lx} y={ly} fontSize="10.5" fontWeight="600" fill="#17261f" textAnchor={lx < C - 6 ? "end" : lx > C + 6 ? "start" : "middle"} dominantBaseline="middle">{it.label}</text></g>); })}
  </svg>);
}

/** Goutte-jauge : le niveau d'eau monte avec le déficit hydrique estimé. */
export function DropGauge({ mm, max = 15, alert }: { mm: number; max?: number; alert?: boolean }) {
  const f = Math.max(0.06, Math.min(1, mm / max)); const y = 148 - f * 136;
  return (<svg viewBox="0 0 120 156" className={"dropg" + (alert ? " dropg-alert" : "")}>
    <defs><clipPath id="dclip"><path d="M60 8C60 8 14 62 14 98a46 46 0 0 0 92 0C106 62 60 8 60 8Z" /></clipPath>
      <linearGradient id="dgrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7fd6ff" /><stop offset="1" stopColor="#1e90ff" /></linearGradient></defs>
    <path d="M60 8C60 8 14 62 14 98a46 46 0 0 0 92 0C106 62 60 8 60 8Z" fill="#ffffff99" />
    <g clipPath="url(#dclip)"><g style={{ transform: `translateY(${y}px)`, transition: "transform 1.4s cubic-bezier(.2,.8,.2,1)" }}>
      <path className="wave" d="M-120 0q15-9 30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0t30 0V160H-120Z" fill="url(#dgrad)" /></g></g>
    <path d="M60 8C60 8 14 62 14 98a46 46 0 0 0 92 0C106 62 60 8 60 8Z" fill="none" stroke={alert ? "#ff8a3d" : "#1e90ff"} strokeWidth="3.5" />
    <text x="60" y="106" textAnchor="middle" fontSize="26" fontWeight="800" fill="#0b3a66">{Math.round(mm)}</text>
    <text x="60" y="124" textAnchor="middle" fontSize="11" fontWeight="700" fill="#0b3a66">mm</text></svg>);
}

export const Rise = ({ i = 0, className = "", children, style }: { i?: number; className?: string; children: ReactNode; style?: CSSProperties }) =>
  <div className={"rise " + className} style={{ ...style, ["--i" as any]: i }}>{children}</div>;
