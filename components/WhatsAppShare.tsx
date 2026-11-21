"use client";

import { useEffect, useState } from "react";

export default function WhatsAppShare({ title }: { title: string }) {
  const [url, setUrl] = useState<string>("");
  useEffect(() => {
    setUrl(window.location.href);
  }, []);
  const text = encodeURIComponent(`${title} — ${url} (via Teyrano)`);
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
