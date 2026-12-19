import { cn } from "@utils";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";

type Props = {
  pictureName: string;
  onOpen: () => void;
  className?: string;
  children: React.ReactNode;
};

export const SocialMediaCreatorOpenPictureButton: React.FC<Props> = ({
  pictureName,
  onOpen,
  className,
  children
}) => {
  const { t } = useTranslation();
  return (
    <Button
      data-testid="short-chat-open-picture"
      aria-label={t("social_media_creator.assetImageViewer.open.ariaLabel", {
        name: pictureName
      })}
      className={cn(
        "block cursor-zoom-in outline-hidden data-[focus-visible]:ring-2 data-[focus-visible]:ring-glyph-stroke-2",
        className
      )}
      onPress={onOpen}
    >
      {children}
    </Button>
  );
};
