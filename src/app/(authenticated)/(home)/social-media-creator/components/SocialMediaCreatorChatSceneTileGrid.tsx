import { ShortSceneTile } from "@domains/socialMediaCreator/utils/buildShortSceneTiles";

import { SocialMediaCreatorChatSceneTile } from "./SocialMediaCreatorChatSceneTile";

type Props = {
  sceneTiles: ShortSceneTile[];
  isVideoRunInProgress: boolean;
};

export const SocialMediaCreatorChatSceneTileGrid: React.FC<Props> = ({
  sceneTiles,
  isVideoRunInProgress
}) => (
  <div
    data-testid="social-media-creator-chat-scene-tile-grid"
    className="grid grid-cols-4 gap-2"
  >
    {sceneTiles.map((sceneTile) => (
      <SocialMediaCreatorChatSceneTile
        key={sceneTile.sceneNumber}
        sceneNumber={sceneTile.sceneNumber}
        sceneRenderStatus={sceneTile.sceneRenderStatus}
        sceneVideoUrl={sceneTile.sceneVideoUrl}
        posterUrl={sceneTile.posterUrl}
        renderProgressPercent={sceneTile.renderProgressPercent}
        isVideoRunInProgress={isVideoRunInProgress}
      />
    ))}
  </div>
);
