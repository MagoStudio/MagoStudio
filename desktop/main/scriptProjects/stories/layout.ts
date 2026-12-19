import type { Beat } from "../casting/sequenceGeneration";

import type { Row } from "./model";

const name = (token: string) =>
  token.replace(
    /--(.+)$/,
    (_, label: string) => " (" + label.replaceAll("_", " ") + ")"
  );
const side = (value: unknown) =>
  value === "screen-left" || value === "screen-right" ? value : undefined;
const mirror = (s: string) =>
  s === "screen-left" ? "screen-right" : "screen-left";

// Hold the first shared screen order and use it for subsequent speaking singles.
// Only timecoded Story shots carry vertical_crop. Director's framing stays intact.
export function stageStoryShots(beats: Beat[]) {
  const withPeople = new Set(
    beats.filter((b) => b.character_tokens?.length).map((b) => b.sequence_id)
  );
  let sequence: unknown;
  const layout: string[] = [],
    speakers: string[] = [];
  const directions = new Map<string, string>();
  for (const beat of beats) {
    const entry = beat._framing,
      camera = beat.camera as Row | null;
    if (!entry?.framing || camera?.vertical_crop !== true) continue;
    if (sequence !== beat.sequence_id) {
      sequence = beat.sequence_id;
      layout.length = speakers.length = 0;
      directions.clear();
    }
    const cast = beat.character_tokens ?? [];
    const turns = beat.dialogue as Row[] | undefined;
    let order = Array.isArray(camera.screen_order)
      ? camera.screen_order.filter((t): t is string => cast.includes(t))
      : [];
    if (
      order.length < 2 &&
      cast.length >= 2 &&
      cast.every((t) => layout.includes(t))
    )
      order = layout.filter((t) => cast.includes(t));
    if (order.length >= 2) {
      const held = layout.filter((t) => order.includes(t));
      order = order.map((t) => (layout.includes(t) ? held.shift()! : t));
      order.forEach((t, i) => {
        if (!layout.includes(t))
          layout.splice(i ? layout.indexOf(order[i - 1]) + 1 : 0, 0, t);
      });
    }
    let moving = side(camera.moving),
      looking = side(camera.looking);
    if (moving && cast.length === 1) {
      if (
        !/turns? back|turns? around|reverses? direction/i.test(
          String(beat.action)
        )
      )
        moving = side(directions.get(cast[0])) ?? moving;
      directions.set(cast[0], moving);
      looking = moving;
    } else if (
      cast.length === 1 &&
      turns?.length &&
      camera.looking !== "camera" &&
      layout.includes(cast[0])
    ) {
      const others = layout.filter((t) => t !== cast[0]);
      const partner =
        [...speakers].reverse().find((t) => others.includes(t)) ??
        (others.length === 1 ? others[0] : undefined);
      if (partner)
        looking =
          layout.indexOf(cast[0]) < layout.indexOf(partner)
            ? "screen-right"
            : "screen-left";
    }
    const speaker = turns?.[0]?.speaker_token;
    if (typeof speaker === "string") speakers.push(speaker);
    if (entry.token === "insert") continue;
    const notes: string[] = [];
    if (!cast.length) {
      if (withPeople.has(sequence))
        notes.push("none of the characters in frame");
    } else {
      if (camera.seen_from === "behind") {
        order.reverse();
        if (looking) looking = mirror(looking);
        if (moving) moving = mirror(moving);
        notes.push("seen from behind");
      }
      const subject = order.find((t) => entry.framing.endsWith(" on " + t));
      if (
        subject &&
        order.length >= 2 &&
        ["extreme close-up", "close-up", "medium close-up"].includes(
          entry.token ?? ""
        )
      ) {
        const left = order.slice(0, order.indexOf(subject)),
          right = order.slice(order.indexOf(subject) + 1);
        const off = (people: string[]) =>
          people.map(name).join(" and ") + " off-screen";
        notes.push(name(subject) + " in the centre of frame");
        if (moving || camera.looking === "camera") {
          notes.push(
            moving ? "moving " + moving : "looking into the camera",
            off([...left, ...right])
          );
        } else {
          looking ??=
            left.length && right.length
              ? undefined
              : right.length
                ? "screen-right"
                : "screen-left";
          const [toward, behind] =
            looking === "screen-right" ? [right, left] : [left, right];
          if (!looking) notes.push(off([...left, ...right]));
          else {
            notes.push(
              "looking " +
                looking +
                (toward.length ? " toward " + off(toward) : "")
            );
            if (behind.length) notes.push(off(behind));
          }
        }
      } else {
        if (entry.token !== "POV") {
          if (order.length >= 2) {
            const pair = order.length === 2;
            notes.push(
              pair
                ? name(order[0]) +
                    " on the left, " +
                    name(order[1]) +
                    " on the right"
                : "left to right: " + order.map(name).join(", ")
            );
            notes.push(
              (pair ? "both" : "all") +
                " close together in the " +
                (camera.cropped ? "middle third" : "middle") +
                " of the frame"
            );
          } else notes.push("in the centre of frame");
        }
        if (moving) notes.push("moving " + moving);
        else if (looking) notes.push("looking " + looking);
      }
    }
    if (notes.length)
      beat._framing = {
        ...entry,
        grammar: true,
        framing: [entry.framing, ...notes].join(", ")
      };
  }
}
