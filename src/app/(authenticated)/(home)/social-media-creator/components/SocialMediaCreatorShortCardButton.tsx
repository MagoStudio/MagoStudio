import { resolveProjectPreviewUrl } from "@domains/project/utils/resolveProjectPreviewUrl";
import { useShort } from "@domains/shorts/useShort";
import { pickShortCoverImageUrl } from "@domains/shorts/utils/pickShortCoverImageUrl";
import { ProjectCard } from "@home/components/dashboard/ProjectCard";
import { ShortListItem } from "@schemas/short";
import { cn } from "@utils";

type Props = {
  short: ShortListItem;
  onOpenShort: () => void;
};

export const SocialMediaCreatorShortCardButton: React.FC<Props> = ({
  short,
  onOpenShort
}) => {
  const { data: shortDetails } = useShort(short.project_id);
  const shortCoverImageUrl = pickShortCoverImageUrl(shortDetails);
  const isShowingPlaceholderCover = shortCoverImageUrl === null;

  return (
    <button
      type="button"
      data-testid="social-media-creator-project-card"
      className={cn(
        "appearance-none bg-transparent border-none p-0 m-0 text-left",
        isShowingPlaceholderCover && "[&_img]:grayscale"
      )}
      onClick={onOpenShort}
    >
      <ProjectCard
        title={short.name}
        origin={short.local ? "local" : "cloud"}
        image={resolveProjectPreviewUrl(short.project_id, shortCoverImageUrl)}
        date={short.updated_at ? new Date(short.updated_at) : undefined}
        subtitle=""
      />
    </button>
  );
};
