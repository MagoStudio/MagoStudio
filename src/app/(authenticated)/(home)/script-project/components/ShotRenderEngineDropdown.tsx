import { Dropdown } from "@components/Dropdown";
import {
  SHOT_RENDER_ENGINE_LABEL_KEY_BY_ENGINE,
  ShotRenderEngine
} from "@domains/scriptProject/constants";
import { listShotRenderEnginesAvailableForUser } from "@domains/scriptProject/utils/listShotRenderEnginesAvailableForUser";
import { useIsTeamMember } from "@hooks/userLocalStorage/useIsTeamMember";
import { useTranslation } from "react-i18next";

type Props = {
  shotEngine: ShotRenderEngine;
  isDisabled: boolean;
  onChange: (nextShotEngine: ShotRenderEngine) => void;
  testId?: string;
};

export const ShotRenderEngineDropdown: React.FC<Props> = ({
  shotEngine,
  isDisabled,
  onChange,
  testId
}) => {
  const { t } = useTranslation();
  const shotEnginesAvailableForUser = listShotRenderEnginesAvailableForUser({
    isTeamMember: useIsTeamMember(),
    selectedShotEngine: shotEngine
  });

  return (
    <Dropdown
      aria-label={t("script_project.shot_render_engine_input.label")}
      isDisabled={isDisabled}
      selectedKey={shotEngine}
      items={shotEnginesAvailableForUser.map((engine) => ({
        key: engine,
        label: t(SHOT_RENDER_ENGINE_LABEL_KEY_BY_ENGINE[engine])
      }))}
      onSelectionChange={(key) => {
        const nextShotEngine = shotEnginesAvailableForUser.find(
          (engine) => engine === key
        );
        if (nextShotEngine && nextShotEngine !== shotEngine)
          onChange(nextShotEngine);
      }}
      className="w-52"
      data-testid={testId}
    />
  );
};
