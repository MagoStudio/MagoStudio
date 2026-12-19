import { useMountEffect } from "@hooks/useMountEffect";
import { useRef, useState } from "react";

type SpeechRecognitionResultLike = {
  isFinal: boolean;
  0: { transcript: string };
};

type SpeechRecognitionEventLike = {
  results: ArrayLike<SpeechRecognitionResultLike>;
};

type SpeechRecognitionLike = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  processLocally?: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type OnDeviceModelAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable";

type OnDeviceModelOptions = { langs: string[]; processLocally: true };

type SpeechRecognitionConstructor = {
  new (): SpeechRecognitionLike;
  available?: (
    options: OnDeviceModelOptions
  ) => Promise<OnDeviceModelAvailability>;
  install?: (options: OnDeviceModelOptions) => Promise<boolean>;
};

export type SpeechToTextProblem =
  | "microphoneNotAllowed"
  | "nothingHeard"
  | "noConnection"
  | "failed";

const PROBLEM_BY_SPEECH_ERROR: Record<string, SpeechToTextProblem> = {
  "not-allowed": "microphoneNotAllowed",
  "service-not-allowed": "microphoneNotAllowed",
  "audio-capture": "microphoneNotAllowed",
  "no-speech": "nothingHeard",
  network: "noConnection"
};
const IGNORED_SPEECH_ERRORS = new Set(["aborted"]);

const findSpeechRecognition = (): SpeechRecognitionConstructor | null => {
  if (typeof window === "undefined") return null;
  const speechWindow = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return (
    speechWindow.SpeechRecognition ??
    speechWindow.webkitSpeechRecognition ??
    null
  );
};

const joinTranscript = (results: ArrayLike<SpeechRecognitionResultLike>) =>
  Array.from(results)
    .map((result) => result[0].transcript)
    .join("")
    .trim();

const isOnDeviceModelReady = async (
  SpeechRecognition: SpeechRecognitionConstructor,
  lang: string
) => {
  if (!SpeechRecognition.available || !SpeechRecognition.install) return false;
  const options: OnDeviceModelOptions = { langs: [lang], processLocally: true };
  try {
    const availability = await SpeechRecognition.available(options);
    if (availability === "available") return true;
    if (availability === "downloadable")
      void SpeechRecognition.install(options).catch((error: unknown) =>
        console.error("The on-device speech model could not install:", error)
      );
    return false;
  } catch (error) {
    console.error("The on-device speech model could not be checked:", error);
    return false;
  }
};

type ListeningSession = {
  recognition: SpeechRecognitionLike | null;
  isCancelled: boolean;
};

export const useSpeechToText = ({
  onTranscript,
  onProblem
}: {
  onTranscript: (text: string) => void;
  onProblem: (problem: SpeechToTextProblem) => void;
}) => {
  const sessionRef = useRef<ListeningSession | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [isSpeechRecognitionSupported, setIsSpeechRecognitionSupported] =
    useState(false);

  const endSession = () => {
    const session = sessionRef.current;
    if (!session) return;
    session.isCancelled = true;
    session.recognition?.abort();
    sessionRef.current = null;
    setIsListening(false);
  };

  useMountEffect(() => {
    setIsSpeechRecognitionSupported(findSpeechRecognition() !== null);
    return endSession;
  });

  const startListening = async (textBeforeSpeech: string) => {
    const SpeechRecognition = findSpeechRecognition();
    if (!SpeechRecognition || sessionRef.current) return;
    const session: ListeningSession = { recognition: null, isCancelled: false };
    sessionRef.current = session;
    setIsListening(true);
    const lang = navigator.language;
    const isOnDevice = await isOnDeviceModelReady(SpeechRecognition, lang);
    if (session.isCancelled) return;
    const recognition = new SpeechRecognition();
    session.recognition = recognition;
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.processLocally = isOnDevice;
    const textToKeep = textBeforeSpeech.trimEnd();
    recognition.onresult = (event) => {
      if (session.isCancelled) return;
      const transcript = joinTranscript(event.results);
      onTranscript(textToKeep ? `${textToKeep} ${transcript}` : transcript);
    };
    recognition.onerror = (event) => {
      if (session.isCancelled || IGNORED_SPEECH_ERRORS.has(event.error)) return;
      console.error("Speech recognition stopped:", event.error);
      onProblem(PROBLEM_BY_SPEECH_ERROR[event.error] ?? "failed");
    };
    recognition.onend = () => {
      if (sessionRef.current === session) sessionRef.current = null;
      if (!session.isCancelled) setIsListening(false);
    };
    try {
      recognition.start();
    } catch (error) {
      console.error("Speech recognition could not start:", error);
      endSession();
      onProblem("failed");
    }
  };

  const stopListening = () => {
    const session = sessionRef.current;
    if (!session) return;
    if (session.recognition) session.recognition.stop();
    else endSession();
  };

  return {
    isSpeechRecognitionSupported,
    isListening,
    startListening,
    stopListening,
    cancelListening: endSession
  };
};
