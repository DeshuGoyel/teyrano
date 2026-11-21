import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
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
        <div style={{ display: "flex", fontSize: 40, color: "#7dd3fc" }}>
          Teyrano.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 76,
            fontWeight: 700,
            lineHeight: 1.1,
            marginTop: 24,
          }}
        >
          Compare properties all-in.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 40,
            color: "#cbd5e1",
            marginTop: 24,
          }}
        >
          7-point title & RERA audit · true all-in cost · cash outflow till
          possession
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 32,
            color: "#64748b",
            marginTop: 40,
          }}
        >
          Built for NRI & cross-border buyers · India & Dubai
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
