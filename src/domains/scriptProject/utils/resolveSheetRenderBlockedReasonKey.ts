export const resolveSheetRenderBlockedReasonKey = ({
  isUploadingReference
}: {
  isUploadingReference: boolean;
}): string | null => {
  if (isUploadingReference)
    return "script_project.render_blocked_reference_uploading.label";
  return null;
};
