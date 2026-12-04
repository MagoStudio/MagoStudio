import { buildImageProjectReuseSettings } from "@domains/imageProject/utils/buildImageProjectReuseSettings";
import { Img2ImgRenderStatus } from "@models/img2img/types";
import { describe, expect, it } from "vitest";

import { toLocalImg2ImgRenderStatus } from "./toLocalImg2ImgRenderStatus";

describe("toLocalImg2ImgRenderStatus", () => {
  it("turns the queue's percent progress into the 0-1 fraction the placeholder draws", () => {
    expect(
      toLocalImg2ImgRenderStatus({ status: "INPROGRESS", progress: 40 })
    ).toMatchObject({
      progress: 0.4,
      render_status: Img2ImgRenderStatus.RUNNING
    });
  });

  it("maps the terminal queue statuses", () => {
    expect(
      toLocalImg2ImgRenderStatus({ status: "FINISHED" }).render_status
    ).toBe(Img2ImgRenderStatus.SUCCESS);
    expect(toLocalImg2ImgRenderStatus({ status: "ERROR" }).render_status).toBe(
      Img2ImgRenderStatus.FAILED
    );
    expect(
      toLocalImg2ImgRenderStatus({ status: "CANCELLED" }).render_status
    ).toBe(Img2ImgRenderStatus.CANCELLED);
  });

  it("exposes the finished library image for preview and download", () => {
    expect(
      toLocalImg2ImgRenderStatus({ status: "INPROGRESS", asset_id: "result" })
        .output_url
    ).toBeUndefined();
    expect(
      toLocalImg2ImgRenderStatus({ status: "FINISHED", asset_id: "result" })
        .output_url
    ).toBe("mago-media://asset/result");
  });

  it("treats any other status as queued", () => {
    expect(
      toLocalImg2ImgRenderStatus({ status: "PENDING" }).render_status
    ).toBe(Img2ImgRenderStatus.QUEUED);
  });

  it("passes the render's settings through for reuse", () => {
    const data = { frame: 12, settings: { render_model: "nanobanana_pro" } };
    expect(toLocalImg2ImgRenderStatus({ status: "FINISHED", data }).data).toBe(
      data
    );
  });

  it("restores the cloud model from a saved desktop queue item for Reuse settings", () => {
    const settings = {
      prompt: "Mountain lake",
      width: 1024,
      height: 1024,
      image_project_settings_tab: "create",
      image_project_aspect_ratio: "1:1"
    };
    const status = toLocalImg2ImgRenderStatus({
      status: "FINISHED",
      render_model: "gpt_image_2_6_t2i",
      data: { settings }
    });
    expect(
      buildImageProjectReuseSettings(
        status.data.settings as Record<string, unknown>
      )
    ).toMatchObject({
      settingsTab: "create",
      aspectRatio: "1:1",
      formValues: { model: "gpt_image_2_6", prompt: settings.prompt }
    });
  });

  it("reports no progress when the queue has none", () => {
    expect(
      toLocalImg2ImgRenderStatus({ status: "PENDING", progress: "unknown" })
        .progress
    ).toBe(0);
  });
});
