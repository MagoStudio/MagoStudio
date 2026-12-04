import { Text } from "@components/Text";
import Link from "next/link";

type Props = {
  href: string;
  icon: React.ReactNode;
  label: string;
  description: string;
};

export const HomeToolLinkCard: React.FC<Props> = ({
  href,
  icon,
  label,
  description
}) => (
  <Link
    href={href}
    className="flex h-full flex-col gap-2 rounded-3xl bg-surface-bg-100 p-6 text-glyph-primary outline-hidden backdrop-blur-xl transition-[filter] hover:brightness-115 focus-visible:ring-2 focus-visible:ring-glyph-action-main"
  >
    {icon}
    <Text component="h3" variant="lg" weight="semibold" lineHeight="snug">
      {label}
    </Text>
    <Text variant="sm" color="glyph-secondary" lineHeight="relaxed">
      {description}
    </Text>
  </Link>
);
