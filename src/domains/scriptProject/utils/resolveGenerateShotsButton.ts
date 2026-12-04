type GenerateShotsButton = {
  isOnlyRevoicing: boolean;
  labelKey: string;
  countKey: string;
  countValues: Record<string, number>;
};

export const resolveGenerateShotsButton = ({
  staleShotCount,
  revoiceSceneCount
}: {
  staleShotCount: number;
  revoiceSceneCount: number;
}): GenerateShotsButton => {
  if (staleShotCount === 0 && revoiceSceneCount > 0) {
    return {
      isOnlyRevoicing: true,
      labelKey: "script_project.regenerate_voices_button.label",
      countKey: "script_project.regenerate_voices_button.count",
      countValues: { count: revoiceSceneCount }
    };
  }
  return {
    isOnlyRevoicing: false,
    labelKey: "script_project.generate_shots_button.label",
    ...(revoiceSceneCount > 0
      ? {
          countKey: "script_project.generate_shots_button.count_with_voices",
          countValues: { shots: staleShotCount, count: revoiceSceneCount }
        }
      : {
          countKey: "script_project.generate_shots_button.count",
          countValues: { count: staleShotCount }
        })
  };
};
