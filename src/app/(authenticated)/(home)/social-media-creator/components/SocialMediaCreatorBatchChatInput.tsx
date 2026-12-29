import { GhostButton } from "@components/GhostButton";
import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Textarea } from "@components/Textarea";
import { cn } from "@utils";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { chatInputGlassButtonClassName } from "./chatInputGlassButtonClassName";
import { chatInputIconClassName } from "./chatInputIconClassName";
import {
  ChatImage,
  SocialMediaCreatorChatImageThumbnails
} from "./SocialMediaCreatorChatImageThumbnails";

const attachButtonAtImageLimitClassName = cn(
  "bg-element-primary-on-pic/14 text-glyph-primary-on-pic/50",
  "data-[hovered]:bg-element-primary-on-pic/14 data-[hovered]:text-glyph-primary-on-pic/50",
  "data-[pressed]:bg-element-primary-on-pic/14 data-[pressed]:text-glyph-primary-on-pic/50"
);

const MAX_IMAGES_WITHOUT_CLEAR_ALL = 3;

interface Props {
  textareaRef?: React.Ref<HTMLTextAreaElement>;
  value: string;
  isSending: boolean;
  isSubmitDisabled?: boolean;
  isInputWaitingForUser?: boolean;
  isAnswerIncomplete?: boolean;
  placeholder: string;
  attachedImages: ChatImage[];
  hasReachedAttachedImageLimit?: boolean;
  onAttachPressAtImageLimit?: () => void;
  controlsBesideAttachButton?: React.ReactNode;
  microphone?: { isListening: boolean; onToggle: () => void };
  onChange: (value: string) => void;
  onAttachImages: (files: File[]) => void;
  onRemoveImage: (imageId: string) => void;
  onRemoveAllImages: () => void;
  onSubmit: () => void;
}

export const SocialMediaCreatorBatchChatInput: React.FC<Props> = ({
  textareaRef,
  value,
  isSending,
  isSubmitDisabled = false,
  isInputWaitingForUser = false,
  isAnswerIncomplete = false,
  placeholder,
  attachedImages,
  hasReachedAttachedImageLimit = false,
  onAttachPressAtImageLimit,
  controlsBesideAttachButton,
  microphone,
  onChange,
  onAttachImages,
  onRemoveImage,
  onRemoveAllImages,
  onSubmit
}) => {
  const { t } = useTranslation();
  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const hasSomethingToSend =
    value.trim().length > 0 || attachedImages.length > 0;
  const isClearAllShown = attachedImages.length > MAX_IMAGES_WITHOUT_CLEAR_ALL;
  const doesAttachButtonExplainImageLimit =
    hasReachedAttachedImageLimit && onAttachPressAtImageLimit !== undefined;
  const isAttachButtonDisabled =
    isSending ||
    (hasReachedAttachedImageLimit && !doesAttachButtonExplainImageLimit);
  const canSubmit =
    !isSubmitDisabled &&
    !isSending &&
    hasSomethingToSend &&
    !isAnswerIncomplete;

  return (
    <div
      data-waiting-for-user={String(isInputWaitingForUser)}
      className={cn(
        "relative flex flex-col gap-3 rounded-xl border border-element-primary-on-pic/22 bg-element-primary-on-pic/14 px-3 pt-3 pb-2 backdrop-blur-md transition-colors focus-within:border-element-primary-on-pic/35",
        isInputWaitingForUser &&
          "animate-input-attention border-element-primary-on-pic/45 focus-within:border-element-primary-on-pic/45 motion-reduce:animate-none"
      )}
    >
      {attachedImages.length > 0 && (
        <div className="flex items-start justify-between gap-2">
          <SocialMediaCreatorChatImageThumbnails
            images={attachedImages}
            onRemoveImage={onRemoveImage}
          />
          {isClearAllShown && (
            <GhostButton
              data-testid="batch-chat-clear-all-images"
              className={cn(
                chatInputGlassButtonClassName,
                "-mt-1 -mr-1 shrink-0"
              )}
              isDisabled={isSending}
              onPress={onRemoveAllImages}
            >
              {t("social_media_creator.batch.clearAllImages.label")}
            </GhostButton>
          )}
        </div>
      )}
      <Textarea
        ref={textareaRef}
        data-testid="batch-chat-input"
        className="field-sizing-content h-auto min-h-10 max-h-64 rounded-none border-none bg-transparent p-0 text-md text-glyph-primary-on-pic placeholder:text-glyph-primary-on-pic/60 hover:text-glyph-primary-on-pic hover:outline-0 focus-visible:text-glyph-primary-on-pic focus-visible:outline-0 disabled:text-glyph-primary-on-pic/50 disabled:placeholder:text-glyph-primary-on-pic/40"
        placeholder={placeholder}
        value={value}
        disabled={isSending}
        onChange={(event) => onChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.shiftKey) return;
          event.preventDefault();
          if (canSubmit) onSubmit();
        }}
      />
      <div className="-mx-1 flex items-end justify-between gap-1">
        <div className="flex min-w-0 flex-wrap items-center gap-1">
          <GhostButton
            data-testid="batch-chat-attach-image"
            className={cn(
              chatInputGlassButtonClassName,
              doesAttachButtonExplainImageLimit &&
                attachButtonAtImageLimitClassName
            )}
            isDisabled={isAttachButtonDisabled}
            onPress={() => {
              if (doesAttachButtonExplainImageLimit) {
                onAttachPressAtImageLimit();
                return;
              }
              imageFileInputRef.current?.click();
            }}
          >
            {t("social_media_creator.batch.addReference.label")}
          </GhostButton>
          {controlsBesideAttachButton}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {microphone && (
            <IconActionButton
              data-testid="batch-chat-microphone"
              data-listening={String(microphone.isListening)}
              aria-label={
                microphone.isListening
                  ? t("social_media_creator.manual.microphone.stop")
                  : t("social_media_creator.manual.microphone.speak")
              }
              aria-pressed={microphone.isListening}
              icon={<Icon iconSet="16" iconName="microphone" />}
              className={cn(
                chatInputIconClassName,
                microphone.isListening &&
                  "animate-pulse text-glyph-error data-[hovered]:text-glyph-error"
              )}
              isDisabled={isSending}
              onPress={microphone.onToggle}
            />
          )}
          <IconActionButton
            data-testid="batch-chat-send"
            aria-label={t("social_media_creator.batch.send.label")}
            icon={<Icon iconSet="16" iconName="return" />}
            className={chatInputIconClassName}
            isDisabled={!canSubmit}
            onPress={onSubmit}
          />
        </div>
      </div>
      <input
        ref={imageFileInputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        data-testid="batch-chat-image-file-input"
        onChange={(event) => {
          onAttachImages(Array.from(event.target.files ?? []));
          event.target.value = "";
        }}
      />
    </div>
  );
};
