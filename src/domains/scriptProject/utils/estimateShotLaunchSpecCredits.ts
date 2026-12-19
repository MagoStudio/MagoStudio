import { BulkRendersRunShotLaunchSpec } from "@schemas/bulkRendersRun";
import { SheetGroup } from "@schemas/scriptProject";

import { countShotFrameRangeFrames } from "./countShotFrameRangeFrames";
import { estimateShotRenderCredits } from "./estimateShotRenderCredits";
import { isShotRenderEngine } from "./isShotRenderEngine";
import { isShotRenderEnginePlannedLikeSeedance2_5 } from "./isShotRenderEnginePlannedLikeSeedance2_5";
import { resolveShotReferenceImageSizes } from "./resolveShotReferenceImageSizes";
import { resolveShotRenderFrames } from "./resolveShotRenderFrames";

export const estimateShotLaunchSpecCredits = (
  shotLaunchSpec: BulkRendersRunShotLaunchSpec,
  sheetGroups: SheetGroup[]
): number | undefined => {
  const {
    engine: shotEngine,
    frame_range: launchedFrameRange,
    max_quality_retries: launchedMaxQualityRetries,
    prime: wasHappyWanPrimeSelectedAtLaunch
  } = shotLaunchSpec.settings;
  const [launchedWidth, launchedHeight] = shotLaunchSpec.output_size ?? [];
  if (
    !isShotRenderEngine(shotEngine) ||
    !launchedFrameRange ||
    launchedWidth === undefined ||
    launchedHeight === undefined
  ) {
    return undefined;
  }

  const launchedOutputSize: [number, number] = [launchedWidth, launchedHeight];
  const attemptsPerShot = isShotRenderEnginePlannedLikeSeedance2_5(shotEngine)
    ? 1
    : (launchedMaxQualityRetries ?? 0) + 1;
  const launchedReferences = Object.fromEntries(
    Object.entries(shotLaunchSpec.references).map(([group, assetIds]) => [
      group,
      assetIds.map((assetId) => ({ asset_id: assetId }))
    ])
  );

  return (
    attemptsPerShot *
    estimateShotRenderCredits({
      shotEngine,
      outputSize: launchedOutputSize,
      shotFrames: resolveShotRenderFrames({
        shotDurationSeconds: null,
        projectShotFrames: countShotFrameRangeFrames({
          frameRange: launchedFrameRange,
          shotEngine
        }),
        shotEngine
      }),
      referenceImageSizes: resolveShotReferenceImageSizes({
        shot: { references: launchedReferences },
        sheetGroups,
        outputSize: launchedOutputSize,
        isContinuationSent: shotLaunchSpec.sequential !== undefined
      }),
      isHappyWanPrimeSelected: wasHappyWanPrimeSelectedAtLaunch === true
    })
  );
};
