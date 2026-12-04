import { createContext } from "react";

export type FileUploadTracker = {
  trackFileUploadStarted: () => void;
  trackFileUploadFinished: () => void;
};

export const FileUploadTrackerContext = createContext<
  FileUploadTracker | undefined
>(undefined);
