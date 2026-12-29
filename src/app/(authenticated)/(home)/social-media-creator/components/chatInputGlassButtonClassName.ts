import { cn } from "@utils";

import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";

export const chatInputGlassButtonClassName = cn(
  "whitespace-nowrap aria-expanded:text-glyph-primary-on-pic",
  getChatGlassButtonClassName({ isMainAction: false })
);
