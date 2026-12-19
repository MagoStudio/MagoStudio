import { Text } from "@components/Text";
import { cn } from "@utils";

import { useTypedCharacterCount } from "../useTypedCharacterCount";

type Props = {
  items: string[];
  isTypedLive: boolean;
};

export const SocialMediaCreatorTypedBulletList: React.FC<Props> = ({
  items,
  isTypedLive
}) => {
  const { typedCharacterCount, isTypingDone } = useTypedCharacterCount({
    totalCharacterCount: items.join("").length,
    isTextTypedLive: isTypedLive
  });

  return (
    <ul
      data-typing-done={isTypingDone}
      className="flex list-disc flex-col gap-1 pl-5"
    >
      {items.map((item, itemIndex) => {
        const charactersBeforeItem = items.slice(0, itemIndex).join("").length;
        const typedCharacterCountInItem = Math.min(
          item.length,
          Math.max(0, typedCharacterCount - charactersBeforeItem)
        );
        const isItemReached =
          isTypingDone || typedCharacterCount > charactersBeforeItem;
        const isItemBeingTyped =
          isItemReached &&
          !isTypingDone &&
          typedCharacterCountInItem < item.length;
        return (
          <li
            key={itemIndex}
            className={cn(
              "text-md text-glyph-primary",
              !isItemReached && "invisible"
            )}
          >
            <Text component="span" variant="md" color="inherit">
              {item.slice(0, typedCharacterCountInItem)}
            </Text>
            {isItemBeingTyped && (
              <span aria-hidden className="relative">
                <span className="absolute top-0.5 left-0 h-4 w-0.5 animate-pulse bg-current" />
              </span>
            )}
            <Text
              component="span"
              variant="md"
              color="inherit"
              className="invisible"
            >
              {item.slice(typedCharacterCountInItem)}
            </Text>
          </li>
        );
      })}
    </ul>
  );
};
