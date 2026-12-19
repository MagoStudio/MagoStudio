export const keepFirstProjectOfEachId = <Project extends { id: string }>(
  projects: Project[]
): Project[] => {
  const seenProjectIds = new Set<string>();
  return projects.filter((project) => {
    if (seenProjectIds.has(project.id)) return false;
    seenProjectIds.add(project.id);
    return true;
  });
};
