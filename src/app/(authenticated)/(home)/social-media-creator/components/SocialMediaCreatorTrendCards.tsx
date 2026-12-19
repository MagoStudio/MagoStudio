import { Text } from "@components/Text";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

const TREND_CARDS = [
  {
    trendCardKey: "first",
    videoSrc: "/social-media-creator/trends/trend-historical-influencers.mp4"
  },
  {
    trendCardKey: "second",
    videoSrc: "/social-media-creator/trends/trend-hp-ep2.mp4"
  },
  {
    trendCardKey: "third",
    videoSrc: "/social-media-creator/trends/trend-corn-and-tomato.mp4"
  }
] as const;

const TREND_VIDEO_FITS_CHAT_HEIGHT_CLASS_NAME =
  "max-h-[max(9rem,calc(100cqh-10rem))]";

type Props = {
  onChooseTrend: (trend: { trendTitle: string; trendPrompt: string }) => void;
};

export const SocialMediaCreatorTrendCards: React.FC<Props> = ({
  onChooseTrend
}) => {
  const { t, i18n } = useTranslation();

  return (
    <div data-testid="batch-chat-trend-cards" className="flex flex-col gap-2">
      <Text component="span" variant="xs" color="glyph-primary">
        {t("social_media_creator.trends.label")}
      </Text>
      <div className="grid grid-cols-3 gap-2">
        {TREND_CARDS.map(({ trendCardKey, videoSrc }) => {
          const trendTitleKey = `social_media_creator.trends.titles.${trendCardKey}`;
          const trendPromptKey = `social_media_creator.trends.prompts.${trendCardKey}`;
          const hasTrendTitle = i18n.exists(trendTitleKey);
          return (
            <button
              key={trendCardKey}
              type="button"
              data-testid={`batch-chat-trend-${trendCardKey}`}
              onClick={() =>
                onChooseTrend({
                  trendTitle: t(trendTitleKey),
                  trendPrompt: t(trendPromptKey)
                })
              }
              className="group flex cursor-pointer flex-col gap-1.5 text-left"
            >
              <video
                data-testid="batch-chat-trend-card"
                src={videoSrc}
                autoPlay
                muted
                loop
                playsInline
                className={cn(
                  "aspect-[9/16] w-full rounded-lg border border-glyph-invert-main bg-surface-primary object-cover transition-colors group-hover:border-glyph-stroke-2",
                  TREND_VIDEO_FITS_CHAT_HEIGHT_CLASS_NAME
                )}
              />
              {hasTrendTitle && (
                <Text
                  component="span"
                  variant="xs"
                  color="glyph-primary"
                  data-testid="batch-chat-trend-title"
                >
                  {t(trendTitleKey)}
                </Text>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
