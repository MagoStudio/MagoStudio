import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { useSpeechToText } from "./useSpeechToText";

type FakeRecognition = {
  lang: string;
  processLocally?: boolean;
  onresult: ((event: { results: unknown[] }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  abort: ReturnType<typeof vi.fn>;
};

const installFakeSpeechRecognition = (
  availability: "available" | "downloadable"
) => {
  const instances: FakeRecognition[] = [];
  const install = vi.fn().mockResolvedValue(true);
  let resolveAvailability: (value: string) => void = () => {};
  const availableSoon = vi.fn(
    () =>
      new Promise<string>((resolve) => {
        resolveAvailability = resolve;
      })
  );
  class FakeSpeechRecognition {
    lang = "";
    continuous = false;
    interimResults = false;
    processLocally?: boolean;
    onresult = null;
    onerror = null;
    onend = null;
    start = vi.fn();
    stop = vi.fn();
    abort = vi.fn();
    static available = vi.fn().mockResolvedValue(availability);
    static install = install;
    constructor() {
      instances.push(this as unknown as FakeRecognition);
    }
  }
  vi.stubGlobal("SpeechRecognition", FakeSpeechRecognition);
  return {
    instances,
    install,
    makeAvailabilitySlow: () => {
      FakeSpeechRecognition.available = availableSoon;
    },
    answerAvailability: () => resolveAvailability(availability)
  };
};

const result = (transcript: string) => ({ isFinal: false, 0: { transcript } });

const renderSpeechToText = () => {
  const onTranscript = vi.fn();
  const onProblem = vi.fn();
  const { result: hook } = renderHook(() =>
    useSpeechToText({ onTranscript, onProblem })
  );
  return { hook, onTranscript, onProblem };
};

afterEach(() => vi.unstubAllGlobals());

describe("useSpeechToText", () => {
  it("writes what is said after what was already typed, on the device when its model is there", async () => {
    const { instances, install } = installFakeSpeechRecognition("available");
    const { hook, onTranscript } = renderSpeechToText();
    expect(hook.current.isSpeechRecognitionSupported).toBe(true);

    await act(() => hook.current.startListening("Make it "));
    const recognition = instances[0];
    expect(recognition.processLocally).toBe(true);
    expect(recognition.start).toHaveBeenCalledOnce();
    expect(install).not.toHaveBeenCalled();
    expect(hook.current.isListening).toBe(true);

    act(() =>
      recognition.onresult?.({
        results: [result("funnier"), result(" please")]
      })
    );
    expect(onTranscript).toHaveBeenLastCalledWith("Make it funnier please");

    act(() => recognition.onend?.());
    expect(hook.current.isListening).toBe(false);
  });

  it("downloads the on-device model for next time and listens online meanwhile", async () => {
    const { instances, install } = installFakeSpeechRecognition("downloadable");
    const { hook } = renderSpeechToText();
    await act(() => hook.current.startListening(""));
    expect(instances[0].processLocally).toBe(false);
    expect(install).toHaveBeenCalledWith({
      langs: [navigator.language],
      processLocally: true
    });
  });

  it("never opens the microphone when Stop comes during the model check", async () => {
    const fake = installFakeSpeechRecognition("available");
    fake.makeAvailabilitySlow();
    const { hook, onProblem } = renderSpeechToText();
    let listening: Promise<void> = Promise.resolve();
    act(() => {
      listening = hook.current.startListening("");
    });
    act(() => hook.current.stopListening());
    fake.answerAvailability();
    await act(() => listening);
    expect(fake.instances).toHaveLength(0);
    expect(hook.current.isListening).toBe(false);
    expect(onProblem).not.toHaveBeenCalled();
  });

  it("writes nothing more once the message is sent or the user types", async () => {
    const { instances } = installFakeSpeechRecognition("available");
    const { hook, onTranscript } = renderSpeechToText();
    await act(() => hook.current.startListening(""));
    act(() => hook.current.cancelListening());
    act(() => instances[0].onresult?.({ results: [result("late words")] }));
    expect(onTranscript).not.toHaveBeenCalled();
    expect(instances[0].abort).toHaveBeenCalledOnce();
    expect(hook.current.isListening).toBe(false);
  });

  it("says why nothing was written when the microphone is refused, and stays quiet on a plain stop", async () => {
    const { instances } = installFakeSpeechRecognition("available");
    const { hook, onProblem } = renderSpeechToText();
    await act(() => hook.current.startListening(""));
    act(() => {
      instances[0].onerror?.({ error: "not-allowed" });
      instances[0].onend?.();
    });
    expect(onProblem.mock.calls).toEqual([["microphoneNotAllowed"]]);

    await act(() => hook.current.startListening(""));
    act(() => {
      hook.current.stopListening();
      instances[1].onend?.();
    });
    expect(onProblem).toHaveBeenCalledOnce();
  });
});
