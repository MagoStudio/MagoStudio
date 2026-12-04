export const MAX_LOCAL_IMAGE_EDIT_INPUTS = 3;

export const assertLocalImageEditInputCount = (count: number) => {
  if (count > MAX_LOCAL_IMAGE_EDIT_INPUTS)
    throw new Error(
      `Local image edits support up to ${MAX_LOCAL_IMAGE_EDIT_INPUTS} input images including the source`
    );
};
