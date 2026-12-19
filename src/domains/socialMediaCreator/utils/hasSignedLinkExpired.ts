const CLOCK_DIFFERENCE_ALLOWANCE_MS = 60_000;
const MILLISECONDS_PER_SECOND = 1000;
const AMAZON_SIGNING_TIME_PATTERN =
  /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/;

const readSigningTimeMs = (amazonSigningTime: string): number | null => {
  const signingTimeParts = AMAZON_SIGNING_TIME_PATTERN.exec(amazonSigningTime);
  if (!signingTimeParts) return null;
  const [, year, month, day, hours, minutes, seconds] =
    signingTimeParts.map(Number);
  return Date.UTC(year!, month! - 1, day, hours, minutes, seconds);
};

export const hasSignedLinkExpired = ({
  signedUrl,
  nowMs
}: {
  signedUrl: string;
  nowMs: number;
}): boolean => {
  if (!URL.canParse(signedUrl)) return false;
  const linkParameters = new URL(signedUrl).searchParams;
  const amazonSigningTime = linkParameters.get("X-Amz-Date");
  const validForSeconds = Number(linkParameters.get("X-Amz-Expires"));
  if (!amazonSigningTime || !validForSeconds) return false;
  const signedAtMs = readSigningTimeMs(amazonSigningTime);
  if (signedAtMs === null) return false;
  const expiresAtMs = signedAtMs + validForSeconds * MILLISECONDS_PER_SECOND;
  return nowMs >= expiresAtMs - CLOCK_DIFFERENCE_ALLOWANCE_MS;
};
