import path from "node:path";

import { app, ipcMain } from "electron";

import {
  IPC_CHANNELS,
  LOCAL_SCRIPT_TEXT_MODELS,
  LOCAL_TEXT_MODEL_PROVIDERS,
  LOCAL_VLM_BACKENDS,
  type ComfySettings,
  type ComfyStatus,
  type LocalScriptTextModel,
  type LocalTextModelProvider,
  type LocalVlmBackend
} from "../../shared/contracts";
import { ComfyLauncher } from "../comfy/ComfyLauncher";
import {
  comfyModelStatusCache,
  invalidateComfySetupProbeCaches,
  recordComfyAvailability,
  scriptSetupStatusCache
} from "../comfy/comfySetupProbeCaches";
import { normalizeComfyEndpoint } from "../comfy/normalizeComfyEndpoint";
import { readComfyRestartStatus } from "../comfy/readComfyRestartStatus";
import { restartComfy } from "../comfy/restartComfy";
import {
  isComfyRenderModelName,
  probeComfyRenderModel
} from "../imageRenders/comfyModelValidation";
import { ComfyQwenClient } from "../imageRenders/comfyQwenClient";
import { LibrarySettings } from "../librarySettings";
import {
  evaluateScriptSetup,
  probeScriptSetup
} from "../localSetup/probeScriptSetup";
import { addSetupDestinations } from "../localSetup/setupDestinations";
import { refreshModelHostIfLastSeenOffline } from "../modelSettings/modelRuntimeHooks";

import { requireTrustedSender } from "./trustedSender";

const check = async (settings: ComfySettings): Promise<ComfyStatus> => {
  const { endpoint } = settings;
  try {
    const normalized = normalizeComfyEndpoint(endpoint);
    await new ComfyQwenClient(normalized).validate();
    return {
      ...settings,
      endpoint: normalized,
      configured: true,
      available: true,
      message: null
    };
  } catch (error) {
    return {
      ...settings,
      configured: Boolean(endpoint.trim()),
      available: false,
      message: error instanceof Error ? error.message : "ComfyUI is unavailable"
    };
  }
};

const checkComfyAndRefreshCachesIfBackOnline = async (
  comfySettings: ComfySettings,
  savedEndpoint: string
): Promise<ComfyStatus> => {
  const status = await check(comfySettings);
  const { hasComfyComeOnline } = recordComfyAvailability(
    status.endpoint,
    status.available
  );
  const isCheckedEndpointTheSavedOne =
    status.endpoint === normalizeComfyEndpoint(savedEndpoint);
  if (hasComfyComeOnline && isCheckedEndpointTheSavedOne)
    void refreshModelHostIfLastSeenOffline(status.endpoint);
  return status;
};

const readComfySettings = async (
  settings: LibrarySettings
): Promise<ComfySettings> => ({
  endpoint: await settings.getComfyEndpoint(),
  vlmBackend: await settings.getVlmBackend(),
  scriptTextModel: await settings.getScriptTextModel(),
  textModelProvider: await settings.getTextModelProvider()
});

