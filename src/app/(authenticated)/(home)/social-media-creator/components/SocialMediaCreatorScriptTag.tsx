import { Text } from "@components/Text";
import { cn } from "@utils";
import { ToggleButton } from "react-aria-components";

type Props = {
  name: string;
  colorClassName: string;
  isPressed?: boolean;
  onPress?: () => void;
};

const TAG_CLASS_NAME = "inline-flex rounded-full bg-element-primary px-2";

export const SocialMediaCreatorScriptTag: React.FC<Props> = ({
  name,
  colorClassName,
  isPressed = false,
  onPress
}) =>
  onPress ? (
    <ToggleButton
      isSelected={isPressed}
      onChange={onPress}
      className={cn(
        TAG_CLASS_NAME,
        "outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-glyph-stroke-2 data-[selected]:bg-element-primary-active",
        colorClassName
      )}
    >
      <Text component="span" variant="sm" color="inherit" weight="semibold">
        {name}
      </Text>
    </ToggleButton>
  ) : (
    <Text
      component="span"
      variant="sm"
      weight="semibold"
      color="inherit"
      className={cn(TAG_CLASS_NAME, colorClassName)}
    >
      {name}
    </Text>
  );
