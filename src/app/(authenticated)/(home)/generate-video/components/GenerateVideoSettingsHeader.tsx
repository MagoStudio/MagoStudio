import { useDraftRenderOptions } from "@domains/renders/useDraftRenderOptions";
import { isCopiedRenderSettingsFromProjectType } from "@domains/renders/utils/isCopiedRenderSettingsFromProjectType";
import { TEXT_TO_VIDEO_PROJECT_TYPE } from "@domains/scriptProject/constants";
import { useIsRunmuxSafeModeOptOutAvailableForUser } from "@domains/scriptProject/useIsRunmuxSafeModeOptOutAvailableForUser";
import { CopyPasteButtonGroup } from "@home/components/CopyPasteButtonGroup";
import { SettingsEditorHeader } from "@home/components/VideoPreview/SettingsEditorHeader";
import { useClipboardMessage } from "@hooks/useClipboardMessage";
import { useCopyToClipboard } from "@hooks/useCopyToClipboard";
import { useCopiedRenderSettings } from "@hooks/userLocalStorage/useCopiedRenderSettings";
import { useRenderSettingsAtoms } from "@store/renderSettingsStore";
import { useAtomValue, useSetAtom } from "jotai";
import { useTranslation } from "react-i18next";

import { useAvailableGenerateVideoModels } from "../hooks/useAvailableGenerateVideoModels";
import { useGenerateVideoFormValues } from "../hooks/useGenerateVideoFormValues";
import { buildGenerateVideoRenderSettings } from "../utils/buildGenerateVideoRenderSettings";
import { readGenerateVideoClipboard } from "../utils/readGenerateVideoClipboard";
import {
  replaceGenerateVideoSourcesOfModel,
  selectGenerateVideoSourcesForModel
} from "../utils/selectGenerateVideoSourcesForModel";
import { writeGenerateVideoFormValuesToRenderSettings } from "../utils/writeGenerateVideoFormValuesToRenderSettings";

export const GenerateVideoSettingsHeader: React.FC = () => {
  const { t } = useTranslation();
  const { generateVideoFormValues } = useGenerateVideoFormValues();
  const { storageAtom, sourcesAtom } = useRenderSettingsAtoms();
  const sources = useAtomValue(sourcesAtom);
  const setSettings = useSetAtom(storageAtom);
  const mayDisableSafety = useIsRunmuxSafeModeOptOutAvailableForUser();
  const availableModels = useAvailableGenerateVideoModels();
  const { data: draftRenderOptions } = useDraftRenderOptions();
  const { copiedRenderSettings, setCopiedRenderSettings } =
    useCopiedRenderSettings();
  const copy = useCopyToClipboard();
  const paste = useClipboardMessage();

  async function copySettings() {
    const payload = {
      ...buildGenerateVideoRenderSettings(generateVideoFormValues, {
        isRunmuxSafeModeOptOutAvailableForUser: mayDisableSafety,
        draftRenderOptions
      }),
      ...(generateVideoFormValues.isDraftModeOn && { draft: true }),
      resolution: generateVideoFormValues.resolution,
      prompt: generateVideoFormValues.prompt,
      sources: selectGenerateVideoSourcesForModel(
        sources,
        generateVideoFormValues.model
      ),
      projectType: TEXT_TO_VIDEO_PROJECT_TYPE
    };
    setCopiedRenderSettings(payload);
    await copy.copyToClipboard(JSON.stringify(payload, null, 2));
  }

  async function pasteSettings() {
    try {
      const text = await navigator.clipboard?.readText?.().catch(() => "");
      const pastedRenderSettings: unknown = text
        ? JSON.parse(text)
        : copiedRenderSettings;
      const isPastedRenderSettingsUnreadable =
        typeof pastedRenderSettings !== "object" ||
        pastedRenderSettings === null ||
        Array.isArray(pastedRenderSettings);
      if (isPastedRenderSettingsUnreadable) {
        paste.showMessage(
          t("notifications.clipboard_is_empty.description"),
          "error"
        );
        return;
      }
      if (
        !isCopiedRenderSettingsFromProjectType(
          pastedRenderSettings,
          TEXT_TO_VIDEO_PROJECT_TYPE
        )
      ) {
        paste.showMessage(
          t(
            "notifications.paste_settings_from_another_project_type.description"
          ),
          "error"
        );
        return;
      }
      const { form, sources: pastedSources } = readGenerateVideoClipboard(
        pastedRenderSettings,
        mayDisableSafety
      );
      if (!availableModels.includes(form.model)) {
        paste.showMessage(t("generate_video_page.model_unavailable"), "error");
        return;
      }
      setSettings((current) => ({
        ...writeGenerateVideoFormValuesToRenderSettings(current, {
          ...generateVideoFormValues,
          ...form
        }),
        sources: replaceGenerateVideoSourcesOfModel(
          current.sources ?? sources,
          pastedSources,
          form.model
        )
      }));
      paste.showMessage(t("notifications.pasted.description"), "success");
    } catch {
      paste.showMessage(
        t("notifications.failed_to_paste_settings.description"),
        "error"
      );
    }
  }

  return (
    <SettingsEditorHeader>
      <CopyPasteButtonGroup
        handleCopySettings={copySettings}
        copyMessage={copy.message}
        resetCopyMessage={copy.resetMessage}
        handlePasteSettings={pasteSettings}
        pasteMessage={paste.message}
        resetPasteMessage={paste.resetMessage}
      />
    </SettingsEditorHeader>
  );
};
