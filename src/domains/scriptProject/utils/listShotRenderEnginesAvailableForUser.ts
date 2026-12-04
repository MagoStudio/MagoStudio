import {
  SELECTABLE_SHOT_RENDER_ENGINES,
  SelectableShotRenderEngine,
  ShotRenderEngine,
  TEAM_ONLY_SHOT_RENDER_ENGINES
} from "../constants";

export const listShotRenderEnginesAvailableForUser = ({
  isTeamMember,
  selectedShotEngine
}: {
  isTeamMember: boolean;
  selectedShotEngine: ShotRenderEngine;
}): SelectableShotRenderEngine[] =>
  SELECTABLE_SHOT_RENDER_ENGINES.filter(
    (engine) =>
      isTeamMember ||
      engine === selectedShotEngine ||
      !TEAM_ONLY_SHOT_RENDER_ENGINES.has(engine)
  );
