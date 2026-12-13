"use client";

import { usePathname } from "next/navigation";

/** Hides site chrome (header, footer, overlays) on standalone pages like the hidden church lesson. */
export function ChromeGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname() || "";
  if (pathname === "/l" || pathname.startsWith("/l/")) return null;
  return <>{children}</>;
}
