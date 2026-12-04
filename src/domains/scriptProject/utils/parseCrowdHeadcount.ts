import {
  MAX_CROWD_HEADCOUNT,
  MIN_CROWD_HEADCOUNT
} from "@schemas/scriptProject";

export type ParsedCrowdHeadcount =
  | { isValid: true; headcount: number | null }
  | { isValid: false };

/** What the headcount field's text saves as: empty is `null` (the shots' text decides),
 * otherwise a whole number in the range the backend accepts. */
export const parseCrowdHeadcount = (raw: string): ParsedCrowdHeadcount => {
  const text = raw.trim();
  if (!text) return { isValid: true, headcount: null };
  if (!/^\d+$/.test(text)) return { isValid: false };
  const headcount = Number(text);
  if (headcount < MIN_CROWD_HEADCOUNT || headcount > MAX_CROWD_HEADCOUNT)
    return { isValid: false };
  return { isValid: true, headcount };
};
