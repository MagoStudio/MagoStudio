import { createPortal } from "react-dom";

type Props = {
  container: HTMLElement | null;
  children: React.ReactNode;
};

export const TabToolbarPortal: React.FC<Props> = ({ container, children }) =>
  container ? createPortal(children, container) : null;
