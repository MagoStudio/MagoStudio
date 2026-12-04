import { describe, expect, it } from "vitest";

import { buildImageProjectReuseSettings } from "./buildImageProjectReuseSettings";

describe("buildImageProjectReuseSettings", () => {
  it.each(["create", "edit"] as const)(
    "restores a local model and inputs from an older %s result",
    (settingsTab) => {
      const restored = buildImageProjectReuseSettings(
        {
          render_model: "flux2_klein_4b_q8_local",
          prompt: "Change the lighting",
          reference_images: ["extra-reference"],
          image_project_settings_tab: settingsTab,
          image_project_aspect_ratio: "4:3"
        },
        "first-image"
      );
      expect(restored).toMatchObject({
        localModel: "flux2_klein_4b_q8_local",
        settingsTab,
        aspectRatio: "4:3",
        formValues: { prompt: "Change the lighting" }
      });
      expect(restored?.formValues.uploadedImageId).toBe(
        settingsTab === "edit" ? "first-image" : undefined
      );
      expect(restored?.formValues.referenceImages).toEqual(
        settingsTab === "edit"
          ? ["extra-reference"]
          : ["first-image", "extra-reference"]
      );
    }
  );
  it("restores an Edit render with its image to edit and references", () => {
    const reuseSettings = buildImageProjectReuseSettings({
      render_model: "nanobanana_2",
      prompt: "Make it rain",
      width: 1024,
      height: 768,
      input_image_id: "image-to-edit",
      reference_images: ["reference-1"],
      image_project_settings_tab: "edit",
      image_project_aspect_ratio: "4:3"
    });

    expect(reuseSettings?.settingsTab).toBe("edit");
    expect(reuseSettings?.aspectRatio).toBe("4:3");
    expect(reuseSettings?.formValues).toMatchObject({
      model: "nanobanana_2",
      prompt: "Make it rain",
      uploadedImageId: "image-to-edit",
      referenceImages: ["reference-1"]
    });
  });

  it("restores a Create render's first image as its first reference", () => {
    const reuseSettings = buildImageProjectReuseSettings({
      render_model: "seedream_5_pro",
      prompt: "A portrait",
      width: 720,
      height: 1280,
      input_image_id: "reference-1",
      reference_images: ["reference-2"],
      image_project_settings_tab: "create",
      image_project_aspect_ratio: "9:16"
    });

    expect(reuseSettings?.settingsTab).toBe("create");
    expect(reuseSettings?.formValues.uploadedImageId).toBeUndefined();
    expect(reuseSettings?.formValues).toMatchObject({
      model: "seedream_5_pro",
      referenceImages: ["reference-1", "reference-2"]
    });
  });

  it("opens a text-to-image render on its model, on the Create tab", () => {
    const reuseSettings = buildImageProjectReuseSettings({
      render_model: "seedream_5_pro_t2i",
      prompt: "A desert road",
      width: 720,
      height: 1280,
      reference_images: []
    });

    expect(reuseSettings?.settingsTab).toBe("create");
    expect(reuseSettings?.formValues).toMatchObject({
      model: "seedream_5_pro",
      prompt: "A desert road",
      referenceImages: []
    });
  });

  it("opens a legacy GPT Image 2 text-to-image render on GPT Image 2.6", () => {
    const reuseSettings = buildImageProjectReuseSettings({
      render_model: "gpt_image_2_t2i",
      prompt: "A desert road",
      width: 1024,
      height: 1024
    });

    expect(reuseSettings?.formValues.model).toBe("gpt_image_2_6");
  });

  it("reads an untagged render's aspect ratio from its size", () => {
    const reuseSettings = buildImageProjectReuseSettings({
      render_model: "seedream_5_pro_t2i",
      prompt: "A desert road",
      width: 1024,
      height: 1024
    });

    expect(reuseSettings?.aspectRatio).toBe("1:1");
  });

  it("falls back to the tab's default ratio when the size matches no ratio", () => {
    const reuseSettings = buildImageProjectReuseSettings({
      render_model: "seedream_5_pro",
      prompt: "Make it rain",
      width: 1000,
      height: 333,
      input_image_id: "image-to-edit",
      image_project_settings_tab: "edit"
    });

    expect(reuseSettings?.aspectRatio).toBe("auto");
  });

  it("ignores Auto on the Create tab, where it is not offered", () => {
    const reuseSettings = buildImageProjectReuseSettings({
      render_model: "seedream_5_pro_t2i",
      prompt: "A desert road",
      width: 720,
      height: 1280,
      image_project_settings_tab: "create",
      image_project_aspect_ratio: "auto"
    });

    expect(reuseSettings?.aspectRatio).toBe("9:16");
  });

  it("reads an untagged render with too many images for Create as an Edit render", () => {
    const nineReferenceAssetIds = Array.from(
      { length: 9 },
      (_, referenceNumber) => `reference-${referenceNumber + 1}`
    );

    const reuseSettings = buildImageProjectReuseSettings({
      render_model: "seedream_5_pro",
      prompt: "Make it rain",
      width: 1024,
      height: 768,
      input_image_id: "image-to-edit",
      reference_images: nineReferenceAssetIds
    });

    expect(reuseSettings?.settingsTab).toBe("edit");
    expect(reuseSettings?.formValues).toMatchObject({
      uploadedImageId: "image-to-edit",
      referenceImages: nineReferenceAssetIds
    });
  });

  it("builds nothing, without throwing, for settings no tab can hold", () => {
    expect(
      buildImageProjectReuseSettings({
        render_model: "seedream_5_pro",
        prompt: "Make it rain",
        width: 1024,
        height: 768,
        input_image_id: "image-to-edit",
        reference_images: Array.from(
          { length: 10 },
          (_, referenceNumber) => `reference-${referenceNumber + 1}`
        ),
        image_project_settings_tab: "edit"
      })
    ).toBeUndefined();
  });

  it("builds nothing for a model it does not know", () => {
    expect(
      buildImageProjectReuseSettings({
        render_model: "mago",
        prompt: "A desert road",
        width: 720,
        height: 1280
      })
    ).toBeUndefined();
  });
});
