import { GhostButton } from "@components/GhostButton";
import { getTrackAssetData } from "@domains/track/utils/getTrackAssetData";
import { useIsTeamMember } from "@hooks/userLocalStorage";
import { Layer } from "@schemas/layer";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { useDraftExpired } from "../hooks/useDraftExpired";

import { FinalizeDraftModal } from "./FinalizeDraftModal";

type Props = {
  draftTrack: Layer;
};

export const FinalizeDraftButton: React.FC<Props> = ({ draftTrack }) => {
  const isTeamMember = useIsTeamMember();
  const { t } = useTranslation();
  const [isFinalizeDraftModalOpen, setIsFinalizeDraftModalOpen] =
    useState(false);

  const expired = useDraftExpired(
    getTrackAssetData(draftTrack)?.draft_expires_at
  );
  if (!isTeamMember || expired) return null;

  return (
    <>
      <GhostButton
        colorScheme="white"
        onPress={() => setIsFinalizeDraftModalOpen(true)}
        aria-label={t("generate_video_page.finalize_draft.button.ariaLabel", {
          trackName: draftTrack.name
        })}
      >
        {t("generate_video_page.finalize_draft.button.label")}
      </GhostButton>
      {isFinalizeDraftModalOpen && (
        <FinalizeDraftModal
          draftTrack={draftTrack}
          onClose={() => setIsFinalizeDraftModalOpen(false)}
        />
      )}
    </>
  );
};
