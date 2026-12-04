export const measureImageUrlSize = (
  imageUrl: string
): Promise<[number, number]> =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      if (image.naturalWidth > 0 && image.naturalHeight > 0) {
        resolve([image.naturalWidth, image.naturalHeight]);
        return;
      }
      reject(new Error("Image has no intrinsic size"));
    };
    image.onerror = () => reject(new Error("Failed to load image"));
    image.src = imageUrl;
  });
