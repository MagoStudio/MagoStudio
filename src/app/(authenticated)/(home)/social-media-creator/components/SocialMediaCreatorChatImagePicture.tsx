import { ShortImage } from "@schemas/short";

import { ChatImage } from "./SocialMediaCreatorChatImageThumbnails";
import { SocialMediaCreatorOpenPictureButton } from "./SocialMediaCreatorOpenPictureButton";

type Props = {
  image: ShortImage;
  chatImage: ChatImage | undefined;
  onOpen: () => void;
};

export const SocialMediaCreatorChatImagePicture: React.FC<Props> = ({
  image,
  chatImage,
  onOpen
}) => (
  <div className="aspect-square w-14 shrink-0 overflow-hidden rounded-lg bg-element-primary">
    {chatImage?.imageUrl && (
      <SocialMediaCreatorOpenPictureButton
        pictureName={image.caption ?? chatImage.fileName}
        className="size-full"
        onOpen={onOpen}
      >
        <img
          src={chatImage.imageUrl}
          alt={image.caption ?? ""}
          className="size-full object-cover"
        />
      </SocialMediaCreatorOpenPictureButton>
    )}
  </div>
);
