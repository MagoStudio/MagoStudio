import { API_URL } from "@/lib/backend-api-client";

export const getAmplitudeAutocaptureOptions = () => ({
  attribution: true,
  fileDownloads: true,
  formInteractions: true,
  pageViews: true,
  sessions: true,
  elementInteractions: true,
  networkTracking: {
    captureRules: [{ hosts: [new URL(API_URL).hostname] }]
  },
  webVitals: true,
  frustrationInteractions: true
});
