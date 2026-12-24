import { ImageResponse } from "next/og";
import { SITE_NAME, SITE_URL } from "./site";

/** The link-preview image. Colours match the results panel; ImageResponse cannot read our CSS. */
export const OG_SIZE = { width: 1200, height: 630 };

/**
 * WhatsApp crops previews to the middle square, so everything that matters is centred and at most
 * 590 pixels wide. Otherwise "$298,577" could be cut to "98,577", which is a wrong number.
 */
const SAFE_WIDTH = 590;

interface Card {
  small: string;
  big: string;
  after: string;
  /** Up to two short facts along the bottom. */
  facts: string[];
}

/** Largest size that keeps a short figure on one line. Digits are about half as wide as they are tall. */
function bigFontSize(text: string): number {
  return text.includes(" ") ? 96 : Math.min(168, Math.floor(SAFE_WIDTH / (text.length * 0.53)));
}

export function previewImage({ small, big, after, facts }: Card): ImageResponse {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "space-between", textAlign: "center", background: "#0a4a3c", color: "#ffffff", padding: "44px 60px" }}>
        <span style={{ fontSize: 32 }}>{SITE_NAME}</span>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: SAFE_WIDTH }}>
          <span style={{ fontSize: 40, color: "#c4ddd5" }}>{small}</span>
          <span style={{ fontSize: bigFontSize(big), letterSpacing: "-0.02em", lineHeight: 1.1 }}>{big}</span>
          {after ? <span style={{ fontSize: 40, color: "#c4ddd5" }}>{after}</span> : null}
        </div>
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: SAFE_WIDTH, fontSize: 28, lineHeight: 1.25, gap: 6 }}>
          {facts.map((fact) => (
            <span key={fact}>{fact}</span>
          ))}
          <span style={{ color: "#c4ddd5" }}>{new URL(SITE_URL).host}</span>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
