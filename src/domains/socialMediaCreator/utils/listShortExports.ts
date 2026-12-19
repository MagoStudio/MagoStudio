import { Short, ShortExport } from "@schemas/short";

const NO_EXPORTS: ShortExport[] = [];

export const listShortExports = (short: Short | undefined): ShortExport[] => {
  if (!short) return NO_EXPORTS;
  if (short.exports) return short.exports;
  const finalVideoUrl = short.final?.url;
  if (!short.final || !finalVideoUrl) return NO_EXPORTS;
  return [
    {
      asset_id: short.final.asset_id,
      plan_id: null,
      variant: null,
      url: finalVideoUrl,
      thumbnail_url: null,
      message_id: null,
      created_at: null
    }
  ];
};
