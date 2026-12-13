import type { Metadata, Viewport } from "next";
import { VisitorClient } from "./VisitorClient";

export const metadata: Metadata = {
  title: "Christ-Centered Unity",
  description: "A quick, anonymous lesson activity.",
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fbf7ef" };

export default function LessonPage() {
  return <VisitorClient />;
}
