import ReactDOM from "react-dom/client";
import { BrowserRouter, Navigate, NavLink, Route, Routes, useLocation } from "react-router-dom";
import { ReactNode } from "react";
import { token, useApi } from "./api";
import { t } from "./i18n";
import Login from "./pages/Login";
import Home from "./pages/Home";
import Weather from "./pages/Weather";
import Scan from "./pages/Scan";
import Alerts from "./pages/Alerts";
import Plots from "./pages/Plots";
import Assistant from "./pages/Assistant";
import "./styles.css";
import "./theme.css";


const ICONS: Record<string, string> = {
  home: "M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z",
  weather: "M7 18a4 4 0 1 1 .9-7.9A5.5 5.5 0 0 1 18.5 11 3.5 3.5 0 0 1 18 18z",
  scan: "M4 8h3l2-3h6l2 3h3v11H4z",
  alerts: "M6 9a6 6 0 1 1 12 0c0 6 2 7 2 7H4s2-1 2-7zM10 20a2 2 0 0 0 4 0",
  assistant: "M4 5h16v11H9l-5 4z",
};
const Ico = ({ n }: { n: string }) => (<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
  <path d={ICONS[n]} />{n === "scan" && <circle cx="12" cy="13" r="3.5" />}</svg>);

function Shell({ children }: { children: ReactNode }) {
  const loc = useLocation();
  const { data } = useApi<any[]>(token.get() ? "/alerts/" : null);
  if (!token.get()) return <Navigate to="/login" />;
  const unread = (data ?? []).filter(a => !a.is_read).length;
  return (<>
    <div className="page" key={loc.pathname}>{children}</div>
    <nav className="dock">
      <NavLink to="/" end><span><Ico n="home" /></span>{t("home")}</NavLink>
      <NavLink to="/weather"><span><Ico n="weather" /></span>{t("weather")}</NavLink>
      <NavLink to="/scan" className="fab"><span><Ico n="scan" /></span></NavLink>
      <NavLink to="/alerts"><span><Ico n="alerts" /></span>{t("alerts")}{unread > 0 && <b className="badge">{unread}</b>}</NavLink>
      <NavLink to="/assistant"><span><Ico n="assistant" /></span>{t("assistant")}</NavLink>
    </nav></>);
}
const S = (el: ReactNode) => <Shell>{el}</Shell>;
ReactDOM.createRoot(document.getElementById("root")!).render(
  <BrowserRouter><Routes>
    <Route path="/login" element={<Login />} />
    <Route path="/" element={S(<Home />)} />
    <Route path="/weather" element={S(<Weather />)} />
    <Route path="/scan" element={S(<Scan />)} />
    <Route path="/alerts" element={S(<Alerts />)} />
    <Route path="/plots" element={S(<Plots />)} />
    <Route path="/assistant" element={S(<Assistant />)} />
  </Routes></BrowserRouter>);
