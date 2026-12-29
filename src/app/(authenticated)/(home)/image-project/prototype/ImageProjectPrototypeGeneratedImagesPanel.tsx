import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Text } from "@components/Text";
import { Clip } from "@schemas/clip";
import { cn } from "@utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { ImageProjectPrototypeGeneratedImageRow } from "./ImageProjectPrototypeGeneratedImageRow";

type Props = {
  resultClipsNewestFirst: Clip[];
  onResultPress: (clipId: string) => void;
};

export const ImageProjectPrototypeGeneratedImagesPanel: React.FC<Props> = ({
  resultClipsNewestFirst,
  onResultPress
}) => {
  const { t } = useTranslation();
  const [isGeneratedImagesPanelOpen, setIsGeneratedImagesPanelOpen] =
    useState(false);

  return (
    <div
      className="shrink-0 border-r border-glyph-invert-main flex flex-col overflow-hidden transition-[width] duration-300 ease-in-out"
      style={{
        width: isGeneratedImagesPanelOpen
          ? "var(--width-img2img-gen-img-panel)"
          : "48px"
      }}
    >
      <div className="flex items-center justify-between px-3 py-2">
        <Text
          variant="md"
          weight="medium"
          whiteSpace="nowrap"
          overflow="hidden"
          className={cn(
            "transition-opacity duration-300",
            isGeneratedImagesPanelOpen ? "opacity-100" : "opacity-0"
          )}
        >
          {t("titles.generated_images.label")}
        </Text>
        <IconActionButton
          icon={
            <Icon
              iconSet="16"
              iconName="chevron-right"
              className={cn(
                "transition-transform duration-300",
                isGeneratedImagesPanelOpen ? "rotate-180" : "rotate-0"
              )}
            />
          }
          variant="dark"
          onPress={() => setIsGeneratedImagesPanelOpen((isOpen) => !isOpen)}
          aria-label={t("actions.toggle_presets_list.label")}
        />
      </div>
      <div
        className={cn(
          "flex-1 min-h-0 overflow-y-auto scrollbar-custom px-5 py-4",
          !isGeneratedImagesPanelOpen && "hidden"
        )}
      >
        <ul className="flex flex-col">
          {resultClipsNewestFirst.map((resultClip) => (
            <li key={resultClip.id}>
              <ImageProjectPrototypeGeneratedImageRow
                resultClip={resultClip}
                onPress={() => onResultPress(resultClip.id)}
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
};
