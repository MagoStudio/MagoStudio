import "@config/i18n";
import { act, renderHook, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { useCancelPausedShotRunWithConfirmation } from "./useCancelPausedShotRunWithConfirmation";
import { useResumePausedShotRun } from "./useResumePausedShotRun";

const mocks = vi.hoisted(() => ({
  resume: vi.fn(),
  cancel: vi.fn(),
  progress: vi.fn(),
  showToast: vi.fn(),
  showErrorToast: vi.fn(),
  invalidateQueries: vi.fn(),
  amount: 0
}));
vi.mock("@domains/bulkRendersRun/useResumeBulkRendersRun", () => ({
  useResumeBulkRendersRun: () => ({ mutate: mocks.resume })
}));
vi.mock("@domains/bulkRendersRun/useCancelBulkRendersRun", () => ({
  useCancelBulkRendersRun: () => ({ mutateAsync: mocks.cancel })
}));
vi.mock("@domains/bulkRendersRun/fetchBulkRendersRunProgress", () => ({
  fetchBulkRendersRunProgress: mocks.progress
}));
vi.mock("@domains/bulkRendersRun/useIsBulkRendersRunCancelling", () => ({
  useIsBulkRendersRunCancelling: () => false
}));
vi.mock("@domains/bulkRendersRun/useIsBulkRendersRunResuming", () => ({
  useIsBulkRendersRunResuming: () => false
}));
vi.mock("@domains/payment/useBalance", () => ({
  useBalance: () => ({ data: { amount: mocks.amount } })
}));
vi.mock("@domains/renders/useHandleRenderSubmitError", () => ({
  useHandleRenderSubmitError: () => () => false
}));
vi.mock("@store/useToast", () => ({
  useToast: () => ({
    showToast: mocks.showToast,
    showErrorToast: mocks.showErrorToast,
    hideToast: vi.fn()
  })
}));
vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: mocks.invalidateQueries })
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

const run = { projectId: "project", pausedRunId: "paused" };
beforeEach(() => {
  vi.clearAllMocks();
  mocks.showToast.mockReturnValue("confirmation");
});
it("checks fresh progress before cancelling and retries the check after a failure", async () => {
  mocks.progress
    .mockRejectedValueOnce(new Error("Offline"))
    .mockResolvedValueOnce({ id: "paused", status: "RUNNING" });
  const { result } = renderHook(() =>
    useCancelPausedShotRunWithConfirmation({ ...run, pausedShotCountInRun: 1 })
  );
  act(() => result.current.requestCancelPausedShotRun());
  await act(async () => {
    await mocks.showToast.mock.calls[0][0].onSubmit();
  });
  expect(mocks.cancel).not.toHaveBeenCalled();
  await act(async () => {
    mocks.showErrorToast.mock.calls[0][0].onRetry();
  });
  await waitFor(() => expect(mocks.progress).toHaveBeenCalledTimes(2));
  expect(mocks.cancel).not.toHaveBeenCalled();
  expect(mocks.invalidateQueries).toHaveBeenCalledOnce();
});
it("cancels the confirmed run only when still paused", async () => {
  mocks.progress.mockResolvedValueOnce({ id: "paused", status: "PAUSED" });
  const { result } = renderHook(() =>
    useCancelPausedShotRunWithConfirmation({ ...run, pausedShotCountInRun: 2 })
  );
  act(() => result.current.requestCancelPausedShotRun());
  await act(async () => {
    await mocks.showToast.mock.calls[0][0].onSubmit();
  });
  expect(mocks.cancel).toHaveBeenCalledWith({
    projectId: "project",
    bulkRunId: "paused"
  });
});
it("resumes unpriced local work with a zero balance and retries the same request", () => {
  const { result } = renderHook(() =>
    useResumePausedShotRun({
      ...run,
      estimatedCreditsToFinishPausedRun: undefined
    })
  );
  result.current.resumePausedShotRun();
  const [request, callbacks] = mocks.resume.mock.calls[0];
  callbacks.onError(new Error("Offline"));
  mocks.showErrorToast.mock.calls[0][0].onRetry();
  expect(mocks.resume).toHaveBeenCalledTimes(2);
  expect(mocks.resume.mock.calls[1][0]).toEqual(request);
  expect(mocks.showToast).not.toHaveBeenCalled();
});
it("keeps the short-balance gate for paid runs", () => {
  const { result } = renderHook(() =>
    useResumePausedShotRun({ ...run, estimatedCreditsToFinishPausedRun: 5 })
  );
  result.current.resumePausedShotRun();
  expect(mocks.resume).not.toHaveBeenCalled();
  expect(mocks.showToast).toHaveBeenCalledOnce();
});
