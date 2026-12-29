export const UPLOAD_EXAMPLE_IMAGES_CHOICE = "Upload example images";

export const IS_GENRE_ASKED_BEFORE_A_NEW_SHORT = false;

export const SHORT_LENGTH_OPTION_KEYS = [
  "fifteenSeconds",
  "thirtySeconds",
  "sixtySeconds"
] as const;

export type ShortLengthOptionKey = (typeof SHORT_LENGTH_OPTION_KEYS)[number];

export const SHORT_LENGTH_SECONDS_BY_OPTION_KEY: Record<
  ShortLengthOptionKey,
  number
> = {
  fifteenSeconds: 15,
  thirtySeconds: 30,
  sixtySeconds: 60
};

export const TEAM_ONLY_SHORT_LENGTH_OPTION_KEYS: ShortLengthOptionKey[] = [
  "sixtySeconds"
];

export const DEFAULT_SHORT_LENGTH_OPTION_KEY: ShortLengthOptionKey =
  "thirtySeconds";
