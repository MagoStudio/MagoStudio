import { Text } from "@components/Text";

type Props = {
  optionNumber: number;
};

export const SocialMediaCreatorQuestionOptionNumber: React.FC<Props> = ({
  optionNumber
}) => (
  <span
    aria-hidden
    className="flex size-5 shrink-0 items-center justify-center rounded bg-element-primary-on-pic/14"
  >
    <Text
      component="span"
      variant="xs"
      color="glyph-primary-on-pic"
      select="none"
    >
      {optionNumber}
    </Text>
  </span>
);
