import { Input } from "@components/Input";
import { Text } from "@components/Text";
import { parseCrowdHeadcount } from "@domains/scriptProject/utils/parseCrowdHeadcount";
import {
  MAX_CROWD_HEADCOUNT,
  MAX_INDIVIDUALLY_DRAWN_HEADCOUNT,
  MIN_CROWD_HEADCOUNT
} from "@schemas/scriptProject";
import { useState } from "react";
import { useTranslation } from "react-i18next";

type Props = {
  token: string;
  headcount: number | null;
  estimatedHeadcount: number | null;
  isDisabled: boolean;
  onSave: (headcount: number | null) => void;
};

export const CrowdHeadcountField: React.FC<Props> = ({
  token,
  headcount,
  estimatedHeadcount,
  isDisabled,
  onSave
}) => {
  const { t } = useTranslation();
  const [draftText, setDraftText] = useState<string | null>(null);
  const text = draftText ?? String(headcount ?? "");
  const parsed = parseCrowdHeadcount(text);

  const commit = () => {
    if (!parsed.isValid) return;
    if (parsed.headcount === headcount) {
      setDraftText(null);
      return;
    }
    onSave(parsed.headcount);
  };
  if (draftText !== null && parsed.isValid && parsed.headcount === headcount)
    setDraftText(null);

  return (
    <label className="flex flex-col gap-1">
      <Text variant="xs" color="glyph-secondary">
        {t("script_project.crowd_headcount_input.label")}
      </Text>
      <Input
        className="w-32"
        inputMode="numeric"
        type="text"
        value={text}
        placeholder={
          estimatedHeadcount === null
            ? t("script_project.crowd_headcount_input.placeholder")
            : t("script_project.crowd_headcount_input.estimate_placeholder", {
                count: estimatedHeadcount
              })
        }
        disabled={isDisabled}
        severity={parsed.isValid ? undefined : "error"}
        onChange={(event) => setDraftText(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
        }}
        data-testid={`crowd-headcount-${token}`}
      />
      <Text
        variant="2xs"
        color={parsed.isValid ? "glyph-tertiary" : "glyph-error"}
      >
        {parsed.isValid
          ? t("script_project.crowd_headcount_input.hint", {
              max: MAX_INDIVIDUALLY_DRAWN_HEADCOUNT
            })
          : t("script_project.crowd_headcount_input.error", {
              min: MIN_CROWD_HEADCOUNT,
              max: MAX_CROWD_HEADCOUNT
            })}
      </Text>
    </label>
  );
};
