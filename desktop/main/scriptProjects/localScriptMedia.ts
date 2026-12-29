/* oxlint-disable eslint/no-magic-numbers -- FFmpeg byte, frame-rate and selection bounds */
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

import ffmpegPath from "ffmpeg-static";

import { probeVideoInput } from "../media/doesVideoHaveAudioStream";

const FFMPEG_TIMEOUT_MS = 120_000;
const MAX_IMAGE_BYTES = 128 * 1024 * 1024;
const MAX_ERROR_LENGTH = 4000;

const executablePath = (): string => {
  if (!ffmpegPath) throw new Error("The bundled FFmpeg is unavailable");
  return ffmpegPath.replace("app.asar", "app.asar.unpacked");
};

const runImagePipe = async (args: string[]): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    const child = spawn(executablePath(), args, {
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"]
    });
    const chunks: Buffer[] = [];
    let size = 0;
    let stderr = "";
    let settled = false;
    const finish = (error?: Error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      if (error) reject(error);
      else resolve(Buffer.concat(chunks));
    };
    const timer = setTimeout(() => {
      child.kill();
      finish(new Error("FFmpeg timed out extracting a continuity frame"));
    }, FFMPEG_TIMEOUT_MS);
    child.stdout.on("data", (chunk: Buffer) => {
      size += chunk.length;
      if (size > MAX_IMAGE_BYTES) {
        child.kill();
        finish(new Error("FFmpeg continuity image is too large"));
        return;
      }
      chunks.push(chunk);
    });
    child.stderr.on("data", (chunk: Buffer) => {
      stderr = `${stderr}${chunk.toString()}`.slice(-MAX_ERROR_LENGTH);
    });
    child.once("error", finish);
    child.once("close", (code) => {
      if (code !== 0 || size === 0) {
        finish(
          new Error(
            `Unable to extract continuity image${stderr.trim() ? `: ${stderr.trim()}` : ""}`
          )
        );
        return;
      }
      finish();
    });
  });

const outputArgs = [
  "-frames:v",
  "1",
  "-c:v",
  "png",
  "-f",
  "image2pipe",
  "pipe:1"
];

export const extractFirstFrame = (filename: string): Promise<Buffer> =>
  runImagePipe([
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    filename,
    "-map",
    "0:v:0",
    ...outputArgs
  ]);

/** Script-shot videos run at 24 fps. Include the last decoded frame, not EOF. */
export const extractMetricsFrameGrid = (
  filename: string,
  timestamps: number[],
  durationSeconds: number
): Promise<Buffer> => {
  const lastFrame = Math.max(0, Math.round(durationSeconds * 24) - 1);
  const indices = timestamps.map((time) =>
    Math.min(lastFrame, Math.round(time * 24))
  );
  return runImagePipe([
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    filename,
    "-map",
    "0:v:0",
    "-vf",
    `select='${indices.map((index) => `eq(n\\,${index})`).join("+")}',` +
      "scale=512:512:force_original_aspect_ratio=decrease," +
      "pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black," +
      `tile=2x2:nb_frames=${indices.length}:color=black`,
    ...outputArgs
  ]);
};

export const extractLastFrame = (filename: string): Promise<Buffer> =>
  runImagePipe([
    "-hide_banner",
    "-loglevel",
    "error",
    "-sseof",
    "-0.15",
    "-i",
    filename,
    "-map",
    "0:v:0",
    ...outputArgs
  ]);

export const extractKeyframeGrid = (
  filename: string,
  durationSeconds: number,
  count: number
): Promise<Buffer> => {
  const selected = Math.max(1, Math.min(4, Math.floor(count)));
  const frameCount = Math.max(5, Math.round(durationSeconds * 24));
  const indices = Array.from({ length: selected }, (_, index) =>
    Math.min(
      frameCount - 1,
      Math.round(((index + 1) / (selected + 1)) * (frameCount - 1))
    )
  );
  const select = indices.map((frame) => `eq(n\\,${frame})`).join("+");
  const filter = [
    `select=${select}`,
    "scale=512:-2:force_original_aspect_ratio=decrease",
    `tile=${selected}x1:nb_frames=${selected}:padding=4:margin=0`
  ].join(",");
  return runImagePipe([
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    filename,
    "-map",
    "0:v:0",
    "-vf",
    filter,
    ...outputArgs
  ]);
};

export const createReferenceGrid = (filenames: string[]): Promise<Buffer> => {
  if (!filenames.length) throw new Error("A reference grid needs an image");
  const columns = Math.ceil(Math.sqrt(filenames.length));
  const rows = Math.ceil(filenames.length / columns);
  const inputs = filenames.flatMap((filename) => ["-i", filename]);
  const normalized = filenames.map(
    (_, index) =>
      `[${index}:v]scale=512:512:force_original_aspect_ratio=decrease,` +
      `pad=512:512:(ow-iw)/2:(oh-ih)/2:color=black[v${index}]`
  );
  const layout = filenames
    .map(
      (_, index) => `${index % columns}*512_${Math.floor(index / columns)}*512`
    )
    .join("|");
  const stack =
    filenames.map((_, index) => `[v${index}]`).join("") +
    `xstack=inputs=${filenames.length}:layout=${layout}:fill=black[out]`;
  return runImagePipe([
    "-hide_banner",
    "-loglevel",
    "error",
    ...inputs,
    "-filter_complex",
    [...normalized, stack].join(";"),
    "-map",
    "[out]",
    "-s",
    `${columns * 512}x${rows * 512}`,
    ...outputArgs
  ]);
};

