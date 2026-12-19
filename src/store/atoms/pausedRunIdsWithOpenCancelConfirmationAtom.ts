import { atom } from "jotai";

export const pausedRunIdsWithOpenCancelConfirmationAtom = atom<
  ReadonlySet<string>
>(new Set<string>());
