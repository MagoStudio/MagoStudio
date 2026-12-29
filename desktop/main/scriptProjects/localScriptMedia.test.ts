import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";

import ffmpegPath from "ffmpeg-static";
import { expect, it } from "vitest";

import {
  storyboardPixels,
  concatenateVideos,
  extractMetricsFrameGrid
} from "./localScriptMedia";
import {
  templatePng,
  videoCopyPng,
  templateLayout
} from "./storyboards/template";

it("preserves the original MP4 and audio timestamps for a single unmodified Shot", async () => {
  const shot = path.resolve("tests/fixtures/videoFiles/sample-video.mp4");
  const cut = await concatenateVideos([shot]);
  expect(cut.equals(await readFile(shot))).toBe(true);
});

it("keeps every video frame when the original audio and music both end early", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "mago-cut-test-"));
  const ffmpeg = (args: string[]) =>
    promisify(execFile)(ffmpegPath!, ["-v", "error", ...args], {
      windowsHide: true
    });
  try {
    const shot = path.join(directory, "shot.mp4");
    const music = path.join(directory, "music.wav");
    const mixed = path.join(directory, "mixed.mp4");
    await ffmpeg([
      "-f",
      "lavfi",
      "-i",
      "testsrc2=size=64x64:rate=24:duration=5",
      "-f",
      "lavfi",
      "-i",
      "sine=duration=2",
      "-c:v",
      "libx264",
      "-c:a",
      "aac",
      shot
    ]);
    await ffmpeg(["-f", "lavfi", "-i", "sine=duration=3", music]);
    await writeFile(
      mixed,
      await concatenateVideos([shot], { filename: music, gainDb: -12 })
    );
    const frameHashes = async (input: string) => {
      const { stdout } = await ffmpeg([
        "-i",
        input,
        "-map",
        "0:v",
        "-f",
        "framemd5",
        "-"
      ]);
      return stdout
        .split(/\r?\n/)
        .filter((line) => line.startsWith("0,"))
        .map((line) => line.split(",").at(-1));
    };
    const originalFrames = await frameHashes(shot);
    expect(originalFrames).toHaveLength(120);
    expect(await frameHashes(mixed)).toEqual(originalFrames);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

it("extracts both a full metrics grid and the final-frame partial grid with bundled FFmpeg", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "mago-metrics-test-"));
  try {
    const filename = path.join(directory, "shot.mp4");
    await promisify(execFile)(
      ffmpegPath!,
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-f",
        "lavfi",
        "-i",
        "testsrc2=size=64x64:rate=24:duration=5",
        "-c:v",
        "libx264",
        filename
      ],
      { windowsHide: true, timeout: 10000 }
    );
    for (const timestamps of [[0, 1.25, 2.5, 3.75], [5]]) {
      const png = await extractMetricsFrameGrid(filename, timestamps, 5);
      expect(png.subarray(1, 4).toString()).toBe("PNG");
      expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
        1024, 1024
      ]);
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});

it("removes storyboard numbers and borders and softens only the video reference", async () => {
  const directory = await mkdtemp(path.join(tmpdir(), "mago-board-test-"));
  try {
    const sheet = path.join(directory, "board.png");
    const size = [1280, 720];
    const original = templatePng(2, size);
    await writeFile(sheet, original);
    const pixels = await storyboardPixels(sheet);
    const panel = templateLayout(2, size).panels[0]!;
    const center =
      (panel.top + Math.floor(panel.height / 2)) * 1536 +
      panel.left +
      Math.floor(panel.width / 2);
    pixels.fill(0, center - 20, center + 20);
    const copy = videoCopyPng(pixels, 2, size);
    const output = path.join(directory, "copy.png");
    await writeFile(output, copy);
    const softened = await storyboardPixels(output);
    expect(softened[center]).toBeGreaterThan(140);
    expect(softened[center]).toBeLessThan(255);
    expect(softened[panel.top * 1536 + panel.left]).toBe(255);
    expect(await storyboardPixels(sheet)).not.toEqual(softened);
  } finally {
    await rm(directory, { force: true, recursive: true });
  }
});
