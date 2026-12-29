import { Text } from "@components/Text";
import { useGetImg2ImgRenderStatus } from "@home/components/Navbar/Img2ImgModalV2/hooks/useGetImg2ImgRenderStatus";
import type { Clip } from "@schemas/clip";

type Props = {
  resultClip: Clip;
  onPress: () => void;
};

export const ImageProjectPrototypeGeneratedImageRow: React.FC<Props> = ({
  resultClip,
  onPress
}) => {
  const { data: renderStatusResponse } = useGetImg2ImgRenderStatus({
    clipId: resultClip.id,
    cachedClip: resultClip
  });
  const thumbnailUrl =
    renderStatusResponse?.thumbnail_url ?? renderStatusResponse?.output_url;
  const resultPrompt = renderStatusResponse?.data?.settings?.prompt;
  const resultPromptText = typeof resultPrompt === "string" ? resultPrompt : "";

  return (
    <button
      type="button"
      className="flex w-full items-center gap-2 cursor-pointer hover:bg-surface-primary px-2 py-2 text-left"
      onClick={onPress}
    >
      {thumbnailUrl ? (
        <img
          src={thumbnailUrl}
          alt={resultPromptText}
          loading="lazy"
          className="h-6 w-10 shrink-0 rounded object-cover"
        />
      ) : (
        <div className="h-6 w-10 shrink-0 rounded bg-surface-background" />
      )}
      <Text
        component="span"
        variant="sm"
        color="glyph-secondary"
        className="overflow-hidden text-ellipsis whitespace-nowrap"
      >
        {resultPromptText}
      </Text>
    </button>
  );
};
