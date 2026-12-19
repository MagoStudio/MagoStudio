import { buildAgentActivityStatusLineTranslationKey } from "@domains/socialMediaCreator/utils/buildAgentActivityStatusLineTranslationKey";
import { ShownAgentActivity } from "@domains/socialMediaCreator/utils/recordAgentActivityInHistory";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useInterval } from "usehooks-ts";

import { SocialMediaCreatorAgentActivity } from "./SocialMediaCreatorAgentActivity";

type Props = {
  activity: ShownAgentActivity;
  activityStartedAt: number | null;
  runStartedAt: number | null;
};

const STATUS_LINE_TICK_MS = 1000;

export const SocialMediaCreatorTimedAgentActivity: React.FC<Props> = ({
  activity,
  activityStartedAt,
  runStartedAt
}) => {
  const { t } = useTranslation();
  const [mountedAt] = useState(() => Date.now());
  const [now, setNow] = useState(() => Date.now());
  useInterval(() => setNow(Date.now()), STATUS_LINE_TICK_MS);

  return (
    <SocialMediaCreatorAgentActivity
      label={t(
        buildAgentActivityStatusLineTranslationKey({
          activity,
          activityElapsedMs: now - (activityStartedAt ?? mountedAt)
        })
      )}
      runStartedAt={runStartedAt}
    />
  );
};
