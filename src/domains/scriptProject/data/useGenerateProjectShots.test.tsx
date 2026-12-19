import { ShotGenerateResultSchema } from "@schemas/scriptProject";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react";
import { ReactNode } from "react";
import { expect, test, vi } from "vitest";

import { postGenerateProjectShots } from "../api/postGenerateProjectShots";

import { useGenerateProjectShots } from "./useGenerateProjectShots";

vi.mock("../api/postGenerateProjectShots");

test("tracks both Scene render runs when the second request finishes first", async () => {
  const firstRun = ShotGenerateResultSchema.parse({ plan_id: "first-plan" });
  const secondRun = ShotGenerateResultSchema.parse({ plan_id: "second-plan" });
  const firstResponse = Promise.withResolvers<typeof firstRun>();
  const secondResponse = Promise.withResolvers<typeof secondRun>();
  vi.mocked(postGenerateProjectShots)
    .mockReturnValueOnce(firstResponse.promise)
    .mockReturnValueOnce(secondResponse.promise);

  const onSuccess = vi.fn();
  const client = new QueryClient();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  const { result } = renderHook(
    () => useGenerateProjectShots({ onSuccess, onError: vi.fn() }),
    { wrapper }
  );
  const request = { projectId: "script-project", isDryRun: false };
  await act(async () => {
    result.current.mutate({ ...request, timelineIds: ["first-scene"] });
    result.current.mutate({ ...request, timelineIds: ["second-scene"] });
  });

  await act(async () => {
    secondResponse.resolve(secondRun);
  });
  expect(onSuccess).toHaveBeenCalledExactlyOnceWith(secondRun);

  await act(async () => {
    firstResponse.resolve(firstRun);
  });
  expect(onSuccess.mock.calls).toEqual([[secondRun], [firstRun]]);
});
