import { Text } from "@components/Text";
import { cn } from "@utils";
import { useTranslation } from "react-i18next";

type TrendCard = {
  trendCardKey: string;
  videoSrc: string;
  isTrendAboutFriends?: boolean;
  friendPictureSrcs?: string[];
};

const TREND_CARDS: TrendCard[] = [
  {
    trendCardKey: "friendsInAChristmasMovie",
    videoSrc:
      "/social-media-creator/trends/trend-friends-in-a-christmas-movie.mp4",
    isTrendAboutFriends: true,
    friendPictureSrcs: [
      "/social-media-creator/trends/trend-friends-in-a-christmas-movie-first-friend.jpg",
      "/social-media-creator/trends/trend-friends-in-a-christmas-movie-second-friend.jpg"
    ]
  },
  {
    trendCardKey: "christmasRomanceManga",
    videoSrc: "/social-media-creator/trends/trend-hp-ep2.mp4"
  },
  {
    trendCardKey: "veggieSoapOpera",
    videoSrc: "/social-media-creator/trends/trend-corn-and-tomato.mp4"
  },
  {
    trendCardKey: "catMovieScenes",
    videoSrc: "/social-media-creator/trends/trend-movie-scenes-with-cats.mp4"
  },
  {
    trendCardKey: "historicalInfluencers",
    videoSrc: "/social-media-creator/trends/trend-historical-influencers.mp4"
  }
];

const TREND_VIDEO_FITS_CHAT_HEIGHT_CLASS_NAME =
  "max-h-[max(9rem,calc(100cqh-10rem))]";

const trendPictureClassName = cn(
  "aspect-[9/16] w-full rounded-lg bg-surface-primary object-cover ring-glyph-action-main transition-shadow group-hover:ring-2",
  TREND_VIDEO_FITS_CHAT_HEIGHT_CLASS_NAME
);

type Props = {
  onChooseTrend: (trend: {
    trendTitle: string;
    trendPrompt: string;
    isTrendAboutFriends: boolean;
  }) => void;
};

export const SocialMediaCreatorTrendCards: React.FC<Props> = ({
  onChooseTrend
}) => {
  const { t, i18n } = useTranslation();

  return (
    <div data-testid="batch-chat-trend-cards" className="flex flex-col gap-3">
      <Text component="span" variant="md" color="glyph-primary">
        {t("social_media_creator.trends.label")}
      </Text>
      <div className="-mx-3 -my-0.5 flex snap-x scroll-px-3 gap-2 overflow-x-auto px-3 py-0.5 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0 [&::-webkit-scrollbar]:hidden">
        {TREND_CARDS.map(
          ({
            trendCardKey,
            videoSrc,
            isTrendAboutFriends = false,
            friendPictureSrcs = []
          }) => {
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
                    trendPrompt: t(trendPromptKey),
                    isTrendAboutFriends
                  })
                }
                className="group flex w-[28%] shrink-0 cursor-pointer snap-start flex-col gap-1.5 text-left md:w-auto"
              >
                <div className="relative">
                  <video
                    data-testid="batch-chat-trend-card"
                    src={videoSrc}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className={trendPictureClassName}
                  />
                  {friendPictureSrcs.length > 0 && (
                    <div className="absolute bottom-1.5 left-1.5 flex gap-1">
                      {friendPictureSrcs.map((friendPictureSrc) => (
                        <img
                          key={friendPictureSrc}
                          src={friendPictureSrc}
                          alt=""
                          className="size-5 rounded border border-element-primary-on-pic/70 object-cover"
                        />
                      ))}
                    </div>
                  )}
                </div>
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
          }
        )}
      </div>
    </div>
  );
};
