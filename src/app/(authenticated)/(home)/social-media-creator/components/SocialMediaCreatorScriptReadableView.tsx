import { Text } from "@components/Text";
import { buildShortScriptTagColorClassNames } from "@domains/socialMediaCreator/utils/buildShortScriptTagColorClassNames";
import { hideShortScriptFramingWords } from "@domains/socialMediaCreator/utils/hideShortScriptFramingWords";
import { ParsedShortScript } from "@domains/socialMediaCreator/utils/parseShortScript";
import { splitShortScriptTags } from "@domains/socialMediaCreator/utils/splitShortScriptTags";
import { toTitleCase } from "@domains/socialMediaCreator/utils/toTitleCase";
import { Fragment, useState } from "react";
import { Button } from "react-aria-components";
import { useTranslation } from "react-i18next";

import { SocialMediaCreatorScriptTag } from "./SocialMediaCreatorScriptTag";

type Props = {
  parsedScript: ParsedShortScript;
  isCameraShown: boolean;
};

export const SocialMediaCreatorScriptReadableView: React.FC<Props> = ({
  parsedScript,
  isCameraShown
}) => {
  const { t } = useTranslation();
  const [openedCastMemberName, setOpenedCastMemberName] = useState<
    string | null
  >(null);
  const [isStyleOpen, setIsStyleOpen] = useState(false);
  const colorClassNameByName = buildShortScriptTagColorClassNames(
    parsedScript.cast
  );
  const castNames = parsedScript.cast.map((castMember) => castMember.name);
  const openedCastMember = parsedScript.cast.find(
    (castMember) => castMember.name === openedCastMemberName
  );
  const findSpeakerColorClassName = (speaker: string) =>
    [...colorClassNameByName.entries()].find(
      ([name]) => name.toLowerCase() === speaker.toLowerCase()
    )?.[1] ?? "text-glyph-primary";

  return (
    <div data-testid="short-script-readable" className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <Text
          component="h3"
          variant="lg"
          weight="semibold"
          color="glyph-primary"
        >
          {parsedScript.title}
        </Text>
        {parsedScript.logline && (
          <Text component="p" variant="md" color="glyph-secondary">
            {parsedScript.logline}
          </Text>
        )}
        {parsedScript.specs && (
          <Text component="p" variant="xs" color="glyph-tertiary">
            {parsedScript.specs}
          </Text>
        )}
      </div>

      {parsedScript.cast.length > 0 && (
        <div className="flex flex-col gap-2">
          <Text
            component="h4"
            variant="xs"
            weight="semibold"
            color="glyph-tertiary"
          >
            {t("social_media_creator.manual.script.whoAndWhere")}
          </Text>
          <div className="flex flex-wrap gap-1.5">
            {parsedScript.cast.map((castMember) => (
              <SocialMediaCreatorScriptTag
                key={castMember.name}
                name={castMember.name}
                colorClassName={colorClassNameByName.get(castMember.name) ?? ""}
                isPressed={openedCastMemberName === castMember.name}
                onPress={() =>
                  setOpenedCastMemberName(
                    openedCastMemberName === castMember.name
                      ? null
                      : castMember.name
                  )
                }
              />
            ))}
          </div>
          {openedCastMember && (
            <Text
              component="p"
              variant="sm"
              color="glyph-secondary"
              className="rounded-lg bg-element-primary p-2"
            >
              {openedCastMember.description}
            </Text>
          )}
        </div>
      )}

      {parsedScript.style.length > 0 && (
        <div className="flex flex-col gap-2">
          <Text
            component="h4"
            variant="xs"
            weight="semibold"
            color="glyph-tertiary"
          >
            {t("social_media_creator.manual.script.style")}
          </Text>
          <Text
            component="p"
            variant="sm"
            color="glyph-secondary"
            whiteSpace="pre-line"
            className="rounded-lg bg-element-primary p-2"
          >
            {isStyleOpen
              ? parsedScript.style.join("\n")
              : parsedScript.style[0]}
          </Text>
          {!isStyleOpen && parsedScript.style.length > 1 && (
            <Button
              className="self-start outline-none data-[focus-visible]:ring-2 data-[focus-visible]:ring-glyph-stroke-2"
              onPress={() => setIsStyleOpen(true)}
            >
              <Text
                component="span"
                variant="xs"
                color="glyph-tertiary"
                decoration="underline"
              >
                {t("social_media_creator.manual.script.showStyle", {
                  count: parsedScript.style.length
                })}
              </Text>
            </Button>
          )}
        </div>
      )}

      {parsedScript.scenes.map((scene, sceneIndex) => (
        <div
          key={`${scene.place}-${sceneIndex}`}
          data-testid="short-script-scene"
          className="flex flex-col gap-3 rounded-xl border border-element-primary p-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Text
              component="h4"
              variant="md"
              weight="semibold"
              color="glyph-primary"
            >
              {t("social_media_creator.manual.script.sceneHeading", {
                number: sceneIndex + 1,
                place: toTitleCase(scene.place),
                timeOfDay: scene.timeOfDay.toLowerCase()
              })}
            </Text>
            <Text component="span" variant="xs" color="glyph-tertiary">
              {t("social_media_creator.manual.script.sceneLength", {
                count: scene.shots.length
              })}
            </Text>
          </div>
          {scene.shots.map((shot, shotIndex) => (
            <div key={shotIndex} className="grid grid-cols-[3.5rem_1fr] gap-2">
              <Text component="span" variant="xs" color="glyph-tertiary">
                {t("social_media_creator.manual.script.shotTime", {
                  start: shot.startS,
                  end: shot.endS
                })}
              </Text>
              <div className="flex min-w-0 flex-col gap-1">
                <Text component="p" variant="sm" color="glyph-primary">
                  {splitShortScriptTags(
                    isCameraShown
                      ? shot.action
                      : hideShortScriptFramingWords(shot.action),
                    castNames
                  ).map((part, partIndex) =>
                    part.kind === "text" ? (
                      <Fragment key={partIndex}>{part.text}</Fragment>
                    ) : (
                      <SocialMediaCreatorScriptTag
                        key={partIndex}
                        name={part.name}
                        colorClassName={
                          colorClassNameByName.get(part.name) ?? ""
                        }
                      />
                    )
                  )}
                </Text>
                <Text component="p" variant="xs" color="glyph-tertiary">
                  {isCameraShown
                    ? [shot.camera, shot.movement].filter(Boolean).join(". ")
                    : shot.camera.split(",")[0]}
                </Text>
                {shot.lines.map((line, lineIndex) => (
                  <div
                    key={lineIndex}
                    className="flex flex-col border-l-2 border-element-primary pl-2"
                  >
                    <Text
                      component="span"
                      variant="xs"
                      weight="semibold"
                      color="inherit"
                      className={findSpeakerColorClassName(line.speaker)}
                    >
                      {line.speaker}
                    </Text>
                    <Text component="p" variant="sm" color="glyph-primary">
                      {t("social_media_creator.manual.script.quotedLine", {
                        line: line.text
                      })}
                    </Text>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};
