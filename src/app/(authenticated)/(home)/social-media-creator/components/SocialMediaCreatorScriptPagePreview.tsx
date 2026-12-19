import { Text } from "@components/Text";

type Props = {
  script: string;
};

const PREVIEWED_LINE_COUNT = 24;

export const SocialMediaCreatorScriptPagePreview: React.FC<Props> = ({
  script
}) => {
  const firstScriptLines = script
    .split("\n")
    .filter((scriptLine) => scriptLine.trim())
    .slice(0, PREVIEWED_LINE_COUNT)
    .join("\n");

  return (
    <span
      aria-hidden
      data-testid="short-script-page-preview"
      className="relative block h-14 w-11 shrink-0 drop-shadow-md"
    >
      <span className="absolute inset-0 overflow-hidden rounded-[3px] bg-element-primary-on-pic [clip-path:polygon(0_0,calc(100%-12px)_0,100%_12px,100%_100%,0_100%)]">
        <Text
          component="span"
          color="glyph-invert-main"
          whiteSpace="pre-wrap"
          className="absolute top-1.5 left-1.5 block w-[106px] origin-top-left scale-[0.3] font-screenplay text-[9px] leading-[14px] break-words"
        >
          {firstScriptLines}
        </Text>
      </span>
      <span className="absolute top-0 right-0 size-3 rounded-bl-[3px] bg-element-secondary-active [clip-path:polygon(0_0,100%_100%,0_100%)]" />
    </span>
  );
};
