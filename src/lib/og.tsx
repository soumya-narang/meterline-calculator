import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_URL } from "./site";

/** The link-preview image. Colours match the results panel; ImageResponse cannot read our CSS. */
export const OG_SIZE = { width: 1200, height: 630 };

interface Card {
  small: string;
  big: string;
  after: string;
  /** Up to three short facts along the bottom. */
  facts: string[];
}

export function previewImage({ small, big, after, facts }: Card): ImageResponse {
  const bigSize = big.length > 12 ? 104 : 176;
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0a4a3c", color: "#ffffff", padding: "56px 72px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 30 }}>
          <span>{SITE_NAME}</span>
          <span style={{ color: "#c4ddd5" }}>{new URL(SITE_URL).host}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <span style={{ fontSize: 40, color: "#c4ddd5" }}>{small}</span>
          <span style={{ fontSize: bigSize, letterSpacing: "-0.02em", lineHeight: 1.1 }}>{big}</span>
          <span style={{ fontSize: 40, color: "#c4ddd5" }}>{after}</span>
        </div>
        <div style={{ display: "flex", flexDirection: "column", borderTop: "2px solid rgba(255,255,255,0.25)", paddingTop: 24, fontSize: 30, gap: 6 }}>
          {facts.map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
