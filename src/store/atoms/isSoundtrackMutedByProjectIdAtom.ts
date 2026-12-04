import { atom } from "jotai";

export const isSoundtrackMutedByProjectIdAtom = atom<Record<string, boolean>>(
  {}
);
