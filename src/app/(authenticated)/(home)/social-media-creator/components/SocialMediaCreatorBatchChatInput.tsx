import { GhostButton } from "@components/GhostButton";
import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { Textarea } from "@components/Textarea";
import { cn } from "@utils";
import { useRef } from "react";
import { useTranslation } from "react-i18next";

import { chatInputGreyButtonClassName } from "./chatInputGreyButtonClassName";
import {
  ChatImage,
  SocialMediaCreatorChatImageThumbnails
} from "./SocialMediaCreatorChatImageThumbnails";

interface Props {
  textareaRef?: React.Ref<HTMLTextAreaElement>;
  value: string;
  isSending: boolean;
  isSubmitDisabled?: boolean;
  isInputWaitingForUser?: boolean;
  placeholder: string;
  attachedImages: ChatImage[];
  controlsBesideAttachButton?: React.ReactNode;
  microphone?: { isListening: boolean; onToggle: () => void };
  onChange: (value: string) => void;
  onAttachImages: (files: File[]) => void;
  onRemoveImage: (imageId: string) => void;
  onSubmit: () => void;
}

export const SocialMediaCreatorBatchChatInput: React.FC<Props> = ({
  textareaRef,
  value,
  isSending,
  isSubmitDisabled = false,
  isInputWaitingForUser = false,
  placeholder,
  attachedImages,
  controlsBesideAttachButton,
  microphone,
  onChange,
  onAttachImages,
  onRemoveImage,
  onSubmit
}) => {
  const { t } = useTranslation();
  const imageFileInputRef = useRef<HTMLInputElement>(null);
  const hasSomethingToSend =
    value.trim().length > 0 || attachedImages.length > 0;
  const canSubmit = !isSubmitDisabled && !isSending && hasSomethingToSend;

  return (
    <div
      data-waiting-for-user={String(isInputWaitingForUser)}
      className={cn(
        "relative flex flex-col gap-3 rounded-xl border border-glyph-stroke bg-element-primary px-3 pt-3 pb-2 transition-colors focus-within:border-glyph-stroke-2",
        isInputWaitingForUser &&
          "animate-input-attention border-element-primary-on-pic/45 focus-within:border-element-primary-on-pic/45 motion-reduce:animate-none"
      )}
    >
      {attachedImages.length > 0 && (
        <SocialMediaCreatorChatImageThumbnails
          images={attachedImages}
          onRemoveImage={onRemoveImage}
        />
      )}
      <Textarea
        ref={textareaRef}
        data-testid="batch-chat-input"
        className="field-sizing-content h-auto min-h-10 max-h-64 rounded-none border-none bg-transparent p-0 text-md text-glyph-primary hover:outline-0 focus-visible:outline-0"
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
            className={chatInputGreyButtonClassName}
            isDisabled={isSending}
            onPress={() => imageFileInputRef.current?.click()}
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
