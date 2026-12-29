import { isHiddenMagoRenderEngine } from "@domains/renders/utils/isHiddenMagoRenderEngine";
import { createJSONStorage } from "jotai/utils";

import type { JotaiStorage } from "./createInMemoryStorage";

type StorageWithSelectedModel = { selectedModelName: string };

export const createLocalStorageWithoutHiddenMagoRenderEngines = <
  Value extends StorageWithSelectedModel
>(
  defaultValue: Value,
  replaceHiddenSelection: (savedValue: Value) => Value
): NonNullable<JotaiStorage<Value>> => {
  const localStorageAsJson = createJSONStorage<Value>(() => localStorage);

  const isSavedModelOnHiddenMagoRenderEngine = (savedValue: Value) =>
    isHiddenMagoRenderEngine(savedValue.selectedModelName) &&
    savedValue.selectedModelName !== defaultValue.selectedModelName;

  const withoutHiddenMagoRenderEngine = (savedValue: Value): Value =>
    isSavedModelOnHiddenMagoRenderEngine(savedValue)
      ? replaceHiddenSelection(savedValue)
      : savedValue;

  return {
    getItem: (key, initialValue) =>
      withoutHiddenMagoRenderEngine(
        localStorageAsJson.getItem(key, initialValue) as Value
      ),
    setItem: (key, value) => localStorageAsJson.setItem(key, value),
    removeItem: (key) => localStorageAsJson.removeItem(key),
    subscribe: (key, callback, initialValue) =>
      localStorageAsJson.subscribe?.(
        key,
        (savedValue) => callback(withoutHiddenMagoRenderEngine(savedValue)),
        initialValue
      ) ?? (() => undefined)
  };
};
