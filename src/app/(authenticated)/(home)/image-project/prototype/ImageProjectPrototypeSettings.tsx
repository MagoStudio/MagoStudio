import { Divider } from "@components/Divider";
import { DropdownWithLabelInside } from "@components/DropdownWithLabelInside";
import { FileUploadTrackerProvider } from "@components/FileDropZone/FileUploadTrackerProvider";
import { FieldFileDropZone } from "@components/Form/Fields/FieldFileDropZone";
import { FieldPromptWithEnhance } from "@components/Form/Fields/FieldPromptWithEnhance";
import { InlineEditableText } from "@components/InlineEditableText";
import { TabMenuRegular } from "@components/TabMenuRegular";
import { Text } from "@components/Text";
import {
  ImageProjectAspectRatio,
  MAX_LOCAL_IMAGE_EDIT_INPUTS
} from "@domains/imageProject/constants";
import { useProject } from "@domains/project/useProject";
import { useUpdateProject } from "@domains/project/useUpdateProject";
import { LocalSheetRenderModel } from "@domains/scriptProject/constants";
import { ModelSelector } from "@home/components/Navbar/Img2ImgModalV2/ModelSelector";
import { SwitchModelForms } from "@home/components/Navbar/Img2ImgModalV2/SwitchModelForms";
import { useToast } from "@store/useToast";
import { Key, TabPanel, Tabs } from "react-aria-components";
import { useWatch } from "react-hook-form";
import { useTranslation } from "react-i18next";

import { isCloudRenderAvailable } from "@/platform/renderTarget";

import { useSwitchImageProjectSettingsTab } from "./hooks/useSwitchImageProjectSettingsTab";
import { ImageProjectAspectRatioDropdown } from "./ImageProjectAspectRatioDropdown";
import { ImageProjectPrototypeGenerateBar } from "./ImageProjectPrototypeGenerateBar";
import {
  IMAGE_MODELS_BY_SETTINGS_TAB,
  ImageProjectSettingsTab
} from "./imageProjectSettingsTab";
import { ImageToEditPrototypeSlot } from "./ImageToEditPrototypeSlot";

type Props = {
  selectedLocalModel: LocalSheetRenderModel | "cloud";
  localModels: LocalSheetRenderModel[];
  setSelectedLocalModel: (model: LocalSheetRenderModel | "cloud") => void;
  projectId: string;
  selectedSettingsTab: ImageProjectSettingsTab;
  onSelectedSettingsTabChange: (settingsTab: ImageProjectSettingsTab) => void;
  selectedAspectRatio: ImageProjectAspectRatio;
  onSelectedAspectRatioChange: (aspectRatio: ImageProjectAspectRatio) => void;
  isAnyImageUploading: boolean;
  onIsAnyImageUploadingChange: (isAnyImageUploading: boolean) => void;
};

