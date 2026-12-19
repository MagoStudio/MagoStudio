import { Icon } from "@components/Icon";
import { IconActionButton } from "@components/IconActionButton";
import { createPortal } from "react-dom";

type Props = {
  testId: string;
  downloadTestId: string;
  downloadAriaLabel: string;
  closeAriaLabel: string;
  isDownloading: boolean;
  onDownload: () => void;
  onClose: () => void;
  children: React.ReactNode;
};

export const SocialMediaCreatorFullWindowViewer: React.FC<Props> = ({
  testId,
  downloadTestId,
  downloadAriaLabel,
  closeAriaLabel,
  isDownloading,
  onDownload,
  onClose,
  children
}) =>
  createPortal(
    <div
      data-testid={testId}
      className="fixed inset-0 z-50 flex items-center justify-center bg-surface-primary p-6"
      onClick={onClose}
    >
      <div
        className="flex h-full max-w-full items-center justify-center"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        {children}
      </div>
      <div
        className="absolute top-4 left-4"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        <IconActionButton
          data-testid={downloadTestId}
          icon={<Icon iconSet="24" iconName="download" />}
          size="sm"
          variant="onImage"
          loading={isDownloading}
          onPress={onDownload}
          aria-label={downloadAriaLabel}
        />
      </div>
      <div
        className="absolute top-4 right-4"
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        <IconActionButton
          icon={<Icon iconSet="24" iconName="close" />}
          size="sm"
          variant="onImage"
          onPress={onClose}
          aria-label={closeAriaLabel}
        />
      </div>
    </div>,
    document.body
  );
