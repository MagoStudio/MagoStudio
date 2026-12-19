import "@config/i18n";
import { SocialMediaCreatorNewProjectButton } from "@home/social-media-creator/components/SocialMediaCreatorNewProjectButton";
import { SocialMediaCreatorShortsCardGrid } from "@home/social-media-creator/components/SocialMediaCreatorShortsCardGrid";
import { useCreateStoryProject } from "@home/social-media-creator/useCreateStoryProject";
import { createProjectDestinationRequestAtom } from "@store/atoms/createProjectDestinationRequestAtom";
import { newStoryDraftAtom } from "@store/atoms/newStoryDraftAtom";
import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor
} from "@testing-library/react";
import { createStore, Provider } from "jotai";
import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  showErrorToast: vi.fn(),
  push: vi.fn(),
  create: vi.fn(),
  localReady: false,
  cloudReady: false
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
  useSearchParams: () => new URLSearchParams("projectId=existing")
}));
vi.mock("@/platform/localDesktop", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/platform/localDesktop")>()),
  isLocalApp: true
}));
vi.mock("@domains/shorts/useShorts", () => ({
  useShorts: () => ({
    data: [{ project_id: "existing", name: "Existing", local: false }]
  })
}));
vi.mock("@domains/shorts/useShort", () => ({
  useShort: () => ({ data: undefined })
}));
vi.mock("@store/useToast", () => ({
  useToast: () => ({ showErrorToast: mocks.showErrorToast })
}));
vi.mock(
  "@app/components/LocalSetupWizard/hooks/useOpenLocalSetupWizard",
  () => ({ useOpenLocalSetupWizard: () => vi.fn() })
);
vi.mock("@domains/project/useCreateNewProject", () => ({
  useCreateNewProject: () => ({ createNewProject: mocks.create })
}));
vi.mock("@domains/scriptProject/useCreateScriptProject", () => ({
  useCreateScriptProject: () => ({
    createScriptProject: mocks.create,
    isCreatingScriptProject: false
  })
}));
vi.mock(
  "@home/components/dashboard/ProjectModal/useNewVideoProjectModal",
  () => ({
    useNewVideoProjectModal: () => ({
      newVideoProjectModal: null,
      openNewVideoProjectModal: vi.fn()
    })
  })
);
vi.mock("./hooks/useProjectCreationReadiness", () => ({
  useProjectCreationReadiness: () => ({
    isLocalProjectCreationReady: mocks.localReady,
    isCloudProjectCreationReady: mocks.cloudReady
  })
}));

import { CreateProjectDestinationDialogHost } from "./CreateProjectDestinationDialogHost";

afterEach(() => {
  mocks.localReady = mocks.cloudReady = false;
  vi.resetAllMocks();
  vi.unstubAllGlobals();
});
const openDialog = () => {
  vi.stubGlobal("mago", { account: { signOut: mocks.signOut } });
  const store = createStore();
  store.set(createProjectDestinationRequestAtom, "script_to_shots");
  render(
    <Provider store={store}>
      <CreateProjectDestinationDialogHost />
    </Provider>
  );
  return store;
};
describe("creation dialog cloud sign-in", () => {
  it("opens the Clerk entry screen directly by resetting the app mode", () => {
    mocks.signOut.mockResolvedValue(undefined);
    const store = openDialog();
    fireEvent.click(
      screen.getByRole("button", { name: "Sign in to Mago cloud" })
    );
    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(store.get(createProjectDestinationRequestAtom)).toBeNull();
  });
  it("reports a failed sign-in handoff", async () => {
    mocks.signOut.mockRejectedValue(new Error("Window rebuild failed"));
    openDialog();
    fireEvent.click(
      screen.getByRole("button", { name: "Sign in to Mago cloud" })
    );
    await waitFor(() =>
      expect(mocks.showErrorToast).toHaveBeenCalledWith({
        message: "Unable to open sign-in. Please try again."
      })
    );
  });
});

describe("Story project destinations", () => {
  const renderStoryActions = () => {
    const store = createStore();
    render(
      <Provider store={store}>
        <SocialMediaCreatorShortsCardGrid />
        <SocialMediaCreatorNewProjectButton />
        <CreateProjectDestinationDialogHost />
      </Provider>
    );
    return store;
  };

  it.each([
    ["social-media-creator-projects-create-project", "local"],
    ["social-media-creator-new-project", "cloud"]
  ])(
    "opens the shared picker from %s before starting a %s Story",
    (entry, origin) => {
      mocks.localReady = mocks.cloudReady = true;
      const store = renderStoryActions();
      fireEvent.click(screen.getByTestId(entry));
      expect(mocks.push).not.toHaveBeenCalled();
      expect(screen.getByText("New Mago Stories project")).toBeInTheDocument();
      fireEvent.click(
        screen.getByTestId("create-project-destination-" + origin)
      );
      expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
        "/social-media-creator/?origin=" + origin
      );
      expect(mocks.create).not.toHaveBeenCalled();
      expect(store.get(createProjectDestinationRequestAtom)).toBeNull();
    }
  );

  it("uses the same setup and sign-in requirements as other project types", () => {
    renderStoryActions();
    fireEvent.click(
      screen.getByTestId("social-media-creator-projects-create-project")
    );
    expect(
      screen.getByTestId("create-project-destination-local")
    ).toBeDisabled();
    expect(
      screen.getByTestId("create-project-destination-cloud")
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Sign in to Mago cloud" })
    ).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it.each(["local", "cloud"])(
    "chooses %s for a refused cloud rewrite",
    (origin) => {
      mocks.localReady = mocks.cloudReady = true;
      const store = renderStoryActions();
      const { result } = renderHook(useCreateStoryProject, {
        wrapper: ({ children }) => <Provider store={store}>{children}</Provider>
      });
      const restart = vi.fn();
      const draft = {
        messageText: "New ending",
        renderSettings: { render_aspect: "16:9" as const },
        promptOverrides: {}
      };
      act(() => result.current({ origin: "cloud", draft, restart }));
      expect(restart).not.toHaveBeenCalled();
      fireEvent.click(
        screen.getByTestId("create-project-destination-" + origin)
      );
      if (origin === "cloud") {
        expect(restart).toHaveBeenCalledOnce();
        expect(mocks.push).not.toHaveBeenCalled();
      } else {
        expect(restart).not.toHaveBeenCalled();
        const saved = store.get(newStoryDraftAtom);
        expect(saved).toMatchObject(draft);
        expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
          `/social-media-creator/?origin=local&draftId=${saved?.id}`
        );
      }
    }
  );

  it("opens existing Stories directly", () => {
    renderStoryActions();
    fireEvent.click(screen.getByTestId("social-media-creator-project-card"));
    expect(mocks.push).toHaveBeenCalledExactlyOnceWith(
      "/social-media-creator/?projectId=existing&origin=cloud"
    );
    expect(
      screen.queryByTestId("create-project-destination-dialog")
    ).toBeNull();
  });

  it("labels the Generate video destination dialog with its public title", () => {
    const store = createStore();
    store.set(createProjectDestinationRequestAtom, "text_to_video");
    render(
      <Provider store={store}>
        <CreateProjectDestinationDialogHost />
      </Provider>
    );
    expect(screen.getByText("New Generate video project")).toBeInTheDocument();
  });
});
