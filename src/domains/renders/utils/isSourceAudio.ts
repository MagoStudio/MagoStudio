import { RenderSource, SourceAudio } from "../types";

export const isSourceAudio = (source: RenderSource): source is SourceAudio =>
  source.type === "reference_audio";
