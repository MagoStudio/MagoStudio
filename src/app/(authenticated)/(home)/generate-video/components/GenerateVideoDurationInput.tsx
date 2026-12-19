import { SliderAndNumberInput } from "@home/components/renderSettingsComponents/SliderAndNumberInput";
import { useState } from "react";
import { useTranslation } from "react-i18next";

import { findGenerateVideoMaxSecondsForModel } from "../utils/findGenerateVideoMaxSecondsForModel";
import { findGenerateVideoMinSecondsForModel } from "../utils/findGenerateVideoMinSecondsForModel";
import {
  GENERATE_VIDEO_FORM_DEFAULT_VALUES,
  GenerateVideoFormValues
} from "../utils/generateVideoFormSchema";
import { parseTypedGenerateVideoDurationSeconds } from "../utils/parseTypedGenerateVideoDurationSeconds";

type Props = {
  model: GenerateVideoFormValues["model"];
  durationSeconds: number;
  onDurationSecondsChange: (durationSeconds: number) => void;
};

export const GenerateVideoDurationInput: React.FC<Props> = ({
  model,
  durationSeconds,
  onDurationSecondsChange
}) => {
  const { t } = useTranslation();
  const [
    typedDurationSecondsBelowModelMinimum,
    setTypedDurationSecondsBelowModelMinimum
  ] = useState<number>();
  const modelMaxDurationSeconds = findGenerateVideoMaxSecondsForModel(model);

  const changeDurationSeconds = (nextSeconds: number | undefined) => {
    if (nextSeconds === undefined) return;
    if (nextSeconds > modelMaxDurationSeconds) {
      setTypedDurationSecondsBelowModelMinimum(undefined);
      onDurationSecondsChange(modelMaxDurationSeconds);
      return;
    }
    const parsedDurationSeconds = parseTypedGenerateVideoDurationSeconds({
      typedSeconds: nextSeconds,
      model
    });
    if (parsedDurationSeconds === undefined) {
      setTypedDurationSecondsBelowModelMinimum(nextSeconds);
      return;
    }
    setTypedDurationSecondsBelowModelMinimum(undefined);
    onDurationSecondsChange(parsedDurationSeconds);
  };

  return (
    <SliderAndNumberInput
      key="durationSeconds"
      name="durationSeconds"
      label={t("generate_video_page.duration.label")}
      ariaLabel={t("generate_video_page.duration.label")}
      labelCaption=""
      tooltip=""
      value={typedDurationSecondsBelowModelMinimum ?? durationSeconds}
      defaultValue={GENERATE_VIDEO_FORM_DEFAULT_VALUES.durationSeconds}
      min={findGenerateVideoMinSecondsForModel(model)}
      max={modelMaxDurationSeconds}
      step={1}
      setValue={changeDurationSeconds}
      specificConfig={{ unit: t("generate_video_page.duration.unit") }}
    />
  );
};
