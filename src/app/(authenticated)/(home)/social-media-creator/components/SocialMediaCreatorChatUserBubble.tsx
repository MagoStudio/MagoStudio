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
    <div className="flex max-w-[85%] flex-col gap-2.5 rounded-2xl rounded-br-sm border border-element-primary-on-pic/10 bg-glyph-invert-main/42 px-3.5 py-2.5 backdrop-blur-md">
      {images.length > 0 && (
        <SocialMediaCreatorChatImageThumbnails images={images} />
      )}
      <Text
        component="span"
        variant="md"
        color="glyph-primary-on-pic"
        whiteSpace="pre-line"
      >
        {text}
      </Text>
    </div>
  </div>
);
