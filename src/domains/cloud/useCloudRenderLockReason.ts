import {
  type MagoCloudUnavailableReason,
  useMagoCloudUnavailableReason
} from "./useMagoCloudUnavailableReason";

export const useCloudRenderLockReason = ({
  isRenderedInMagoCloud
}: {
  isRenderedInMagoCloud: boolean;
}): MagoCloudUnavailableReason | null => {
  const magoCloudUnavailableReason = useMagoCloudUnavailableReason();
  return isRenderedInMagoCloud ? magoCloudUnavailableReason : null;
};
