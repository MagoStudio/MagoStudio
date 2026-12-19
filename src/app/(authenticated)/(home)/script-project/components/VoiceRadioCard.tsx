import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { LoadingIndicator } from "@components/LoadingIndicator";
import { Text } from "@components/Text";
import { cn } from "@utils";
import { Radio } from "react-aria-components";

type Props = {
  value: string;
  title: string;
  titleSuffix?: string;
  subtitle?: string;
  isChoosingVoice?: boolean;
  isPreviewPlaying: boolean;
  playPreviewAriaLabel: string;
  stopPreviewAriaLabel: string;
  onPlayPreview: () => void;
  onStopPreview: () => void;
  playPreviewButtonTestId?: string;
  "data-testid"?: string;
};

export const VoiceRadioCard = ({
  value,
  title,
  titleSuffix,
  subtitle,
  isChoosingVoice = false,
  isPreviewPlaying,
  playPreviewAriaLabel,
  stopPreviewAriaLabel,
  onPlayPreview,
  onStopPreview,
  playPreviewButtonTestId,
  "data-testid": testId
}: Props) => (
  <Radio
    value={value}
    className={({ isSelected, isHovered, isFocusVisible }) =>
      cn(
        "flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-2 outline-hidden transition-colors",
        isSelected
          ? "border-glyph-action-main bg-element-primary-active"
          : "border-element-primary bg-surface-secondary",
        isHovered && !isSelected && "bg-element-primary",
        isFocusVisible && "ring-1 ring-glyph-secondary ring-offset-1"
      )
    }
    data-testid={testId}
  >
    {({ isSelected }) => (
      <>
        {isChoosingVoice ? (
          <LoadingIndicator size="16" />
        ) : (
          <span
            className={cn(
              "flex size-[1.125rem] shrink-0 items-center justify-center rounded-full border",
              isSelected
                ? "border-transparent bg-element-tertiary-active"
                : "border-glyph-tertiary"
            )}
          >
            {isSelected && (
              <span className="size-1.5 rounded-full bg-glyph-primary" />
            )}
          </span>
        )}
        <span className="flex min-w-0 flex-col">
          <span className="flex min-w-0 items-baseline gap-1">
            <Text
              component="span"
              variant="xs"
              weight="semibold"
              className="min-w-0 truncate"
            >
              {title}
            </Text>
            {titleSuffix && (
              <Text
                component="span"
                variant="xs"
                color="glyph-tertiary"
                className="max-w-32 shrink-0 truncate"
                data-testid="voice-radio-card-title-suffix"
              >
                {titleSuffix}
              </Text>
            )}
          </span>
          {subtitle && (
            <Text variant="2xs" color="glyph-tertiary">
              {subtitle}
            </Text>
          )}
        </span>
        <span className="ml-auto shrink-0">
          <IconActionButton
            size="xs"
            variant="transparent"
            icon={
              <Icon
                iconSet="16"
                iconName={isPreviewPlaying ? "stop" : "volume-up"}
              />
            }
            aria-label={
              isPreviewPlaying ? stopPreviewAriaLabel : playPreviewAriaLabel
            }
            aria-pressed={isPreviewPlaying}
            onPress={isPreviewPlaying ? onStopPreview : onPlayPreview}
            data-testid={playPreviewButtonTestId}
          />
        </span>
      </>
    )}
  </Radio>
);
