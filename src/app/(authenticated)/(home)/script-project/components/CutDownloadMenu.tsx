import {
  dropdownListClassName,
  getDropdownListItemRowClassName
} from "@components/Dropdown/dropdownListClassName";
import { Icon } from "@components/Icon";
import { MainButton } from "@components/MainButton";
import { Text } from "@components/Text";
import { Menu, MenuItem, MenuTrigger } from "react-aria-components/Menu";
import { Popover } from "react-aria-components/Popover";
import { useTranslation } from "react-i18next";

type CutDownloadChoice = "combinedVideo" | "separateFiles";

type Props = {
  canCutBeCombinedIntoOneVideo: boolean;
  isCutDownloadDisabled: boolean;
  isCutDownloading: boolean;
  onDownloadCombinedVideo: () => void;
  onDownloadSeparateFiles: () => void;
};

export const CutDownloadMenu: React.FC<Props> = ({
  canCutBeCombinedIntoOneVideo,
  isCutDownloadDisabled,
  isCutDownloading,
  onDownloadCombinedVideo,
  onDownloadSeparateFiles
}) => {
  const { t } = useTranslation();

  const cutDownloadChoices: {
    id: CutDownloadChoice;
    label: string;
    testId: string;
  }[] = [
    {
      id: "combinedVideo",
      label: t("script_project.download_combined_video.label"),
      testId: "script-project-download-combined-video"
    },
    {
      id: "separateFiles",
      label: t("script_project.download_separate_files.label"),
      testId: "script-project-download-separate-files"
    }
  ];
  const disabledCutDownloadChoices: CutDownloadChoice[] =
    canCutBeCombinedIntoOneVideo ? [] : ["combinedVideo"];

  const downloadChosenCut = (choice: CutDownloadChoice) => {
    if (choice === "combinedVideo") onDownloadCombinedVideo();
    if (choice === "separateFiles") onDownloadSeparateFiles();
  };

  return (
    <MenuTrigger>
      <MainButton
        colorScheme="primary"
        isDisabled={isCutDownloadDisabled}
        loading={isCutDownloading}
        endIcon={<Icon iconSet="16" iconName="chevron-down" />}
        data-testid="script-project-download-cut"
      >
        {t("actions.download.label")}
      </MainButton>
      <Popover
        placement="bottom end"
        offset={10}
        className="min-w-[var(--trigger-width)]"
      >
        <Menu
          className={dropdownListClassName}
          items={cutDownloadChoices}
          disabledKeys={disabledCutDownloadChoices}
          onAction={(key) => downloadChosenCut(key as CutDownloadChoice)}
          data-testid="script-project-download-cut-menu"
        >
          {(choice) => (
            <MenuItem
              id={choice.id}
              textValue={choice.label}
              className="m-0 min-h-8 cursor-pointer rounded p-0 outline-hidden data-[disabled]:cursor-default"
              data-testid={choice.testId}
            >
              {({ isFocused, isHovered, isDisabled }) => (
                <div
                  className={getDropdownListItemRowClassName({
                    isDropdownListItemHighlighted:
                      !isDisabled && (isFocused || isHovered)
                  })}
                >
                  <Text
                    variant="sm"
                    color={isDisabled ? "glyph-disabled" : "glyph-primary"}
                    whiteSpace="nowrap"
                    className="px-2 py-1"
                  >
                    {choice.label}
                  </Text>
                </div>
              )}
            </MenuItem>
          )}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
};
