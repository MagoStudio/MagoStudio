import { hasSignedLinkExpired } from "@domains/socialMediaCreator/utils/hasSignedLinkExpired";
import { useState } from "react";

const removeLinkSignature = (signedUrl: string | null) =>
  signedUrl?.split("?")[0] ?? null;

export const useSteadySignedLink = (latestSignedUrl: string | null) => {
  const [steadySignedUrl, setSteadySignedUrl] = useState(latestSignedUrl);
  const isDifferentFile =
    removeLinkSignature(steadySignedUrl) !==
    removeLinkSignature(latestSignedUrl);
  if (isDifferentFile) setSteadySignedUrl(latestSignedUrl);

  const takeLatestLinkWhenSteadyLinkExpired = () => {
    if (steadySignedUrl === null) return;
    const hasSteadyLinkExpired = hasSignedLinkExpired({
      signedUrl: steadySignedUrl,
      nowMs: Date.now()
    });
    if (hasSteadyLinkExpired) setSteadySignedUrl(latestSignedUrl);
  };

  return { steadySignedUrl, takeLatestLinkWhenSteadyLinkExpired };
};
