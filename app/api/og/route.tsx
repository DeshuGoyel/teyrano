import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const title = (searchParams.get("title") || "Compare properties all-in.").slice(0, 140);
  const kicker = (searchParams.get("kicker") || "Teyrano.").slice(0, 80);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "80px",
          background: "linear-gradient(135deg, #0b1220 0%, #12233d 100%)",
          color: "white",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", fontSize: 40, color: "#7dd3fc" }}>{kicker}</div>
        <div
          style={{
            display: "flex",
            fontSize: title.length > 90 ? 56 : 72,
            fontWeight: 700,
            lineHeight: 1.1,
            marginTop: 24,
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 32,
            color: "#64748b",
            marginTop: 40,
          }}
        >
          7-point title &amp; RERA audit · true all-in cost · teyrano.com
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
