import { RenderSource, SourceImage } from "../types";

export const isSourceImage = (source: RenderSource): source is SourceImage =>
  source.type !== "reference_audio";
