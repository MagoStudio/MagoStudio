export const readCssColorTokenValues = (colorTokenNames: string[]) => {
  const rootStyle = getComputedStyle(document.documentElement);
  return colorTokenNames.map((colorTokenName) =>
    rootStyle.getPropertyValue(`--color-${colorTokenName}`).trim()
  );
};
