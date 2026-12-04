"use client";

import { Form } from "@components/Form/Form";
import { ImageProjectAspectRatio } from "@domains/imageProject/constants";
import { useImageProjectResultClips } from "@domains/imageProject/useImageProjectResultClips";
import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { buildProjectsByTypeHref } from "@domains/project/utils/buildProjectsByTypeHref";
import type { LocalSheetRenderModel } from "@domains/scriptProject/constants";
import { useLocalImageModelAvailability } from "@domains/scriptProject/useLocalImageModelAvailability";
import { useProjectTypeRedirect } from "@domains/scriptProject/useProjectTypeRedirect";
import {
  Img2ImgSchema,
  Img2ImgType
} from "@home/components/Navbar/Img2ImgModalV2/schemas";
import { redirect } from "next/navigation";
import { useState } from "react";
import { SubmitHandler } from "react-hook-form";

import { buildImageResultElementId } from "./buildImageResultElementId";
import { ImageProjectPrototypeGeneratedImagesPanel } from "./ImageProjectPrototypeGeneratedImagesPanel";
import { ImageProjectPrototypeResults } from "./ImageProjectPrototypeResults";
import { ImageProjectPrototypeSettings } from "./ImageProjectPrototypeSettings";
import {
  DEFAULT_ASPECT_RATIO_BY_SETTINGS_TAB,
  DEFAULT_IMAGE_MODEL_BY_SETTINGS_TAB,
  DEFAULT_IMAGE_PROJECT_SETTINGS_TAB,
  ImageProjectSettingsTab
} from "./imageProjectSettingsTab";

const ignoreFormSubmit: SubmitHandler<Img2ImgType> = () => undefined;

const scrollResultIntoView = (clipId: string) => {
  document
    .getElementById(buildImageResultElementId(clipId))
    ?.scrollIntoView({ behavior: "smooth", block: "center" });
};

export const ImageProjectPrototypePage: React.FC = () => {
  const projectId = useSelectedProjectId();
  useProjectTypeRedirect(projectId, "image");
  if (!projectId) redirect(buildProjectsByTypeHref("image"));
  return <ImageProjectEditor key={projectId} projectId={projectId} />;
};

const ImageProjectEditor = ({ projectId }: { projectId: string }) => {
  const { data: projectOrigin } = useProject(
    projectId,
    (project) => project.origin
  );
  const availableLocalModels = useLocalImageModelAvailability(
    projectOrigin === "local"
  );
  const localModels = projectOrigin === "local" ? availableLocalModels : [];
  const { data: resultClipsNewestFirst = [] } =
    useImageProjectResultClips(projectId);
  const [selectedSettingsTab, setSelectedSettingsTab] =
    useState<ImageProjectSettingsTab>(DEFAULT_IMAGE_PROJECT_SETTINGS_TAB);
  const [aspectRatioBySettingsTab, setAspectRatioBySettingsTab] = useState(
    DEFAULT_ASPECT_RATIO_BY_SETTINGS_TAB
  );
  const [isAnyImageUploading, setIsAnyImageUploading] = useState(false);
  const [selectedLocalModel, setSelectedLocalModel] = useState<
    LocalSheetRenderModel | "cloud"
  >("cloud");

  const setAspectRatioForSettingsTab = (
    settingsTab: ImageProjectSettingsTab,
    aspectRatio: ImageProjectAspectRatio
  ) =>
    setAspectRatioBySettingsTab((currentAspectRatios) => ({
      ...currentAspectRatios,
      [settingsTab]: aspectRatio
    }));

  const newImageDefaultValues: Img2ImgType = {
    ...Img2ImgSchema.parse({
      model: DEFAULT_IMAGE_MODEL_BY_SETTINGS_TAB[selectedSettingsTab]
    }),
    prompt: ""
  };

  return (
    <Form
      formSchema={Img2ImgSchema}
      defaultValues={newImageDefaultValues}
      onSubmit={ignoreFormSubmit}
      className="flex w-full h-full min-h-0 overflow-hidden bg-surface-secondary"
      data-testid="image-project-page"
    >
      <ImageProjectPrototypeSettings
        selectedLocalModel={selectedLocalModel}
        localModels={localModels}
        setSelectedLocalModel={setSelectedLocalModel}
        projectId={projectId}
        selectedSettingsTab={selectedSettingsTab}
        onSelectedSettingsTabChange={setSelectedSettingsTab}
        selectedAspectRatio={aspectRatioBySettingsTab[selectedSettingsTab]}
        onSelectedAspectRatioChange={(aspectRatio) =>
          setAspectRatioForSettingsTab(selectedSettingsTab, aspectRatio)
        }
        isAnyImageUploading={isAnyImageUploading}
        onIsAnyImageUploadingChange={setIsAnyImageUploading}
      />
      <ImageProjectPrototypeGeneratedImagesPanel
        resultClipsNewestFirst={resultClipsNewestFirst}
        onResultPress={scrollResultIntoView}
      />
      <div className="flex-1 min-w-0 min-h-0 overflow-hidden">
        <ImageProjectPrototypeResults
          resultClipsNewestFirst={resultClipsNewestFirst}
          onSelectedSettingsTabChange={setSelectedSettingsTab}
          localModels={localModels}
          onReuseSettings={({ settingsTab, aspectRatio, localModel }) => {
            setSelectedLocalModel(localModel ?? "cloud");
            setSelectedSettingsTab(settingsTab);
            setAspectRatioForSettingsTab(settingsTab, aspectRatio);
          }}
          isAnyImageUploading={isAnyImageUploading}
        />
      </div>
    </Form>
  );
};
