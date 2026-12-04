import { Text } from "@components/Text";
import { cn } from "@utils";

import { splitTextForMiddleTruncation } from "./utils/splitTextForMiddleTruncation";

type TextProps = React.ComponentProps<typeof Text>;

type Props = {
  text: string;
  keptEndCharacterCount: number;
  variant: TextProps["variant"];
  color: TextProps["color"];
  className?: string;
};

export const MiddleTruncatedText: React.FC<Props> = ({
  text,
  keptEndCharacterCount,
  variant,
  color,
  className
}) => {
  const { textStart, textEnd } = splitTextForMiddleTruncation(
    text,
    keptEndCharacterCount
  );
  return (
    <div className={cn("flex min-w-0", className)}>
      <Text
        variant={variant}
        color={color}
        className="min-w-0 overflow-hidden text-ellipsis whitespace-pre"
      >
        {textStart}
      </Text>
      <Text variant={variant} color={color} className="shrink-0 whitespace-pre">
        {textEnd}
      </Text>
    </div>
  );
};
