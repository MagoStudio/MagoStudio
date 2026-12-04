import { CollapsibleSettingsToolbar } from "./CollapsibleSettingsToolbar";
import { TabToolbarPortal } from "./TabToolbarPortal";

type Props = React.ComponentProps<typeof CollapsibleSettingsToolbar> & {
  container: HTMLElement | null;
};

export const TabToolbarWithCollapsibleSettings: React.FC<Props> = ({
  container,
  ...toolbarProps
}) => (
  <TabToolbarPortal container={container}>
    <CollapsibleSettingsToolbar {...toolbarProps} />
  </TabToolbarPortal>
);
