import { expect, it } from "vitest";

import { LOCAL_MODEL_DEFINITIONS } from "../../../../../../../desktop/shared/localModelDefinitions";

import { LOCAL_MODEL_DOMAINS } from "./localModelDomains";

it("places every local model in exactly one family", () => {
  const modelsInDomains = LOCAL_MODEL_DOMAINS.flatMap((domain) =>
    domain.families.flatMap((family) => family.models)
  );
  expect(modelsInDomains.toSorted()).toEqual(
    LOCAL_MODEL_DEFINITIONS.map((definition) => definition.id).toSorted()
  );
});