export const registerComfyHandlers = (settings: LibrarySettings): void => {
  const launcher = new ComfyLauncher(
    settings,
    path.join(app.getPath("userData"), "logs", "comfyui.log")
  );
  const restartTarget = async (requested?: unknown) => {
    if (requested !== undefined && typeof requested !== "string")
      throw new Error("Invalid ComfyUI endpoint");
    const saved = normalizeComfyEndpoint(await settings.getComfyEndpoint());
    const endpoint =
      requested === undefined ? saved : normalizeComfyEndpoint(requested);
    return {
      endpoint,
      useLocalLauncher:
        saved === endpoint && !launcher.isRunningForAnotherEndpoint(endpoint)
    };
  };
  ipcMain.handle(IPC_CHANNELS.comfyRestartStatus, async (event, requested) => {
    requireTrustedSender(event);
    const { endpoint, useLocalLauncher } = await restartTarget(requested);
    return readComfyRestartStatus({
      launcher: useLocalLauncher ? launcher : null,
      endpoint
    });
  });
  ipcMain.handle(IPC_CHANNELS.comfyRestart, async (event, requested) => {
    requireTrustedSender(event);
    invalidateComfySetupProbeCaches();
    await restartComfy({
      launcher,
      ...(await restartTarget(requested))
    });
  });
  ipcMain.handle(IPC_CHANNELS.comfyLaunch, async (event, options) => {
    requireTrustedSender(event);
    const restartUnresponsiveProcess =
      options &&
      typeof options === "object" &&
      "restartUnresponsiveProcess" in options &&
      options.restartUnresponsiveProcess === true;
    invalidateComfySetupProbeCaches();
    await launcher.launch({ restartUnresponsiveProcess });
  });
  ipcMain.handle(
    IPC_CHANNELS.comfyScriptSetupStatus,
    async (event, options) => {
      requireTrustedSender(event);
      const probeSettings = await readComfySettings(settings);
      if (options?.scriptTextModel !== undefined) {
        if (!LOCAL_SCRIPT_TEXT_MODELS.includes(options.scriptTextModel))
          throw new Error("Unknown local script text model");
        probeSettings.scriptTextModel = options.scriptTextModel;
      }
      if (options?.vlmBackend !== undefined) {
        if (!LOCAL_VLM_BACKENDS.includes(options.vlmBackend))
          throw new Error("Unknown local vision language model");
        probeSettings.vlmBackend = options.vlmBackend;
      }
      if (options?.debugMissing === true) {
        return addSetupDestinations(
          evaluateScriptSetup({}, probeSettings),
          null,
          null
        );
      }
      const endpoint = normalizeComfyEndpoint(
        options?.endpoint ?? (await settings.getComfyEndpoint())
      );
      const probeKey = JSON.stringify([
        endpoint,
        probeSettings.vlmBackend,
        probeSettings.scriptTextModel
      ]);
      const probe = () => probeScriptSetup(endpoint, probeSettings);
      const readCachedSetupWhileComfyResponds = async () => {
        const comfyStatus = await checkComfyAndRefreshCachesIfBackOnline(
          { ...probeSettings, endpoint },
          await settings.getComfyEndpoint()
        );
        if (!comfyStatus.available)
          throw new Error(comfyStatus.message ?? "ComfyUI is unavailable");
        return scriptSetupStatusCache.read(probeKey, probe);
      };
      const result =
        options?.forceRefresh === true
          ? await scriptSetupStatusCache.readFresh(probeKey, probe)
          : await readCachedSetupWhileComfyResponds();
      if (
        !options?.endpoint &&
        result.comfyRoot &&
        path.isAbsolute(result.comfyRoot) &&
        ["localhost", "127.0.0.1", "[::1]"].includes(new URL(endpoint).hostname)
      ) {
        await settings.setInferredComfyInstall(
          endpoint,
          path.dirname(result.comfyRoot)
        );
      }
      return result;
    }
  );
  ipcMain.handle(IPC_CHANNELS.comfyGet, async (event) => {
    requireTrustedSender(event);
    return readComfySettings(settings);
  });
  ipcMain.handle(IPC_CHANNELS.comfySave, async (event, value, options) => {
    requireTrustedSender(event);
    const payload = value && typeof value === "object" ? value : null;
    const endpoint = normalizeComfyEndpoint(
      payload && "endpoint" in payload ? String(payload.endpoint) : ""
    );
    const requestedBackend =
      payload && "vlmBackend" in payload ? payload.vlmBackend : undefined;
    const requestedScriptTextModel =
      payload && "scriptTextModel" in payload
        ? payload.scriptTextModel
        : undefined;
    if (
      typeof requestedBackend !== "string" ||
      !LOCAL_VLM_BACKENDS.includes(requestedBackend as LocalVlmBackend)
    )
      throw new Error("Unknown local vision language model");
    if (
      typeof requestedScriptTextModel !== "string" ||
      !LOCAL_SCRIPT_TEXT_MODELS.includes(
        requestedScriptTextModel as LocalScriptTextModel
      )
    )
      throw new Error("Unknown local script text model");
    // Optional, so a caller saving only the ComfyUI fields keeps the choice.
    const requestedTextModelProvider =
      payload && "textModelProvider" in payload
        ? payload.textModelProvider
        : undefined;
    if (
      requestedTextModelProvider !== undefined &&
      !LOCAL_TEXT_MODEL_PROVIDERS.includes(
        requestedTextModelProvider as LocalTextModelProvider
      )
    )
      throw new Error("Unknown text model provider");
    await settings.setComfyEndpoint(endpoint);
    await settings.setVlmBackend(requestedBackend as LocalVlmBackend);
    await settings.setScriptTextModel(
      requestedScriptTextModel as LocalScriptTextModel
    );
    if (requestedTextModelProvider !== undefined)
      await settings.setTextModelProvider(
        requestedTextModelProvider as LocalTextModelProvider
      );
    invalidateComfySetupProbeCaches();
    const launchPath = await launcher.getLaunchPath();
    const status = await check(await readComfySettings(settings));
    if (options?.completeSetupOnConnection === true && status.available)
      await settings.markLocalSetupCompleted();
    return {
      ...status,
      canLaunch: launchPath !== null,
      launchPath,
      launchedProcess: launcher.getLaunchedProcess()
    };
  });
  ipcMain.handle(IPC_CHANNELS.comfyCheck, async (event, endpoint) => {
    requireTrustedSender(event);
    if (endpoint !== undefined) {
      if (typeof endpoint !== "string")
        throw new Error("Invalid ComfyUI endpoint");
      return checkComfyAndRefreshCachesIfBackOnline(
        {
          ...(await readComfySettings(settings)),
          endpoint: normalizeComfyEndpoint(endpoint)
        },
        await settings.getComfyEndpoint()
      );
    }
    const launchPath = await launcher.getLaunchPath();
    const savedComfySettings = await readComfySettings(settings);
    return {
      ...(await checkComfyAndRefreshCachesIfBackOnline(
        savedComfySettings,
        savedComfySettings.endpoint
      )),
      canLaunch: launchPath !== null,
      launchPath,
      launchedProcess: launcher.getLaunchedProcess()
    };
  });
  ipcMain.handle(IPC_CHANNELS.comfyModelStatus, async (event, value) => {
    requireTrustedSender(event);
    const payload = value && typeof value === "object" ? value : null;
    const model = payload && "model" in payload ? payload.model : undefined;
    if (!isComfyRenderModelName(model))
      throw new Error("Unknown local ComfyUI model");
    const modelSettings =
      payload &&
      "settings" in payload &&
      payload.settings &&
      typeof payload.settings === "object"
        ? (payload.settings as Record<string, unknown>)
        : {};
    const isFreshProbeRequested =
      payload !== null &&
      "forceRefresh" in payload &&
      payload.forceRefresh === true;
    const endpoint = normalizeComfyEndpoint(await settings.getComfyEndpoint());
    const probeKey = JSON.stringify([endpoint, model, modelSettings]);
    const probe = () => probeComfyRenderModel(endpoint, model, modelSettings);
    if (isFreshProbeRequested)
      return comfyModelStatusCache.readFresh(probeKey, probe);
    const comfyStatus = await checkComfyAndRefreshCachesIfBackOnline(
      { ...(await readComfySettings(settings)), endpoint },
      endpoint
    );
    if (!comfyStatus.available)
      return {
        model,
        ready: false,
        missingNodes: [],
        missingModels: [],
        message: `Cannot validate the selected ComfyUI model: ${
          comfyStatus.message ?? "ComfyUI is unavailable"
        }`
      };
    return comfyModelStatusCache.read(probeKey, probe);
  });
};
