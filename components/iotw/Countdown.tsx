"use client";
import { useEffect, useState } from "react";

function split(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}
const pad = (n: number) => String(n).padStart(2, "0");

/** Live countdown to an instant. Renders dashes until mounted so the server and browser agree. */
export function Countdown({ to, label, sub, variant = "card", className = "" }: { to: string; label?: string; sub?: string; variant?: "card" | "inline"; className?: string }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, []);
  const left = now == null ? null : split(new Date(to).getTime() - now);
  const done = left != null && left.d + left.h + left.m + left.s === 0;
  if (variant === "inline") {
    return <span className={`mw-countdown-inline ${className}`} aria-label={label}>{left == null ? "--" : done ? "closed" : `${left.d ? `${left.d}d ` : ""}${pad(left.h)}h ${pad(left.m)}m ${pad(left.s)}s`}</span>;
  }
  const cells: [string, number | null][] = [["days", left?.d ?? null], ["hrs", left?.h ?? null], ["min", left?.m ?? null], ["sec", left?.s ?? null]];
  return (
    <div className={`mw-countdown ${className}`} role="timer" aria-label={label}>
      {label && <span className="mw-countdown-label">{label}</span>}
      <div className="mw-countdown-cells">
        {cells.map(([unit, value]) => <span key={unit} className="mw-countdown-cell"><b>{value == null ? "--" : unit === "days" ? value : pad(value)}</b><small>{unit}</small></span>)}
      </div>
      {sub && <span className="mw-countdown-sub">{sub}</span>}
    </div>
  );
}
