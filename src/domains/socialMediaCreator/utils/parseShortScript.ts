export type ShortScriptCastKind = "character" | "place" | "object" | "crowd";

export type ShortScriptCastMember = {
  name: string;
  kind: ShortScriptCastKind;
  description: string;
};

export type ShortScriptLine = {
  speaker: string;
  delivery: string;
  text: string;
};

export type ShortScriptShot = {
  startS: string;
  endS: string;
  camera: string;
  movement: string;
  action: string;
  lines: ShortScriptLine[];
};

export type ShortScriptScene = {
  place: string;
  timeOfDay: string;
  shots: ShortScriptShot[];
};

export type ParsedShortScript = {
  title: string;
  specs: string;
  logline: string;
  cast: ShortScriptCastMember[];
  style: string[];
  scenes: ShortScriptScene[];
};

const CAST_KIND_BY_SECTION: Record<string, ShortScriptCastKind> = {
  Environments: "place",
  Characters: "character",
  Assets: "object",
  Props: "object",
  Crowds: "crowd"
};
const SECTION_PATTERN = /^(Environments|Characters|Assets|Props|Crowds):\s*$/;
const ENTRY_PATTERN = /^- ([^:]+): (.*)$/;
const SCENE_HEADING_PATTERN = /^(?:INT|EXT)\.\s+(.+?)\s+[—–-]\s+([^—–-]+)$/;
const SHOT_PATTERN = /^\[Shot \d+\] \(([\d,.]+)-([\d,.]+)s\) (.*)$/;
const LINE_PATTERN = /^([^\s(@[][^(@[]*?)\s*\(([^)]*)\):\s*["“](.*)["”]\s*$/u;
const MOVEMENT_PATTERN =
  /^(?:Static|Slow|Fast|Quick|Handheld|Push|Pull|Pan|Tilt|Track|Dolly|Crane|Whip|Zoom)\b.*\.$/i;

const splitShotText = (shotText: string) => {
  const sentences = shotText.split(/(?<=\.)\s+/);
  const camera = (sentences.shift() ?? "").replace(/\.$/, "");
  const lastSentence = sentences.at(-1) ?? "";
  const hasMovement =
    sentences.length > 1 && MOVEMENT_PATTERN.test(lastSentence);
  const movement = hasMovement
    ? (sentences.pop() ?? "").replace(/\.$/, "")
    : "";
  return { camera, movement, action: sentences.join(" ") };
};

export const parseShortScript = (script: string): ParsedShortScript => {
  const lines = script.split("\n");
  const parsed: ParsedShortScript = {
    title: lines[0]?.trim() ?? "",
    specs: "",
    logline: "",
    cast: [],
    style: [],
    scenes: []
  };
  let section: string | null = null;
  for (const rawLine of lines.slice(1)) {
    const line = rawLine.trimEnd();
    const specs = /^Specs: (.*)$/.exec(line);
    const logline = /^Logline: (.*)$/.exec(line);
    const sectionHeading = SECTION_PATTERN.exec(line);
    const sceneHeading = SCENE_HEADING_PATTERN.exec(line);
    const shot = SHOT_PATTERN.exec(line);
    const dialogueLine = LINE_PATTERN.exec(line);
    const entry = ENTRY_PATTERN.exec(line);
    const currentScene = parsed.scenes.at(-1);
    if (specs) parsed.specs = specs[1];
    else if (logline) parsed.logline = logline[1];
    else if (sectionHeading) section = sectionHeading[1];
    else if (line === "Style:") section = "Style";
    else if (sceneHeading) {
      section = "Scene";
      parsed.scenes.push({
        place: sceneHeading[1],
        timeOfDay: sceneHeading[2],
        shots: []
      });
    } else if (section === "Scene" && shot && currentScene)
      currentScene.shots.push({
        startS: shot[1],
        endS: shot[2],
        ...splitShotText(shot[3]),
        lines: []
      });
    else if (section === "Scene" && dialogueLine && currentScene?.shots.at(-1))
      currentScene.shots.at(-1)?.lines.push({
        speaker: dialogueLine[1],
        delivery: dialogueLine[2],
        text: dialogueLine[3]
      });
    else if (section && CAST_KIND_BY_SECTION[section] && entry)
      parsed.cast.push({
        name: entry[1].trim(),
        kind: CAST_KIND_BY_SECTION[section],
        description: entry[2]
      });
    else if (section === "Style" && line.trim()) parsed.style.push(line.trim());
  }
  return parsed;
};
