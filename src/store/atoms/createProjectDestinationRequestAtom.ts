import type { ProjectCreationTarget } from "@domains/project/projectCreationTarget";
import type { ProjectType } from "@schemas/scriptProject";
import { atom } from "jotai";

type StoryDestinationRequest = {
  type: "story";
  onSelect: (target: ProjectCreationTarget) => void;
};

export const createProjectDestinationRequestAtom = atom<
  ProjectType | StoryDestinationRequest | null
>(null);
