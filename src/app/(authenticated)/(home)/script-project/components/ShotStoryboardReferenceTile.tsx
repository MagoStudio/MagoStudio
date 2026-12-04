import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { ImageThumbnail } from "@components/ImageThumbnail";
import { Text } from "@components/Text";
import { useCachedOrProxiedImageUrl } from "@domains/asset/useCachedOrProxiedImageUrl";
import { useTranslation } from "react-i18next";

type Props = {
  storyboardImageUrl: string;
  storyboardImageAssetId: string | undefined;
  isBusy: boolean;
  onRemove: () => void;
  testId: string;
};

export const ShotStoryboardReferenceTile: React.FC<Props> = ({
  storyboardImageUrl,
  storyboardImageAssetId,
  isBusy,
  onRemove,
  testId
}) => {
  const { t } = useTranslation();
  const storyboardLabel = t("script_project.storyboard_version_badge.label");
  const readableStoryboardImageUrl = useCachedOrProxiedImageUrl(
    storyboardImageUrl,
    storyboardImageAssetId
  );

  return (
    <div
      data-testid={testId}
      className="group relative h-[50px] w-full overflow-hidden rounded bg-element-primary"
    >
      <ImageThumbnail
        src={readableStoryboardImageUrl}
        srcThumbnail={readableStoryboardImageUrl}
        name={storyboardLabel}
        alt={storyboardLabel}
        zoomOnImageClick={{
          ariaLabel: t("script_project.zoom_reference_button.ariaLabel", {
            name: storyboardLabel
          })
        }}
        classNames={{
          root: "h-full w-full rounded border-transparent hover:border-transparent",
          controlsContainer: "hidden"
        }}
      />
      <div className="absolute right-1 top-1 flex opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
        <IconActionButton
          aria-label={t("script_project.remove_storyboard_button.ariaLabel")}
          icon={<Icon iconSet="16" iconName="delete" />}
          variant="onImage"
          size="xs"
          isDisabled={isBusy}
          onPress={onRemove}
          data-testid={`${testId}-remove`}
        />
      </div>
      <Text
        variant="2xs"
        color="glyph-primary-on-pic"
        className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-surface-on-image-opacity-80 px-1"
      >
        {storyboardLabel}
      </Text>
    </div>
  );
};
