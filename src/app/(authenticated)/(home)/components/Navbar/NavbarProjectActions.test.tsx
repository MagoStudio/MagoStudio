import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";

import { NavbarProjectActions } from "./NavbarProjectActions";

const fixture = vi.hoisted(() => ({
  id: "first",
  origin: undefined as "local" | "cloud" | undefined,
  route: "/project/",
  team: false,
  fetchStats: vi.fn(),
  addVideo: vi.fn()
}));
vi.mock("next/navigation", () => ({ usePathname: () => fixture.route }));
vi.mock("@domains/project/useSelectedProjectId", () => ({
  useSelectedProjectId: () => fixture.id
}));
vi.mock("@domains/project/useProject", () => ({
  useProject: () => ({
    data: fixture.origin && { id: fixture.id, origin: fixture.origin }
  })
}));
vi.mock("@hooks/useAddVideo", () => ({
  useAddVideo: () => ({ triggerAddVideo: fixture.addVideo })
}));
vi.mock("@hooks/userLocalStorage/useIsTeamMember", () => ({
  useIsTeamMember: () => fixture.team
}));
vi.mock("@domains/project/api/fetchProjectStats", () => ({
  fetchProjectStats: fixture.fetchStats
}));
vi.mock("react-i18next", () => ({
  useTranslation: () => ({ t: (key: string) => key })
}));

const statsButton = { name: "titles.project_stats.label" };
const setup = () => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  return render(<NavbarProjectActions />, {
    wrapper: ({ children }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    )
  });
};

beforeEach(() => {
  Object.assign(fixture, {
    id: "first",
    origin: undefined,
    route: "/project/",
    team: false
  });
  fixture.fetchStats
    .mockReset()
    .mockResolvedValue({ total: { total_amount_of_renders: 0 } });
  fixture.addVideo.mockClear();
});

it("resolves origin, fetches on open, and closes the old project on navigation", async () => {
  const { rerender } = setup();
  expect(screen.queryByRole("button", statsButton)).toBeNull();
  fixture.origin = "local";
  rerender(<NavbarProjectActions />);
  expect(fixture.fetchStats).not.toHaveBeenCalled();
  fixture.fetchStats.mockResolvedValueOnce({
    total: { total_amount_of_renders: 0 },
    video: { name: "First render", success: true }
  });
  fireEvent.click(screen.getByRole("button", statsButton));
  expect(await screen.findByText("First render")).toBeVisible();
  expect(fixture.fetchStats).toHaveBeenCalledWith("first", "local");
  fixture.id = "second";
  rerender(<NavbarProjectActions />);
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.click(screen.getByRole("button", statsButton));
  expect(
    await screen.findByText("notifications.no_stats_available.description")
  ).toBeVisible();
  expect(screen.queryByText("First render")).toBeNull();
  expect(fixture.fetchStats).toHaveBeenCalledWith("second", "local");
});

it("shows cloud stats for team members on the project timeline", async () => {
  Object.assign(fixture, { origin: "cloud", route: "/project-timeline/" });
  const { rerender } = setup();
  expect(screen.queryByRole("button", statsButton)).toBeNull();
  fireEvent.click(
    screen.getByRole("button", { name: "actions.add_video.label" })
  );
  expect(fixture.addVideo).toHaveBeenCalledOnce();
  fixture.team = true;
  fixture.fetchStats.mockRejectedValue(new Error("offline"));
  rerender(<NavbarProjectActions />);
  fireEvent.click(screen.getByRole("button", statsButton));
  await waitFor(() =>
    expect(screen.getByRole("alert")).toHaveTextContent(
      "notifications.project_stats_failed.description"
    )
  );
  expect(fixture.fetchStats).toHaveBeenCalledWith("first", "cloud");
});
