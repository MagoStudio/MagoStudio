import type { ShortPromptOverrides, ShortRenderSettings } from "@schemas/short";
import { atom } from "jotai";

export type StoryDraft = {
  messageText: string;
  renderSettings: Partial<ShortRenderSettings>;
  promptOverrides: ShortPromptOverrides;
};

export const newStoryDraftAtom = atom<(StoryDraft & { id: string }) | null>(
  null
);
