import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isPresenterKey } from "@/lib/church-lesson.server";
import { PresenterClient } from "./PresenterClient";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Christ-Centered Unity · Presenter",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "Christ-Centered Unity" },
};

export default async function PresenterPage({ searchParams }: { searchParams: Promise<{ key?: string | string[] }> }) {
  const sp = await searchParams;
  const key = Array.isArray(sp.key) ? sp.key[0] : sp.key;
  if (!isPresenterKey(key)) notFound();
  return <PresenterClient presenterKey={key as string} />;
}
