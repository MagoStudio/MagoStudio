import { Text } from "@components/Text";
import { cn } from "@utils";

type Props = {
  icon: React.ReactNode;
  isFeatureMissing?: boolean;
  children: React.ReactNode;
};

export const PaywallFeatureRow: React.FC<Props> = ({
  icon,
  isFeatureMissing = false,
  children
}) => (
  <div className="flex items-start gap-2 text-left">
    <span
      className={cn(
        "inline-flex h-6 w-4 shrink-0 items-center justify-center",
        isFeatureMissing ? "text-glyph-error" : "text-glyph-primary"
      )}
    >
      {icon}
    </span>
    <Text
      component="span"
      variant="md"
      color={isFeatureMissing ? "glyph-error" : "glyph-primary"}
    >
      {children}
    </Text>
  </div>
);
