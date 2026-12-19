import {
  ShortReportedRenderSettings,
  ShortRenderSettings
} from "@schemas/short";

export const listKnownReportedShortRenderSettings = (
  reportedRenderSettings: ShortReportedRenderSettings | undefined
): Partial<ShortRenderSettings> =>
  Object.fromEntries(
    Object.entries(reportedRenderSettings ?? {}).filter(
      ([, reportedValue]) => reportedValue !== undefined
    )
  );
