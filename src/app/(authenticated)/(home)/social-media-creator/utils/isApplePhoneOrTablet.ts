const APPLE_PHONE_OR_OLDER_TABLET_USER_AGENT = /iPhone|iPad|iPod/;

export const isApplePhoneOrTablet = ({
  userAgent,
  maxTouchPoints
}: {
  userAgent: string;
  maxTouchPoints: number;
}): boolean => {
  const isIPadReportingAsMac =
    userAgent.includes("Macintosh") && maxTouchPoints > 1;
  return (
    APPLE_PHONE_OR_OLDER_TABLET_USER_AGENT.test(userAgent) ||
    isIPadReportingAsMac
  );
};
