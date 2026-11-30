export const modelBasename = (filename: string) =>
  filename.split(/[\\/]/).at(-1)!;

export const findFilenameIgnoringCase = (
  filenames: readonly string[],
  wantedFilename: string
): string | undefined => {
  const normalize = (name: string) => name.replaceAll("\\", "/").toLowerCase();
  const wanted = normalize(wantedFilename);
  const exact =
    filenames.find((name) => name === wantedFilename) ??
    filenames.find((name) => normalize(name) === wanted);
  if (exact || wanted.includes("/")) return exact;
  // Use a stable order when multiple subfolders contain the default filename.
  return filenames
    .filter(
      (name) =>
        modelBasename(name).toLowerCase() === wanted &&
        !/^[\\/]|^[a-z]:|(?:^|[\\/])\.\.(?:[\\/]|$)/i.test(name)
    )
    .sort()[0];
};
