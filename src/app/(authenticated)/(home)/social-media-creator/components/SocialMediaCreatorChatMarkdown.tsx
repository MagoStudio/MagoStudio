import { Text } from "@components/Text";
import ReactMarkdown from "react-markdown";
import remarkBreaks from "remark-breaks";

type Props = {
  markdown: string;
};

const markdownComponents = {
  p: ({ children }: { children?: React.ReactNode }) => (
    <Text
      component="p"
      variant="md"
      color="glyph-primary"
      className="mb-3 last:mb-0"
    >
      {children}
    </Text>
  ),
  strong: ({ children }: { children?: React.ReactNode }) => (
    <Text component="span" variant="md" weight="bold" color="inherit">
      {children}
    </Text>
  ),
  em: ({ children }: { children?: React.ReactNode }) => (
    <Text component="span" variant="md" color="inherit" className="italic">
      {children}
    </Text>
  ),
  ul: ({ children }: { children?: React.ReactNode }) => (
    <ul className="mb-3 flex list-disc flex-col gap-1 pl-5 last:mb-0">
      {children}
    </ul>
  ),
  ol: ({ children }: { children?: React.ReactNode }) => (
    <ol className="mb-3 flex list-decimal flex-col gap-1 pl-5 last:mb-0">
      {children}
    </ol>
  ),
  li: ({ children }: { children?: React.ReactNode }) => (
    <li className="text-md text-glyph-primary [&>p]:mb-0">{children}</li>
  )
};

const remarkPlugins = [remarkBreaks];

export const SocialMediaCreatorChatMarkdown: React.FC<Props> = ({
  markdown
}) => (
  <ReactMarkdown remarkPlugins={remarkPlugins} components={markdownComponents}>
    {markdown}
  </ReactMarkdown>
);
