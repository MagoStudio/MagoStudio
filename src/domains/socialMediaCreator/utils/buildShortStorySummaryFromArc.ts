import { ShortArc } from "@schemas/short";

import { parseShortScript, ShortScriptCastMember } from "./parseShortScript";
import { ShortStorySummary } from "./shortStorySummary";

const ARC_SENTENCE_TIMING_PATTERN =
  /^At\s+\d+(?:[.,]\d+)?\s*s?\s*(?:[-–—]\s*\d+(?:[.,]\d+)?)?\s*s\b[,:]?\s*/i;
const CAST_VARIANT_LABEL_PATTERN = /\s*\([^)]*\)$/;

const removeArcSentenceTiming = (arcSentence: string) => {
  const sentenceWithoutTiming = arcSentence
    .trim()
    .replace(ARC_SENTENCE_TIMING_PATTERN, "");
  return (
    sentenceWithoutTiming.charAt(0).toUpperCase() +
    sentenceWithoutTiming.slice(1)
  );
};

const listCastNames = (
  cast: ShortScriptCastMember[],
  kind: ShortScriptCastMember["kind"]
) => [
  ...new Set(
    cast
      .filter((castMember) => castMember.kind === kind)
      .map((castMember) =>
        castMember.name.replace(CAST_VARIANT_LABEL_PATTERN, "")
      )
  )
];

export const buildShortStorySummaryFromArc = ({
  arc,
  scriptWrittenFromArc,
  lengthS
}: {
  arc: ShortArc;
  scriptWrittenFromArc: string | null;
  lengthS: number | null;
}): ShortStorySummary => {
  const parsedScript = parseShortScript(scriptWrittenFromArc ?? "");
  return {
    logline: parsedScript.logline,
    characters: listCastNames(parsedScript.cast, "character"),
    places: listCastNames(parsedScript.cast, "place"),
    genre: "",
    lengthS: scriptWrittenFromArc === null ? null : lengthS,
    beats: [arc.hook, arc.inciting_incident, arc.rising_action, arc.climax]
      .map(removeArcSentenceTiming)
      .filter(Boolean)
  };
};
