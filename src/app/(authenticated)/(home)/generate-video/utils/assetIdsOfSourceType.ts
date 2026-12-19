import { RenderSource, RenderSourceType } from "@domains/renders/types";

export const assetIdsOfSourceType = (
  sources: RenderSource[],
  type: RenderSourceType
): string[] =>
  sources
    .filter((source) => source.type === type && source.asset_id.length > 0)
    .map((source) => source.asset_id);
