import { ROUTES } from "@config/constants";
import type { ProjectCreationTarget } from "@domains/project/projectCreationTarget";
import { createProjectDestinationRequestAtom } from "@store/atoms/createProjectDestinationRequestAtom";
import {
  newStoryDraftAtom,
  type StoryDraft
} from "@store/atoms/newStoryDraftAtom";
import { useSetAtom } from "jotai";
import { useRouter } from "next/navigation";

import { isLocalApp } from "@/platform/localDesktop";

type PreviousStory = {
  origin: ProjectCreationTarget;
  draft: StoryDraft;
  restart: () => void;
};

export const useCreateStoryProject = () => {
  const requestDestination = useSetAtom(createProjectDestinationRequestAtom);
  const setDraft = useSetAtom(newStoryDraftAtom);
  const router = useRouter();

  return (previous?: PreviousStory) => {
    if (!isLocalApp) {
      if (previous) previous.restart();
      else router.push(ROUTES.SOCIAL_MEDIA_CREATOR);
      return;
    }

    requestDestination({
      type: "story",
      onSelect: (origin) => {
        if (previous?.origin === origin) {
          previous.restart();
          return;
        }
        const query = new URLSearchParams({ origin });
        if (previous) {
          const id = crypto.randomUUID();
          setDraft({ ...previous.draft, id });
          query.set("draftId", id);
        } else setDraft(null);
        router.push(`${ROUTES.SOCIAL_MEDIA_CREATOR}?${query}`);
      }
    });
  };
};
