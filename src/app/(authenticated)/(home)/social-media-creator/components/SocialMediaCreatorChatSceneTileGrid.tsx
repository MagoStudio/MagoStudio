import { ShortSceneTile } from "@domains/socialMediaCreator/utils/buildShortSceneTiles";

import { SocialMediaCreatorChatSceneTile } from "./SocialMediaCreatorChatSceneTile";

type Props = {
  sceneTiles: ShortSceneTile[];
};

export const SocialMediaCreatorChatSceneTileGrid: React.FC<Props> = ({
  sceneTiles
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
      />
    ))}
  </div>
);
