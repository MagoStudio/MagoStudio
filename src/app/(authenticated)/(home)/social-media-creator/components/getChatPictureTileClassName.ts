import { cn } from "@utils";

export const getChatPictureTileClassName = ({
  hasPictureFailed
}: {
  hasPictureFailed: boolean;
}) =>
  cn(
    "relative w-full overflow-hidden rounded-lg",
    hasPictureFailed
      ? "bg-glyph-error/20 backdrop-blur-md"
      : "bg-surface-primary"
  );
