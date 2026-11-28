import { Text } from "@components/Text";
import { useTranslation } from "react-i18next";

import type { ModelFileChoice } from "../../../../../../../desktop/shared/modelSettings";

const colors = {
  passed: "success",
  failed: "glyph-error",
  inconclusive: "glyph-warning",
  untested: "glyph-secondary"
} as const;

type Props =
  | { kind: "format"; outcome: ModelFileChoice["formatCheckOutcome"] }
  | { kind: "load"; outcome: ModelFileChoice["loadTestOutcome"] };

export const ModelFileCheckStatus = ({ kind, outcome }: Props) => {
  const { t } = useTranslation();
  return (
    <Text variant="xs" color={colors[outcome]}>
      {t(`modelSettings.${kind}Result.${outcome}`)}
    </Text>
  );
};
