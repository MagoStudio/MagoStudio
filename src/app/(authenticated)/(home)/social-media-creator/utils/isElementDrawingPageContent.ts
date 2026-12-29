const tagsAlwaysDrawingContent = new Set([
  "img",
  "video",
  "canvas",
  "svg",
  "input",
  "textarea",
  "select",
  "button",
  "a",
  "label"
]);

const interactiveOrGraphicAncestorSelector =
  "button, a, label, svg, [role='button'], [role='link'], [contenteditable='true']";

const transparentBackgroundColors = new Set([
  "rgba(0, 0, 0, 0)",
  "transparent"
]);

export const isElementDrawingPageContent = (element: Element) => {
  if (tagsAlwaysDrawingContent.has(element.tagName.toLowerCase())) return true;
  if (element.closest(interactiveOrGraphicAncestorSelector)) return true;

  const elementHasOwnText = Array.from(element.childNodes).some(
    (childNode) =>
      childNode.nodeType === Node.TEXT_NODE &&
      Boolean(childNode.textContent?.trim())
  );
  if (elementHasOwnText) return true;

  const elementStyle = getComputedStyle(element);
  const elementHasBackgroundImage = elementStyle.backgroundImage !== "none";
  const elementHasBackgroundColor = !transparentBackgroundColors.has(
    elementStyle.backgroundColor
  );
  return elementHasBackgroundImage || elementHasBackgroundColor;
};
