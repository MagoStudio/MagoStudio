import { Text } from "@components/Text";

import {
  ChatImage,
  SocialMediaCreatorChatImageThumbnails
} from "./SocialMediaCreatorChatImageThumbnails";

type Props = {
  text: string;
  images: ChatImage[];
};

export const SocialMediaCreatorChatUserBubble: React.FC<Props> = ({
  text,
  images
}) => (
  <div className="flex w-full justify-end">
    <div className="flex max-w-[85%] flex-col gap-3 rounded-lg bg-element-primary p-2">
      {images.length > 0 && (
        <SocialMediaCreatorChatImageThumbnails images={images} />
      )}
      <Text
        component="span"
        variant="md"
        color="glyph-primary"
        whiteSpace="pre-line"
      >
        {text}
      </Text>
    </div>
  </div>
);
