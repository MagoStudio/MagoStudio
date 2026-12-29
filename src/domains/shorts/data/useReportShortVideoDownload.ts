import { useMutation } from "@tanstack/react-query";

import { postShortVideoDownload } from "../api/postShortVideoDownload";

export const useReportShortVideoDownload = () =>
  useMutation({
    mutationFn: postShortVideoDownload,
    onError: (error) =>
      console.warn("The saved video could not be reported:", error)
  });
