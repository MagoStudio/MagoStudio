import { useRef } from "react";

import { FileUploadTrackerContext } from "./FileUploadTrackerContext";

type Props = {
  onIsAnyFileUploadingChange: (isAnyFileUploading: boolean) => void;
  children: React.ReactNode;
};

export const FileUploadTrackerProvider: React.FC<Props> = ({
  onIsAnyFileUploadingChange,
  children
}) => {
  const uploadsInProgressCount = useRef(0);

  const fileUploadTracker = {
    trackFileUploadStarted: () => {
      uploadsInProgressCount.current += 1;
      onIsAnyFileUploadingChange(true);
    },
    trackFileUploadFinished: () => {
      uploadsInProgressCount.current = Math.max(
        0,
        uploadsInProgressCount.current - 1
      );
      onIsAnyFileUploadingChange(uploadsInProgressCount.current > 0);
    }
  };

  return (
    <FileUploadTrackerContext.Provider value={fileUploadTracker}>
      {children}
    </FileUploadTrackerContext.Provider>
  );
};
