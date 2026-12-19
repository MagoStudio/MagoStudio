import { screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { AppSidebar } from "./AppSidebar.local";

vi.mock("next/navigation", () => ({
  usePathname: () => "/generate-video/projects/",
  useSearchParams: () => new URLSearchParams(),
  useRouter: () => ({ push: vi.fn() })
}));
vi.mock("@platform/identity", () => import("@platform/localIdentity"));
vi.mock("@hooks/userLocalStorage/useIsTeamMember", () => ({
  useIsTeamMember: () => false
}));
vi.mock("@components/BulkRenderingPanel/BulkRenderingPanel", () => ({
  BulkRenderingPanel: () => null
}));
vi.mock("@components/QueuePanel/QueuePanel", () => ({
  QueuePanel: () => null
}));
vi.mock("@components/PlansPanel/PlansPanel", () => ({
  PlansPanel: () => null
}));
vi.mock("@home/components/Navbar/UserMenu", () => ({ UserMenu: () => null }));
vi.mock("./SidebarGlobalEntries", () => ({ SidebarGlobalEntries: () => null }));

it("keeps Generate video after the project links for non-team desktop users", () => {
  renderWithProviders(<AppSidebar />);
  const links = screen.getAllByRole("link");
  expect(links.slice(-5).map((link) => link.textContent)).toEqual([
    "Mago Stories",
    "Mago Director",
    "Video to Video",
    "Generate image",
    "Generate video"
  ]);
  expect(links.at(-1)).toHaveAttribute("href", "/generate-video/projects");
  expect(links.at(-1)).toHaveAttribute("aria-current", "page");
});
