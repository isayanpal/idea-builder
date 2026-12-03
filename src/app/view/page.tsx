import type { Metadata } from "next";
import { QuickView } from "@/components/quick-view";

export const metadata: Metadata = { title: "Quick view" };

/** Public on purpose: it never touches the server or any stored data. */
export default function QuickViewPage() {
  return <QuickView />;
}
