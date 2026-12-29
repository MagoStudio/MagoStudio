import type { LocalModelType } from "../../../../../../../desktop/shared/modelSettings";

export type LocalModelDomainId = "text" | "video" | "image";

export type LocalModelFamily = {
  id: "qwen" | "minimax" | "flux";
  label: string;
  models: LocalModelType[];
};

export type LocalModelDomain = {
  id: LocalModelDomainId;
  families: LocalModelFamily[];
};

export const LOCAL_MODEL_DOMAINS: LocalModelDomain[] = [
  {
    id: "text",
    families: [{ id: "qwen", label: "Qwen", models: ["text"] }]
  },
  {
    id: "video",
    families: [{ id: "minimax", label: "MiniMax", models: ["minimax"] }]
  },
  {
    id: "image",
    families: [
      { id: "flux", label: "FLUX", models: ["flux"] },
      { id: "qwen", label: "Qwen", models: ["qwen-image", "qwen-edit"] }
    ]
  }
];
