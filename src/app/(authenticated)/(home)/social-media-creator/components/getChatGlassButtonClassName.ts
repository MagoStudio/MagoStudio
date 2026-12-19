import { cn } from "@utils";

export const getChatGlassButtonClassName = ({
  isMainAction
}: {
  isMainAction: boolean;
}) =>
  cn(
    "border border-element-primary-on-pic/22 backdrop-blur-md",
    "data-[disabled]:bg-element-primary-on-pic/14 data-[disabled]:text-glyph-primary-on-pic/50",
    isMainAction
      ? "bg-element-primary-on-pic/80 text-glyph-invert-main data-[hovered]:bg-element-primary-on-pic/90 data-[hovered]:text-glyph-invert-main data-[pressed]:bg-element-primary-on-pic/90 data-[pressed]:text-glyph-invert-main"
      : "bg-element-primary-on-pic/14 text-glyph-primary-on-pic data-[hovered]:bg-element-primary-on-pic/22 data-[hovered]:text-glyph-primary-on-pic data-[pressed]:bg-element-primary-on-pic/22 data-[pressed]:text-glyph-primary-on-pic"
  );
