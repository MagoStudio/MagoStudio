import { cn } from "@utils";

export const dropdownListClassName =
  "bg-element-tertiary flex flex-col gap-0.5 p-2 rounded overflow-y-auto max-h-[inherit] scrollbar-custom";

export const getDropdownListItemRowClassName = ({
  isDropdownListItemHighlighted
}: {
  isDropdownListItemHighlighted: boolean;
}) =>
  cn(
    "flex items-center min-h-8 rounded",
    isDropdownListItemHighlighted && "bg-element-primary"
  );
