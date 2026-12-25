import { z } from "zod";

/** What the save form sends. Shared by the form and the endpoint, so both agree on the rules. */

export const SPEND_BANDS = {
  unknown: "I don't know",
  under_500: "Under $500",
  "500_2k": "$500 to $2,000",
  "2k_10k": "$2,000 to $10,000",
  "10k_50k": "$10,000 to $50,000",
  over_50k: "Over $50,000",
} as const;

/** Optional text: trimmed, and an empty box is stored as "no answer". */
const optionalText = z
  .string()
  .trim()
  .max(100)
  .nullish()
  .transform((v) => v || null);

export const leadSchema = z.object({
  kind: z.enum(["report", "price_drop"]),
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  company: optionalText,
  role: optionalText,
  spendBand: z
    .enum(Object.keys(SPEND_BANDS) as [keyof typeof SPEND_BANDS])
    .or(z.literal(""))
    .nullish()
    .transform((v) => v || null),
  wantsCall: z.boolean().default(false),
});
export type Lead = z.output<typeof leadSchema>;
