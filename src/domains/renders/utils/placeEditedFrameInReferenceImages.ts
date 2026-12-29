import { SourceImage } from "@domains/renders/types";

type Params = {
  sourceImages: SourceImage[];
  editedFrameAssetId: string;
  referenceImageBudget: number | undefined;
};

export const placeEditedFrameInReferenceImages = ({
  sourceImages,
  editedFrameAssetId,
  referenceImageBudget
}: Params): SourceImage[] => {
  const editedFrameEntry: SourceImage = {
    asset_id: editedFrameAssetId,
    type: "reference_frame"
  };
  const referenceImages = sourceImages.filter(
    (entry) => entry.type === "reference_frame"
  );
  if (referenceImages.length === 0) return [editedFrameEntry, ...sourceImages];

  if (referenceImageBudget !== undefined) {
    const isEditedFrameAlreadyAttached = referenceImages.some(
      (entry) => entry.asset_id === editedFrameAssetId
    );
    if (isEditedFrameAlreadyAttached) return sourceImages;
    if (referenceImages.length < referenceImageBudget)
      return [...sourceImages, editedFrameEntry];
  }

  const [firstReferenceImage] = referenceImages;
  return sourceImages.map((entry) =>
    entry === firstReferenceImage ? editedFrameEntry : entry
  );
};
