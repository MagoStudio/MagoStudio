import { canBrowserShareVideoFiles } from "./canBrowserShareVideoFiles";
import { isApplePhoneOrTablet } from "./isApplePhoneOrTablet";

export const canDeviceSaveVideoToPhotosThroughShareSheet = (): boolean =>
  isApplePhoneOrTablet({
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints
  }) && canBrowserShareVideoFiles();
