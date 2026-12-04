import { ROUTES } from "@config/constants";

export const buildGenerateVideoProjectHref = ({
  projectId,
  shotId,
  selectedTakeId
}: {
  projectId: string;
  shotId: string;
  selectedTakeId?: string;
}): string => {
  const searchParams = new URLSearchParams({
    projectId,
    timelineId: shotId
  });
  if (selectedTakeId) {
    searchParams.set("selectedTrackIds", selectedTakeId);
  }
  return `${ROUTES.GENERATE_VIDEO}?${searchParams}`;
};
