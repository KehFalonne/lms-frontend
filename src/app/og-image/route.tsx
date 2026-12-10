import { ImageResponse } from "next/og";

export async function GET() {
  return new ImageResponse(
    <div
      style={{
        background: "linear-gradient(135deg, #10234f 0%, #1748a6 56%, #4b83ef 100%)",
        color: "#ffffff",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        justifyContent: "space-between",
        padding: "72px",
        width: "100%",
      }}
    >
      <div
        style={{
          alignItems: "center",
          display: "flex",
          fontSize: 28,
          fontWeight: 700,
          letterSpacing: 2,
        }}
      >
        GRACIOUS UNIVERSITY
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 72, fontWeight: 700, letterSpacing: -2 }}>
          Learning, all in one place.
        </div>
        <div style={{ color: "#dce8ff", fontSize: 32 }}>
          Courses, assessments, and academic progress
        </div>
      </div>
      <div style={{ color: "#dce8ff", fontSize: 24, fontWeight: 600 }}>GU-LMS</div>
    </div>,
    { width: 1200, height: 630 }
  );
}
