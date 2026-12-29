const BYTES_IN_MEGABYTE = 1_000_000;
const SMALLEST_SHOWN_MEGABYTES = 0.1;

export const formatMegabytes = (fileSizeBytes: number) =>
  Math.max(fileSizeBytes / BYTES_IN_MEGABYTE, SMALLEST_SHOWN_MEGABYTES).toFixed(
    1
  );
