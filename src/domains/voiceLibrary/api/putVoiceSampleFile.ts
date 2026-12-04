import axios from "axios";

export const putVoiceSampleFile = async ({
  uploadUrl,
  file,
  contentType
}: {
  uploadUrl: string;
  file: File;
  contentType: string;
}): Promise<void> => {
  await axios.put(uploadUrl, file, {
    headers: { "Content-Type": contentType }
  });
};