const runCutFfmpeg = async (args: string[]) => {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(executablePath(), args, {
      windowsHide: true,
      stdio: ["ignore", "ignore", "pipe"]
    });
    let stderr = "";
    const timer = setTimeout(() => {
      child.kill();
      reject(new Error("FFmpeg timed out exporting the local cut"));
    }, FFMPEG_TIMEOUT_MS);
    child.stderr.on("data", (chunk: Buffer) => {
      stderr = `${stderr}${chunk.toString()}`.slice(-MAX_ERROR_LENGTH);
    });
    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.once("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else
        reject(
          new Error(
            `Unable to export local cut${stderr.trim() ? `: ${stderr.trim()}` : ""}`
          )
        );
    });
  });
};

export const storyboardPixels = (filename: string) =>
  runImagePipe([
    "-loglevel",
    "error",
    "-i",
    filename,
    "-vf",
    "scale=1536:864",
    "-frames:v",
    "1",
    "-pix_fmt",
    "gray",
    "-f",
    "rawvideo",
    "pipe:1"
  ]);

export const storyFinishFilter = (finish?: {
  vertical: boolean;
  shortEdge: number | null;
}) => {
  const filters: string[] = [];
  if (finish?.vertical) filters.push("crop=trunc(ih*9/16/2)*2:ih");
  const edge = finish?.shortEdge;
  if (edge === 720 || edge === 1080)
    filters.push(
      "scale='if(lt(iw,ih)," +
        edge +
        ",-2)':'if(lt(iw,ih),-2," +
        edge +
        ")':flags=lanczos"
    );
  if (filters.length) filters.push("setsar=1");
  return filters.join(",");
};

export const concatenateVideos = async (
  filenames: string[],
  soundtrack?: { filename: string; gainDb: number },
  storyFinish?: { vertical: boolean; shortEdge: number | null }
): Promise<Buffer> => {
  if (!filenames.length) throw new Error("The local cut has no videos");
  const filterVideo = storyFinishFilter(storyFinish);
  if (
    filenames.length === 1 &&
    !soundtrack &&
    !filterVideo &&
    path.extname(filenames[0]).toLowerCase() === ".mp4"
  )
    return readFile(filenames[0]);
  const temporaryRoot = await mkdtemp(path.join(tmpdir(), "mago-studio-cut-"));
  const manifest = path.join(temporaryRoot, "inputs.ffconcat");
  const output = path.join(temporaryRoot, "cut.mp4");
  const entries = filenames.map((filename) => {
    const normalized = path.resolve(filename).replaceAll("\\", "/");
    if (normalized.includes("\n") || normalized.includes("\r")) {
      throw new Error("A cut input path contains an unsupported newline");
    }
    return `file '${normalized.replaceAll("'", "'\\''")}'`;
  });
  await writeFile(manifest, ["ffconcat version 1.0", ...entries].join("\n"));
  try {
    await runCutFfmpeg([
      "-hide_banner",
      "-loglevel",
      "error",
      "-f",
      "concat",
      "-safe",
      "0",
      "-i",
      manifest,
      "-map",
      "0",
      ...(filterVideo
        ? [
            "-vf",
            filterVideo,
            "-c:v",
            "libx264",
            "-crf",
            "17",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "copy"
          ]
        : ["-c", "copy"]),
      "-movflags",
      "+faststart",
      "-y",
      output
    ]);
    if (!soundtrack) return await readFile(output);
    const mixed = path.join(temporaryRoot, "with-soundtrack.mp4");
    const { hasAudioStream, durationSeconds } = await probeVideoInput(output);
    if (
      durationSeconds === null ||
      !Number.isFinite(durationSeconds) ||
      durationSeconds <= 0
    )
      throw new Error(
        "Could not read the local cut duration for the soundtrack"
      );
    const music = "[1:a]volume=" + soundtrack.gainDb + "dB";
    // Bound the audio filter. FFmpeg 7 can hang on -shortest with infinite
    // padding and stream-copied video.
    const fitAudio = `apad=whole_dur=${durationSeconds},atrim=duration=${durationSeconds}[audio]`;
    const filter = hasAudioStream
      ? `${music}[music];[0:a][music]amix=inputs=2:duration=longest:normalize=0,${fitAudio}`
      : `${music},${fitAudio}`;
    await runCutFfmpeg([
      "-hide_banner",
      "-loglevel",
      "error",
      "-i",
      output,
      "-i",
      soundtrack.filename,
      "-filter_complex",
      filter,
      "-map",
      "0:v:0",
      "-map",
      "[audio]",
      "-c:v",
      "copy",
      "-c:a",
      "aac",
      "-movflags",
      "+faststart",
      "-y",
      mixed
    ]);
    return await readFile(mixed);
  } finally {
    const resolvedTemp = path.resolve(tmpdir());
    const resolvedTarget = path.resolve(temporaryRoot);
    if (resolvedTarget.startsWith(`${resolvedTemp}${path.sep}`)) {
      await rm(resolvedTarget, { recursive: true, force: true });
    }
  }
};
