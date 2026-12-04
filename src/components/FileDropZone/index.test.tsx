import { fireEvent, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, test, vi } from "vitest";

import { renderWithProviders } from "@/test-utils/renderWithProviders";

import { FileUploadTrackerProvider } from "./FileUploadTrackerProvider";

import { FileDropZone } from "./index";

const uploadReferenceImage = vi.fn();

vi.mock("@domains/asset/useUploadReferenceImage", () => ({
  useUploadReferenceImage: () => ({
    mutateAsync: uploadReferenceImage,
    uploadProgress: 0
  })
}));

vi.mock("@utils", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@utils")>()),
  getImageDimensions: () => Promise.resolve({ width: 1024, height: 1024 })
}));

const chooseFiles = (container: HTMLElement, files: File[]) => {
  const fileInput = container.querySelector('input[type="file"]');
  if (!fileInput) throw new Error("FileDropZone rendered no file input");
  fireEvent.change(fileInput, { target: { files } });
};

describe("FileDropZone", () => {
  test("renders the upload prompt and accepts a file input", () => {
    const { container, getByText } = renderWithProviders(<FileDropZone />, {
      withAppProviders: true
    });

    expect(getByText("Upload files")).toBeInTheDocument();
    expect(container.querySelector('input[type="file"]')).toBeInTheDocument();
  });

  test("a rejected file explains the format with the message it was given", async () => {
    const onFilesSelected = vi.fn();
    const { container, findByText, getByText } = renderWithProviders(
      <FileDropZone
        acceptedFileTypes={["audio/mpeg"]}
        rejectedFileFormatNotificationKey="upload_button_notification_audio_file_format"
        onFilesSelected={onFilesSelected}
      />,
      { withAppProviders: true }
    );

    chooseFiles(container, [
      new File(["notes"], "notes.txt", { type: "text/plain" })
    ]);

    await waitFor(() => expect(getByText("Error")).toBeInTheDocument());
    const errorReasonIcon = getByText("Error").nextElementSibling;
    if (!errorReasonIcon) throw new Error("No error reason icon was rendered");
    await userEvent.hover(errorReasonIcon);

    expect(
      await findByText(
        "We don't support this file format yet. You can use MP3, WAV, M4A, FLAC or OGG"
      )
    ).toBeInTheDocument();
    expect(onFilesSelected).not.toHaveBeenCalled();
  });

  test("rejects a batch that exceeds the image limit before uploading", async () => {
    uploadReferenceImage.mockClear();
    const { container, findByText } = renderWithProviders(
      <FileDropZone maxFileUpload={2} />,
      { withAppProviders: true }
    );
    chooseFiles(
      container,
      ["one", "two", "three"].map(
        (name) => new File(["pixels"], name + ".png", { type: "image/png" })
      )
    );
    expect(await findByText("Error")).toBeInTheDocument();
    expect(uploadReferenceImage).not.toHaveBeenCalled();
  });

  test("accepted files go to onFilesSelected", async () => {
    const onFilesSelected = vi.fn();
    const voiceRecording = new File(["audio"], "line.mp3", {
      type: "audio/mpeg"
    });
    const { container } = renderWithProviders(
      <FileDropZone
        acceptedFileTypes={["audio/mpeg"]}
        onFilesSelected={onFilesSelected}
      />,
      { withAppProviders: true }
    );

    chooseFiles(container, [voiceRecording]);

    await waitFor(() =>
      expect(onFilesSelected).toHaveBeenCalledWith([voiceRecording])
    );
  });

  test("reports an upload to the nearest upload tracker until it finishes", async () => {
    let finishUpload: (assetId: string) => void = () => undefined;
    uploadReferenceImage.mockImplementation(
      () =>
        new Promise<string>((resolve) => {
          finishUpload = resolve;
        })
    );
    const onIsAnyFileUploadingChange = vi.fn();
    const onChange = vi.fn();
    const { container } = renderWithProviders(
      <FileUploadTrackerProvider
        onIsAnyFileUploadingChange={onIsAnyFileUploadingChange}
      >
        <FileDropZone onChange={onChange} />
      </FileUploadTrackerProvider>,
      { withAppProviders: true }
    );

    chooseFiles(container, [
      new File(["pixels"], "frame.png", { type: "image/png" })
    ]);

    await waitFor(() =>
      expect(onIsAnyFileUploadingChange).toHaveBeenLastCalledWith(true)
    );
    expect(onChange).not.toHaveBeenCalled();

    finishUpload("uploaded-asset");

    await waitFor(() =>
      expect(onIsAnyFileUploadingChange).toHaveBeenLastCalledWith(false)
    );
    expect(onChange).toHaveBeenCalledWith(["uploaded-asset"]);
  });
});
