"use client";

import { useEffect, useState } from "react";

// WhatsApp share with a branded OG data card: the share text includes the
// og-card URL so messengers unfurl a Teyrano-branded stat card, and the
// destination link takes readers to the live page.
export default function WhatsAppShare({
  title,
  stats,
}: {
  title: string;
  stats?: { label: string; value: string }[];
}) {
  const [url, setUrl] = useState("");

  useEffect(() => {
    setUrl(window.location.href);
  }, []);

  const params = new URLSearchParams({ title });
  (stats ?? []).slice(0, 3).forEach((s, i) => {
    params.set(`l${i + 1}`, s.label);
    params.set(`v${i + 1}`, s.value);
  });
  const cardUrl = url
    ? `${new URL(url).origin}/api/og-card?${params.toString()}`
    : "";

  const text = encodeURIComponent(
    `${title}\n${cardUrl || url}\n(via Teyrano)`,
  );

  return (
    <a
      className="wa-share"
      href={`https://wa.me/?text=${text}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Share this page on WhatsApp"
    >
      Share on WhatsApp
    </a>
  );
}
