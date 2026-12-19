import { slugifyName } from "../casting/castingTokens";
import {
  StoryChanges,
  type StoryAction,
  type storyEditContext
} from "../storyEdits";

import { chatTools } from "./contracts.generated";
import {
  structured,
  validate,
  type Value,
  type Row,
  type Complete
} from "./model";
import { norm } from "./validate";

type Tool = (typeof chatTools)[number];
type ToolCall<T extends Tool = Tool> = T extends Tool
  ? { name: T["name"]; args: Value<T["parameters"]> }
  : never;
type Context = ReturnType<typeof storyEditContext>;
type Upload = {
  asset_id: string;
  job: string;
  subject: string;
  reference_instruction?: string;
};
type Phase = "story" | "open" | "casting" | "cast";
const MAX_CALLS = 64;
const summaryTools = ["revise_story", "use_image"];
const openTools = ["rewrite_story", "change_style", "use_image"];
const shared = [
  "approve_render",
  "reply",
  "cancel_queued_changes",
  "remember_change"
];
const fail = (reason: string): never => {
  throw new Error(reason);
};
export async function chat(
  run: Complete,
  prompt: string,
  phase: Phase,
  context?: Context,
  canRetry = false
) {
  const available = chatTools.filter((t) =>
    t.name === "retry"
      ? canRetry
      : shared.includes(t.name) ||
        (phase === "story"
          ? summaryTools.includes(t.name)
          : phase === "open"
            ? openTools.includes(t.name)
            : phase === "cast" &&
              !summaryTools.includes(t.name) &&
              t.name !== "rewrite_story" &&
              t.name !== "upscale_video")
  );
  const schema = {
    type: "object",
    required: ["calls"],
    properties: {
      calls: {
        type: "array",
        minItems: 1,
        items: {
          type: "object",
          properties: {
            name: { enum: available.map((t) => t.name) },
            args: { type: "object" }
          },
          required: ["name", "args"]
        }
      }
    }
  };
  return structured(
    run,
    [
      prompt,
      'Respond to the current request with JSON tool calls only. Use {"calls":[{"name":"reply","args":{"message":"..."}}]} for an answer, or one call per action. Use only the available tools below. Scene numbers refer to the supplied list before edits. Use approve_render or retry only as a standalone action. For remember_change, after is cast, images or scenes. Only use after=scenes when the request needs a finished take. Do not promise cloud features.',
      JSON.stringify(available)
    ],
    schema,
    (data) => {
      const calls = (data as { calls: ToolCall[] }).calls;
      if (!Array.isArray(calls) || !calls.length || calls.length > MAX_CALLS)
        throw Error("Expected one or more tool calls");
      for (const call of calls) {
        const tool = available.find((t) => t.name === call.name);
        if (!tool) throw Error("Unknown tool for this stage");
        validate(tool.parameters, call.args, tool.name);
        if (call.name === "reply" && calls.length > 1)
          throw Error("reply must be used alone");
      }
      // An edit always leaves the revised work available for review.
      const actions = calls.filter(
        (call) => call.name !== "approve_render" && call.name !== "retry"
      );
      if (calls.length > 1 && !actions.length)
        throw Error("Use one approval or retry at a time");
      return translate(calls.length === 1 ? calls : actions, phase, context);
    }
  );
}

