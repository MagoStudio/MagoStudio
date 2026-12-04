import { Text } from "@components/Text";

type Props = {
  statusLabel: string;
};

export const ScriptRunStatus: React.FC<Props> = ({ statusLabel }) => (
  <div className="flex items-center gap-2" data-testid="script-run-status">
    <img src="/cat.gif" alt="" className="size-8 shrink-0" />
    <Text variant="sm" color="glyph-secondary">
      {statusLabel}
    </Text>
  </div>
);
