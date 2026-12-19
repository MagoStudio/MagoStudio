import { GhostButton } from "@components/GhostButton";
import { Text } from "@components/Text";
import { doesShortImageJobNameASubject } from "@domains/socialMediaCreator/utils/doesShortImageJobNameASubject";
import { pickShortStoryEntryName } from "@domains/socialMediaCreator/utils/pickShortStoryEntryName";
import { ShortImage, ShortImageJob } from "@schemas/short";
import { cn } from "@utils";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { chatButtonSizeClassName } from "./chatButtonSizeClassName";
import { getChatGlassButtonClassName } from "./getChatGlassButtonClassName";
import { SocialMediaCreatorChatImagePicture } from "./SocialMediaCreatorChatImagePicture";
import { SocialMediaCreatorChatImageQuestion } from "./SocialMediaCreatorChatImageQuestion";
import { ChatImage } from "./SocialMediaCreatorChatImageThumbnails";
import { SocialMediaCreatorPicturesFullWindowViewer } from "./SocialMediaCreatorPicturesFullWindowViewer";

type Props = {
  images: ShortImage[];
  chatImageByAssetId: Map<string, ChatImage>;
  imageBeingAskedAbout: ShortImage | null;
  imageQuestionNumber: number;
  imageQuestionCount: number;
  isDisabled: boolean;
  onAnswer: (image: ShortImage, chosenJob: ShortImageJob) => void;
  onWriteInstructions: () => void;
  onAskAgain: ((image: ShortImage) => void) | null;
};

export const SocialMediaCreatorChatImageJobs: React.FC<Props> = ({
  images,
  chatImageByAssetId,
  imageBeingAskedAbout,
  imageQuestionNumber,
  imageQuestionCount,
  isDisabled,
  onAnswer,
  onWriteInstructions,
  onAskAgain
}) => {
  const { t } = useTranslation();
  const [shownPictureId, setShownPictureId] = useState<string | null>(null);
  const openablePictures = images.flatMap((image) => {
    const chatImage = chatImageByAssetId.get(image.asset_id);
    return chatImage?.imageUrl
      ? [
          {
            pictureId: image.asset_id,
            name: image.caption ?? chatImage.fileName,
            url: chatImage.fullSizeImageUrl ?? chatImage.imageUrl,
            smallUrl: chatImage.imageUrl
          }
        ]
      : [];
  });
  const describeJob = (image: ShortImage, job: ShortImageJob) => {
    const jobLabel = t(`social_media_creator.manual.images.job.${job}`);
    return doesShortImageJobNameASubject(job) && image.subject
      ? t("social_media_creator.manual.images.forSubject", {
          job: jobLabel,
          subject: pickShortStoryEntryName(image.subject)
        })
      : jobLabel;
  };
  const renderPicture = (image: ShortImage) => (
    <SocialMediaCreatorChatImagePicture
      image={image}
      chatImage={chatImageByAssetId.get(image.asset_id)}
      onOpen={() => setShownPictureId(image.asset_id)}
    />
  );
  const renderAnswers = () => (
    <>
      <Text
        component="span"
        variant="sm"
        weight="semibold"
        color="glyph-primary"
      >
        {t("social_media_creator.manual.images.heading")}
      </Text>
      {images.map((image) => {
        const job = image.job ?? "idea_only";
        return (
          <div
            key={image.asset_id}
            data-testid="short-chat-image-job"
            className="flex items-center gap-3"
          >
            {renderPicture(image)}
            <div className="flex min-w-0 flex-1 flex-col items-start gap-1">
              <Text component="span" variant="sm" color="glyph-primary">
                {describeJob(image, job)}
              </Text>
              <Text component="span" variant="xs" color="glyph-secondary">
                {t(`social_media_creator.manual.images.jobHint.${job}`)}
              </Text>
            </div>
            {onAskAgain && (
              <GhostButton
                data-testid="short-chat-image-job-change"
                className={cn(
                  "shrink-0",
                  chatButtonSizeClassName,
                  getChatGlassButtonClassName({ isMainAction: false })
                )}
                isDisabled={isDisabled}
                onPress={() => onAskAgain(image)}
              >
                {t("social_media_creator.manual.images.change")}
              </GhostButton>
            )}
          </div>
        );
      })}
    </>
  );

  return (
    <div data-testid="short-chat-image-jobs" className="flex flex-col gap-3">
      {imageBeingAskedAbout ? (
        <SocialMediaCreatorChatImageQuestion
          key={imageBeingAskedAbout.asset_id}
          currentJob={imageBeingAskedAbout.job ?? "idea_only"}
          questionNumber={imageQuestionNumber}
          questionCount={imageQuestionCount}
          picture={renderPicture(imageBeingAskedAbout)}
          isDisabled={isDisabled}
          describeJob={(job) => describeJob(imageBeingAskedAbout, job)}
          onAnswer={(job) => onAnswer(imageBeingAskedAbout, job)}
          onWriteInstructions={onWriteInstructions}
        />
      ) : (
        renderAnswers()
      )}
      {shownPictureId !== null && (
        <SocialMediaCreatorPicturesFullWindowViewer
          pictures={openablePictures}
          shownPictureId={shownPictureId}
          onShowPicture={setShownPictureId}
          onClose={() => setShownPictureId(null)}
        />
      )}
    </div>
  );
};
