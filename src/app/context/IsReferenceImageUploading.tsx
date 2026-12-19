import { createContext, useContext, ReactNode, useState } from "react";

interface IsReferenceImageUploadingContextType {
  isReferenceImageUploading: boolean;
  beginReferenceImageUpload: () => void;
  endReferenceImageUpload: () => void;
  setIsReferenceImageUploading: (isReferenceImageUploading: boolean) => void;
}

const IsReferenceImageUploadingContext = createContext<
  IsReferenceImageUploadingContextType | undefined
>(undefined);

export function IsReferenceImageUploadingProvider({
  children
}: {
  children: ReactNode;
}) {
  const [isReferenceImageUploading, setIsReferenceImageUploading] =
    useState(false);

  const [batches, setBatches] = useState(0);
  const value = {
    beginReferenceImageUpload: () => setBatches((n) => n + 1),
    endReferenceImageUpload: () => setBatches((n) => Math.max(0, n - 1)),
    isReferenceImageUploading: isReferenceImageUploading || batches > 0,
    setIsReferenceImageUploading
  };

  return (
    <IsReferenceImageUploadingContext.Provider value={value}>
      {children}
    </IsReferenceImageUploadingContext.Provider>
  );
}

export function useIsReferenceImageUploading() {
  const context = useContext(IsReferenceImageUploadingContext);
  if (context === undefined) {
    throw new Error(
      "useIsReferenceImageUploading must be used within a IsReferenceImageUploadingProvider"
    );
  }
  return context;
}
