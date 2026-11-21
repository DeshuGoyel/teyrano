"use client";

import { track } from "@/lib/analytics";

export default function GuideCta({ slug }: { slug: string }) {
  return (
    <a
      href="/"
      className="btn-link"
      onClick={() => track("guide_cta_clicked", { slug })}
    >
      Open the Comparison Desk →
    </a>
  );
}
