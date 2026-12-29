import { DropdownPopover } from "@components/Dropdown/DropdownPopover";
import { GhostButton } from "@components/GhostButton";
import { Icon } from "@components/Icon";
import {
  SHORT_LENGTH_OPTION_KEYS,
  ShortLengthOptionKey
} from "@domains/socialMediaCreator/constants";
import { Select, SelectValue } from "react-aria-components/Select";
import { useTranslation } from "react-i18next";

import { chatInputGlassButtonClassName } from "./chatInputGlassButtonClassName";

type Props = {
  shortLengthOptions: { key: ShortLengthOptionKey; label: string }[];
  chosenShortLengthKey: ShortLengthOptionKey;
  onChooseShortLength: (shortLengthKey: ShortLengthOptionKey) => void;
};

export const SocialMediaCreatorShortLengthDropdown: React.FC<Props> = ({
  shortLengthOptions,
  chosenShortLengthKey,
  onChooseShortLength
}) => {
  const { t } = useTranslation();

  return (
    <Select
      aria-label={t("social_media_creator.lengthQuestion.question")}
      data-testid="batch-chat-short-length"
      className="flex"
      selectedKey={chosenShortLengthKey}
      onSelectionChange={(selectedKey) => {
        const selectedShortLengthKey = SHORT_LENGTH_OPTION_KEYS.find(
          (shortLengthKey) => shortLengthKey === selectedKey
        );
        if (selectedShortLengthKey) onChooseShortLength(selectedShortLengthKey);
      }}
    >
      <GhostButton
        className={chatInputGlassButtonClassName}
        endIcon={<Icon iconSet="16" iconName="chevron-down" />}
      >
        <SelectValue>{({ selectedText }) => selectedText}</SelectValue>
      </GhostButton>
      <DropdownPopover items={shortLengthOptions} popoverWidth="content" />
    </Select>
  );
};
