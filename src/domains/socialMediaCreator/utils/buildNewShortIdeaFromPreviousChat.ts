export const buildNewShortIdeaFromPreviousChat = ({
  previousShortIdea,
  earlierChangeRequests,
  refusedChangeRequest,
  earlierChangesHeading,
  buildRefusedChangeLine
}: {
  previousShortIdea: string;
  earlierChangeRequests: string[];
  refusedChangeRequest: string;
  earlierChangesHeading: string;
  buildRefusedChangeLine: (refusedChangeRequest: string) => string;
}): string => {
  const earlierChangesToCarryOver = earlierChangeRequests
    .map((changeRequest) => changeRequest.trim())
    .filter(
      (changeRequest) =>
        changeRequest.length > 0 &&
        changeRequest !== refusedChangeRequest.trim()
    );
  const earlierChangesBlock =
    earlierChangesToCarryOver.length > 0
      ? [
          [
            earlierChangesHeading,
            ...earlierChangesToCarryOver.map(
              (changeRequest) => `- ${changeRequest}`
            )
          ].join("\n")
        ]
      : [];
  return [
    previousShortIdea,
    ...earlierChangesBlock,
    buildRefusedChangeLine(refusedChangeRequest)
  ].join("\n\n");
};
