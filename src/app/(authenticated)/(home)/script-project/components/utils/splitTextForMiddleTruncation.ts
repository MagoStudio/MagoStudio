export const splitTextForMiddleTruncation = (
  text: string,
  keptEndCharacterCount: number
) => {
  const characters = Array.from(text);
  const textEndStartIndex = Math.max(
    0,
    characters.length - keptEndCharacterCount
  );
  return {
    textStart: characters.slice(0, textEndStartIndex).join(""),
    textEnd: characters.slice(textEndStartIndex).join("")
  };
};
