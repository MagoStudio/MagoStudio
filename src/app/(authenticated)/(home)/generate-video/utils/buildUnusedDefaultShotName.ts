export const buildUnusedDefaultShotName = ({
  existingShotNames,
  buildDefaultShotName
}: {
  existingShotNames: string[];
  buildDefaultShotName: (shotNumber: number) => string;
}): string => {
  const takenShotNames = new Set(existingShotNames);
  let shotNumber = existingShotNames.length + 1;
  while (takenShotNames.has(buildDefaultShotName(shotNumber))) {
    shotNumber += 1;
  }
  return buildDefaultShotName(shotNumber);
};