function translate(calls: ToolCall[], phase: Phase, context?: Context) {
  let answer: Extract<ToolCall, { name: "reply" }>["args"] | undefined;
  const actions: StoryAction[] = [],
    uploads: Upload[] = [],
    comments: string[] = [],
    revisions: string[] = [];
  const remember: { after: string; instruction: string }[] = [];
  const cast = [...(context?.assets ?? [])].map((k) => ({
    name: String(k.name),
    token: String(k.token)
  }));
  const find = (name: string) =>
    cast.find(
      (k) => norm(k.token) === norm(name) || norm(k.name) === norm(name)
    )?.token;
  const resolve = (name: string) =>
    find(name) ?? fail("Unknown cast member " + name);
  let cancel = false,
    approve = false,
    retry = false;
  for (const call of calls) {
    if (call.name === "reply") {
      answer = call.args;
      comments.push(answer.message.trim() || answer.question?.trim() || "…");
      continue;
    }
    comments.push(call.args.summary);
    switch (call.name) {
      case "rewrite_story":
        if (!call.args.instruction.trim())
          fail("What should change in the story?");
        revisions.push(call.args.instruction.trim());
        break;
      case "revise_story":
        revisions.push(call.args.change);
        break;
      case "use_image": {
        const { asset_id, subject, job } = call.args;
        uploads.push({ asset_id, subject: subject ?? "", job });
        break;
      }
      case "remember_change": {
        const { request } = call.args;
        const after = (call.args as Row).after;
        remember.push({
          instruction: request,
          after: typeof after === "string" ? after : context ? "images" : "cast"
        });
        break;
      }
      case "approve_render":
        approve = true;
        break;
      case "retry":
        retry = true;
        break;
      case "cancel_queued_changes":
        cancel = true;
        break;
      case "change_style":
        if (phase === "open")
          revisions.push("Change the visual style to " + call.args.style);
        else actions.push({ type: call.name, style: call.args.style });
        break;
      case "edit_asset": {
        const {
          name,
          prompt,
          new_name,
          enabled,
          keep,
          reference_asset_ids,
          reference_instruction
        } = call.args;
        const token = resolve(name);
        actions.push({
          type: call.name,
          token,
          image_prompt: prompt,
          new_name,
          enabled,
          keep,
          reference_asset_ids,
          reference_instruction
        });
        if (new_name) cast.push({ token, name: new_name });
        break;
      }
      case "add_asset":
      case "assign_upload": {
        const { name, kind, prompt, scenes } = call.args;
        let token = find(name);
        if (!token || call.name === "add_asset") {
          if (!kind || !prompt)
            fail("A new cast member needs a kind and a description.");
          token = slugifyName(name);
          cast.push({ name, token });
          actions.push({
            type: "add_asset",
            name,
            kind: kind!,
            token,
            image_prompt: prompt!
          });
        }
        if (call.name === "assign_upload") {
          const { asset_id, adapt_to_style, reference_instruction } = call.args;
          uploads.push({
            asset_id,
            job: adapt_to_style ? "draw_from" : "use_as_is",
            subject: token,
            reference_instruction
          });
        }
        for (const scene of scenes ?? [])
          actions.push({ type: "tag_asset", scene, token });
        break;
      }
      case "restore_asset_version":
        actions.push({
          type: call.name,
          version: call.args.version,
          token: resolve(call.args.name)
        });
        break;
      case "restore_scene_take":
        actions.push({
          type: call.name,
          scene: call.args.scene,
          take: call.args.take
        });
        break;
      case "reroll_scene":
        actions.push({ type: call.name, scene: call.args.scene });
        break;
      case "edit_scene":
      case "add_scene": {
        const { tags, dialogue, position, prompt, heading, duration_s } =
          call.args;
        const fields = {
          heading,
          duration_s,
          dialogue: dialogue?.map((d) => ({
            ...d,
            ...(d.speaker ? { speaker_token: resolve(d.speaker) } : {})
          })),
          tags: tags
            ? Object.fromEntries(
                Object.entries(tags).map(([k, values]) => [
                  k,
                  values.map(resolve)
                ])
              )
            : undefined
        };
        const changed = Object.fromEntries(
          Object.entries(fields).filter(([, v]) => v !== undefined)
        );
        if (call.name === "add_scene")
          actions.push({
            type: "add_scene",
            ...changed,
            position,
            video_prompt: call.args.prompt
          });
        else {
          const { scene, hidden, hidden_scene } = call.args;
          if (hidden_scene) {
            if (hidden !== false || prompt || Object.keys(changed).length)
              fail("Restore a hidden Scene before editing it.");
            actions.push({ type: "restore_hidden", hidden_scene, position });
          } else {
            if (!scene) fail("Which Scene should I change?");
            if (prompt || Object.keys(changed).length)
              actions.push({
                type: "edit_scene",
                scene: scene!,
                ...changed,
                ...(prompt ? { video_prompt: prompt } : {})
              });
            if (hidden) actions.push({ type: "remove_scene", scene: scene! });
            else if (position !== undefined)
              actions.push({ type: "move_scene", scene: scene!, position });
          }
        }
        break;
      }
    }
  }
  const options = answer?.options
    ?.map((option) => option.trim())
    .filter(Boolean);
  const reply = comments.join(" ").trim();
  if (!reply && !actions.length && !uploads.length)
    throw Error("Empty Story response");
  return {
    feedback: !reply ? { code: "makingChanges" as const } : undefined,
    show: answer?.show ?? [],
    questionFields: answer
      ? {
          question: answer.question?.trim() || null,
          options: options?.length ? options : null,
          custom_answer_label: options?.length
            ? answer.custom_answer_label?.trim() || null
            : null
        }
      : undefined,
    ...StoryChanges.parse({
      reply,
      actions,
      remember
    }),
    cancel,
    approve,
    retry,
    uploads,
    revision: revisions.join("\n")
  };
}
