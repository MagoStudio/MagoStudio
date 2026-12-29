import {
  findFilenameIgnoringCase,
  modelBasename
} from "../../shared/findFilenameIgnoringCase";
import { LOCAL_MODEL_DEFINITIONS } from "../../shared/localModelDefinitions";
import { LOCAL_MODEL_BUNDLES } from "../../shared/localModelManifest";
import { MINIMAX_H3_BRIDGED_ENCODER_FILENAME } from "../../shared/minimaxH3EncoderBridge";
import { MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_MODEL_FILE } from "../localSetup/minimaxH3EncoderBridgeAdapterModelFile";
import type { ModelFile } from "../localSetup/probeScriptSetup";

import { prepareModelRequirements } from "./prepareModelRequirements";

export const prepareSetupModelFiles = async (
  endpoint: string,
  files: ModelFile[],
  nodes: string[]
) => {
  const prepared = await prepareModelRequirements(
    endpoint,
    {
      nodes,
      files: files.map((file) => ({
        node: file.node,
        input: file.input,
        filename: file.name
      }))
    },
    true
  );
  const configuredFiles = files.map((file, index): ModelFile => {
    const selected = prepared.files[index];
    if (file.name === selected.filename && file.node === selected.node)
      return file;
    if (
      file.node === selected.node &&
      findFilenameIgnoringCase([selected.filename], file.name)
    )
      return { ...file, inventoryFilename: selected.filename };
    const isBridgedEncoder =
      prepared.encoderBridgeAdapterFiles.length > 0 &&
      findFilenameIgnoringCase(
        [selected.filename],
        MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      );
    const downloadName = isBridgedEncoder
      ? MINIMAX_H3_BRIDGED_ENCODER_FILENAME
      : selected.filename;
    const basename = modelBasename(downloadName);
    const manifest = LOCAL_MODEL_BUNDLES.flatMap((bundle) => bundle.files).find(
      (entry) => entry.targetPath.endsWith(`/${basename}`)
    );
    const known = LOCAL_MODEL_DEFINITIONS.flatMap((model) =>
      model.variants.flatMap((variant) => variant.components)
    ).find((component) => component.filename === basename);
    return {
      ...file,
      node: selected.node,
      name: downloadName,
      inventoryFilename: selected.filename,
      alternatives: undefined,
      folder: isBridgedEncoder
        ? [file.folder, ...selected.filename.split(/[\\/]/).slice(0, -1)].join(
            "/"
          )
        : selected.node === "UNETLoader"
          ? "diffusion_models"
          : selected.node === "UnetLoaderGGUF"
            ? "unet"
            : file.folder,
      url: manifest?.url ?? known?.downloadUrl ?? "",
      sha256: manifest?.sha256
    };
  });
  return {
    nodes: prepared.nodes,
    files: [
      ...configuredFiles,
      ...prepared.encoderBridgeAdapterFiles.map((adapterFile): ModelFile => ({
        ...MINIMAX_H3_ENCODER_BRIDGE_ADAPTER_MODEL_FILE,
        inventoryFilename: adapterFile.filename
      }))
    ]
  };
};
