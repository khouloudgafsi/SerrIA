import { CSSProperties } from "react";
type P = { rain?: number; rh?: number; wind?: number; thirsty?: boolean; health?: number };
const LEAVES: [number, number, number, number][] = [[180, 172, -22, 1.1], [180, 160, 202, 1.1], [180, 140, -36, .95], [180, 128, 216, .95], [180, 112, -56, .8], [180, 106, 236, .8]];
const TOMATOES: [number, number][] = [[166, 180], [195, 168], [172, 150]];

/** Le champ vivant : le ciel, le vent, la pluie et la plante reflètent la météo réelle et le besoin en eau. */
export default function Scene({ rain = 0, rh = 60, wind = 8, thirsty = false, health = 100 }: P) {
  const hr = new Date().getHours(), day = hr >= 6 && hr < 19;
  const mood = rain >= 0.2 ? "rain" : rh >= 85 ? "cloudy" : "sunny";
  const sky = !day ? ["#0b1d3a", "#31507f"] : mood === "rain" ? ["#5d7686", "#b3c3cc"] : mood === "cloudy" ? ["#8fb3c4", "#e3edf1"] : ["#59c8ff", "#f1fdff"];
  const leaf = health >= 70 ? "#3f9b4d" : health >= 45 ? "#8a9b3f" : "#9b7a3f";
  const st = { ["--sway" as any]: `${Math.max(1.6, 6 - wind / 7)}s`, ["--amp" as any]: `${Math.min(12, 2 + wind / 5)}deg` } as CSSProperties;
  const cloud = mood === "rain" ? "#7b8f9b" : "#ffffff";
  return (
    <svg viewBox="0 0 360 220" className={"scene" + (thirsty ? " thirsty" : "")} style={st} preserveAspectRatio="xMidYMid slice" role="img" aria-label="Scène de la parcelle">
      <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={sky[0]} /><stop offset="1" stopColor={sky[1]} /></linearGradient></defs>
      <rect width="360" height="220" fill="url(#sky)" />
      {!day && [[40, 30], [90, 60], [150, 22], [230, 46], [300, 28], [330, 70], [260, 16], [60, 90]].map(([x, y], i) => <circle key={i} className="twinkle" style={{ animationDelay: `${i * .4}s` }} cx={x} cy={y} r="1.6" fill="#fff" />)}
      {!day ? <g transform="translate(292 52)"><circle r="17" fill="#f6f1d5" /><circle cx="-5" cy="-3" r="3" fill="#e2dcb8" /><circle cx="5" cy="6" r="2" fill="#e2dcb8" /></g>
        : mood !== "rain" && <g transform="translate(292 52)"><g className="spin">{Array.from({ length: 10 }).map((_, i) => <line key={i} x1="0" y1="-28" x2="0" y2="-38" stroke="#ffd54a" strokeWidth="4" strokeLinecap="round" transform={`rotate(${i * 36})`} />)}</g><circle r="19" fill="#ffd54a" /></g>}
      {(mood !== "sunny" ? [0, 1, 2] : [0]).map(i => <g key={i} className="cloud" style={{ animationDuration: `${34 + i * 13}s`, animationDelay: `${-i * 11}s` }} opacity={mood === "sunny" ? .85 : .95}>
        <g transform={`translate(${30 + i * 90} ${34 + i * 16})`} fill={cloud}><ellipse cx="0" cy="0" rx="28" ry="12" /><circle cx="-8" cy="-9" r="13" /><circle cx="12" cy="-12" r="16" /></g></g>)}
      <path d="M0 176 Q90 150 180 172 T360 166 V220 H0Z" fill="#4d9a5a" /><path d="M0 192 Q120 174 360 192 V220 H0Z" fill="#2f7a42" />
      {[0, 1, 2, 3, 4].map(i => <path key={i} d={`M${-20 + i * 95} 220 L${60 + i * 60} 196`} stroke="#25663a" strokeWidth="3" opacity=".6" />)}
      <ellipse cx="180" cy="194" rx="30" ry="6" fill="#6b4a2b" />
      <g className="plant"><path d="M180 194 C177 166 185 140 180 100" stroke="#2c7d3f" strokeWidth="5" fill="none" strokeLinecap="round" />
        {LEAVES.map(([x, y, a, s], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${a}) scale(${s})`}>
          <g className="leafi" style={{ ["--d" as any]: a < 90 ? "32deg" : "-32deg", animationDelay: `${i * .25}s` }}>
            <path d="M0 0C14-17 38-14 48 0C38 14 14 17 0 0Z" fill={leaf} /><path d="M2 0H40" stroke="#ffffff55" strokeWidth="1.4" /></g></g>)}
        {TOMATOES.map(([x, y], i) => <g key={i} className="tom" style={{ animationDelay: `${i * .6}s` }}><line x1="180" y1={y - 14} x2={x} y2={y - 8} stroke="#2c7d3f" strokeWidth="2" />
          <circle cx={x} cy={y} r="10" fill="#ff4b3e" /><ellipse cx={x - 3} cy={y - 3} rx="3" ry="2" fill="#ffffff88" />
          {health < 60 && <circle cx={x + 3} cy={y + 3} r="2.4" fill="#5a2a1a" />}</g>)}
        {thirsty && <g className="thirst" transform="translate(206 104)"><path d="M0-10C0-10-7 0-7 4a7 7 0 0 0 14 0C7 0 0-10 0-10Z" fill="#1e90ff" /></g>}</g>
      {mood === "rain" && Array.from({ length: 18 }).map((_, i) => <line key={i} className="drop" x1={i * 20 + (i % 3) * 5} y1="-10" x2={i * 20 + (i % 3) * 5 - 4} y2="4" stroke="#d9f1ff" strokeWidth="1.8" strokeLinecap="round" style={{ animationDelay: `${(i % 9) * .13}s` }} />)}
      {wind >= 15 && [70, 110, 150].map((y, i) => <path key={i} className="streak" d={`M-40 ${y} q20-8 40 0 t40 0`} stroke="#ffffffaa" strokeWidth="2" fill="none" style={{ animationDelay: `${i * .7}s`, animationDuration: `${Math.max(1.6, 5 - wind / 10)}s` }} />)}
    </svg>);
}
