import { ROUTES } from "@config/constants";
import { useProject } from "@domains/project/useProject";
import { useSelectedProjectId } from "@domains/project/useSelectedProjectId";
import { useProjectState } from "@domains/scriptProject/useProjectState";
import { withoutStoryboardSheetGroups } from "@domains/scriptProject/utils/withoutStoryboardSheetGroups";
import { ScriptProjectStatsTooltip } from "@home/script-project/components/ScriptProjectStatsTooltip";
import { usePathname } from "next/navigation";

export const NavbarScriptProjectStats: React.FC = () => {
  const pathname = usePathname();
  const selectedProjectId = useSelectedProjectId();
  const isScriptProjectPage = !!pathname?.startsWith(ROUTES.SCRIPT_PROJECT);
  const scriptProjectId = isScriptProjectPage ? selectedProjectId : null;
  const { data: projectStateWithStoryboards } =
    useProjectState(scriptProjectId);

  const { data: project } = useProject(scriptProjectId ?? undefined);

  if (!scriptProjectId) return null;

  const projectState =
    projectStateWithStoryboards &&
    withoutStoryboardSheetGroups(projectStateWithStoryboards);

  return (
    <div className="ml-auto flex h-full shrink-0 items-center px-3">
      <ScriptProjectStatsTooltip
        projectId={scriptProjectId}
        projectState={projectState}
        origin={project?.origin}
      />
    </div>
  );
};
