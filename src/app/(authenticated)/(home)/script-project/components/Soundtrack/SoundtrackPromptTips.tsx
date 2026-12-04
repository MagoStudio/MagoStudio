import { Icon } from "@components/Icon";
import { Text } from "@components/Text";
import { cn } from "@utils";
import { useState } from "react";
import { Button, Disclosure, DisclosurePanel } from "react-aria-components";
import { useTranslation } from "react-i18next";

const SOUNDTRACK_PROMPT_TIP_KEYS = [
  "script_project.soundtrack.tips.five_things",
  "script_project.soundtrack.tips.unfolds",
  "script_project.soundtrack.tips.keep_out",
  "script_project.soundtrack.tips.dialogue",
  "script_project.soundtrack.tips.no_artists"
] as const;

export const SoundtrackPromptTips: React.FC = () => {
  const { t } = useTranslation();
  const [areTipsShown, setAreTipsShown] = useState(false);

  return (
    <Disclosure
      isExpanded={areTipsShown}
      onExpandedChange={setAreTipsShown}
      className="flex flex-col items-start gap-2"
    >
      <Button
        slot="trigger"
        className="group flex items-center gap-1 rounded-[4px] outline-hidden focus-visible:ring-1 focus-visible:ring-glyph-secondary"
        data-testid="soundtrack-prompt-tips-toggle"
      >
        <Icon
          iconSet="16"
          iconName="chevron-down"
          className={cn(
            "shrink-0 text-glyph-secondary transition-transform duration-200 group-hover:text-glyph-primary",
            !areTipsShown && "-rotate-90"
          )}
        />
        <Text
          component="span"
          variant="sm"
          select="none"
          color="glyph-secondary"
          className="group-hover:text-glyph-primary"
        >
          {areTipsShown
            ? t("script_project.soundtrack.tips_toggle.hide")
            : t("script_project.soundtrack.tips_toggle.show")}
        </Text>
      </Button>
      <DisclosurePanel className="[&[hidden]]:hidden">
        <ul
          className="flex list-disc flex-col gap-1 pl-5 text-glyph-tertiary"
          data-testid="soundtrack-prompt-tips"
        >
          {SOUNDTRACK_PROMPT_TIP_KEYS.map((tipKey) => (
            <li key={tipKey}>
              <Text variant="xs" color="glyph-tertiary">
                {t(tipKey)}
              </Text>
            </li>
          ))}
        </ul>
      </DisclosurePanel>
    </Disclosure>
  );
};
