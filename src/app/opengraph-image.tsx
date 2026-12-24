import { OG_SIZE, previewImage } from "@/lib/og";

export const alt = "Are you overpaying for LLM APIs? A free check with no sign-up.";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return previewImage({
    small: "A free check, no sign-up",
    big: "Are you overpaying for LLM APIs?",
    after: "",
    facts: ["Cheaper models, routing, caching and batch pricing, with the maths shown"],
  });
}
