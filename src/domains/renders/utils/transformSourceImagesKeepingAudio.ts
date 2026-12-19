import { RenderSource, SourceImage } from "../types";

import { isSourceAudio } from "./isSourceAudio";
import { isSourceImage } from "./isSourceImage";

export const transformSourceImagesKeepingAudio = (
  sources: RenderSource[],
  transformSourceImages: (sourceImages: SourceImage[]) => SourceImage[]
): RenderSource[] => [
  ...transformSourceImages(sources.filter(isSourceImage)),
  ...sources.filter(isSourceAudio)
];