export const ImageProjectPrototypeSettings: React.FC<Props> = ({
  selectedLocalModel,
  localModels,
  setSelectedLocalModel,
  projectId,
  selectedSettingsTab,
  onSelectedSettingsTabChange,
  selectedAspectRatio,
  onSelectedAspectRatioChange,
  isAnyImageUploading,
  onIsAnyImageUploadingChange
}) => {
  const { t } = useTranslation();
  const { data: project } = useProject(projectId);
  const { mutateAsync: updateProject } = useUpdateProject();
  const { showErrorToast } = useToast();
  const isLocalProject = project?.origin === "local";
  const canCloudRender = isCloudRenderAvailable();
  const sourceImageId = useWatch({ name: "uploadedImageId" });
  const maxReferences = MAX_LOCAL_IMAGE_EDIT_INPUTS - (sourceImageId ? 1 : 0);
  const localModel =
    isLocalProject &&
    selectedLocalModel !== "cloud" &&
    localModels.includes(selectedLocalModel)
      ? selectedLocalModel
      : isLocalProject && !canCloudRender
        ? localModels[0]
        : undefined;
  const projectName = project?.name ?? "";
  const switchSettingsTab = useSwitchImageProjectSettingsTab(
    onSelectedSettingsTabChange
  );

  const settingsTabs = [
    { id: "create", name: t("image_project.settings_tabs.create.label") },
    { id: "edit", name: t("image_project.settings_tabs.edit.label") }
  ];

  const renameProject = async (newProjectName: string) => {
    if (!project) return;
    try {
      await updateProject({
        projectId,
        projectName: newProjectName,
        projectDescription: project.description,
        settings: project.settings,
        settingsPatch: {}
      });
    } catch {
      showErrorToast({
        message: t("image_project.rename_failed.label", {
          projectName: newProjectName
        }),
        onRetry: () => void renameProject(newProjectName)
      });
    }
  };

  const handleSettingsTabChange = (selectedKey: Key) => {
    switchSettingsTab(selectedKey === "edit" ? "edit" : "create");
  };

  return (
    <div className="w-img2img-settings flex flex-col flex-shrink-0">
      <div className="flex-1 border-r border-glyph-invert-main overflow-y-auto scrollbar-custom">
        <div className="px-3 pt-3">
          <InlineEditableText
            value={projectName}
            onSave={(newProjectName) => void renameProject(newProjectName)}
            trigger="click"
            inputClassName="text-md font-medium"
          >
            <Text
              component="h1"
              variant="md"
              weight="medium"
              color="glyph-primary"
              whiteSpace="nowrap"
              overflow="hidden"
              textOverflow="ellipsis"
            >
              {projectName}
            </Text>
          </InlineEditableText>
        </div>
        <Divider className="!bg-glyph-stroke !my-2" />
        <FileUploadTrackerProvider
          onIsAnyFileUploadingChange={onIsAnyImageUploadingChange}
        >
          <Tabs
            selectedKey={selectedSettingsTab}
            onSelectionChange={handleSettingsTabChange}
            className="flex flex-col gap-3"
          >
            <div className="px-3">
              <TabMenuRegular tabs={settingsTabs} />
            </div>
            <div className="px-3 pb-3 flex flex-col gap-4">
              <TabPanel id="edit">
                <ImageToEditPrototypeSlot />
              </TabPanel>
              {isLocalProject && localModels.length > 0 && (
                <DropdownWithLabelInside
                  label={t("titles.model.label")}
                  value={localModel ?? "cloud"}
                  items={[
                    ...(canCloudRender
                      ? [{ key: "cloud", label: "Mago Cloud" }]
                      : []),
                    ...localModels.map((model) => ({
                      key: model,
                      label: t(
                        `script_project.sheet_render_model_${model}.label`,
                        { defaultValue: model }
                      )
                    }))
                  ]}
                  onChange={(model) => {
                    if (
                      model === "cloud" ||
                      localModels.includes(model as LocalSheetRenderModel)
                    )
                      setSelectedLocalModel(
                        model as LocalSheetRenderModel | "cloud"
                      );
                  }}
                />
              )}
              {!localModel && (
                <ModelSelector
                  availableModels={
                    IMAGE_MODELS_BY_SETTINGS_TAB[selectedSettingsTab]
                  }
                />
              )}
              <ImageProjectAspectRatioDropdown
                selectedSettingsTab={selectedSettingsTab}
                selectedAspectRatio={selectedAspectRatio}
                onSelectedAspectRatioChange={onSelectedAspectRatioChange}
              />
              {localModel ? (
                <>
                  <FieldPromptWithEnhance
                    name="prompt"
                    label={t("img2imgForms.common.prompt.label")}
                  />
                  <FieldFileDropZone
                    name="referenceImages"
                    text={t(
                      "img2imgForms.common.image_style_reference.upload_text"
                    )}
                    label={t("generate_video_page.reference_images.label", {
                      maxReferenceImageCount: maxReferences
                    })}
                    maxFileUpload={maxReferences}
                  />
                </>
              ) : (
                <SwitchModelForms />
              )}
            </div>
          </Tabs>
        </FileUploadTrackerProvider>
      </div>
      <ImageProjectPrototypeGenerateBar
        projectId={projectId}
        localModel={localModel}
        selectedSettingsTab={selectedSettingsTab}
        selectedAspectRatio={selectedAspectRatio}
        isAnyImageUploading={isAnyImageUploading}
      />
    </div>
  );
};
