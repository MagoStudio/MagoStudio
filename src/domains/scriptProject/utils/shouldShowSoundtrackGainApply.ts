import { CutExportWithSoundtrack } from "@schemas/scriptProject";

export const shouldShowSoundtrackGainApply = ({
  chosenGainDb,
  exportWithSoundtrack
}: {
  chosenGainDb: number;
  exportWithSoundtrack: CutExportWithSoundtrack | null | undefined;
}): boolean => {
  const hasMixedFile =
    !!exportWithSoundtrack?.url &&
    typeof exportWithSoundtrack.gain_db === "number";
  if (!hasMixedFile) return true;
  return exportWithSoundtrack.gain_db !== chosenGainDb;
};
